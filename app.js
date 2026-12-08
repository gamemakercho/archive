const characters = [
  { id: "frog", title: "밈청이", sheet: "assets/frog-walk.png?v=3" },
  { id: "yam", title: "까누", sheet: "assets/yam-walk.png?v=3" },
];
const storageKey = "game-village.character";
const frameSize = 128;
const spriteSize = 40;
const stepDuration = 115;
const walkFrames = [0, 1, 2, 1];
const directionKeys = {
  ArrowUp: "up", w: "up",
  ArrowLeft: "left", a: "left",
  ArrowRight: "right", d: "right",
  ArrowDown: "down", s: "down",
};

const scene = document.querySelector("#scene");
const sceneWidth = world.columns * world.tileSize;
const sceneHeight = world.rows * world.tileSize;
const context = scene.getContext("2d");

const placeNav = document.querySelector("#places");
const total = document.querySelector("#total");
const chooser = document.querySelector("#chooser");
const characterOptions = document.querySelector("#character-options");
const changeCharacter = document.querySelector("#change-character");
const cancelCharacter = document.querySelector("#cancel-character");
const currentPortrait = document.querySelector("#current-portrait");
const room = document.querySelector("#room");
const roomTitle = document.querySelector("#room-title");
const roomCount = document.querySelector("#room-count");
const gameList = document.querySelector("#game-list");
const gameTemplate = document.querySelector("#game-template");
const emptyMessage = document.querySelector("#empty");
const travelStatus = document.querySelector("#travel-status");
const travelHint = travelStatus.textContent;

const placesByHash = new Map(places.flatMap(place =>
  [place.id, ...(place.aliases || [])].map(hash => [hash, place])
));
const doors = new Map(places.map(place => [tileIndex(place.door), place]));
const placeButtons = new Map();
const spriteImages = new Map();
const heldDirections = new Map();
let character = readCharacter();
let position = { ...world.spawn };
let facing = "down";
let stride = -1;
let step = null;
let pendingDirections = [];
let destination = null;
let animation = 0;
let currentRoom = null;

function readCharacter() {
  try {
    const id = localStorage.getItem(storageKey);
    return characters.find(option => option.id === id) || null;
  } catch {
    return null;
  }
}

function setPortrait(element, option) {
  element.style.setProperty("--sheet", "url(" + option.sheet + ")");
  element.dataset.character = option.id;
}

function updateCharacterButton() {
  changeCharacter.hidden = !character;
  if (character) {
    setPortrait(currentPortrait, character);
    changeCharacter.setAttribute("aria-label", "캐릭터 바꾸기, 현재 " + character.title);
  }
}

function chooseCharacter(option) {
  character = option;
  try {
    localStorage.setItem(storageKey, option.id);
  } catch {
    // The current choice also works when browser storage is blocked.
  }
  updateCharacterButton();
  chooser.close();
  changeCharacter.focus({ preventScroll: true });
  paint();
}

function showChooser() {
  cancelCharacter.hidden = !character;
  for (const button of characterOptions.children) {
    button.setAttribute("aria-pressed", String(button.dataset.character === character?.id));
  }
  if (!chooser.open) {
    stopMovement();
    chooser.showModal();
  }
}

function gameCount(count) {
  return "게임 " + count + "개";
}

function refreshDestination() {
  for (const [place, button] of placeButtons) {
    button.classList.toggle("is-destination", destination?.place === place);
  }
  travelStatus.textContent = destination?.place ? destination.place.title + " 문으로 이동 중" : travelHint;
}

function clearDestination() {
  if (!destination) return;
  pendingDirections = [];
  destination = null;
  refreshDestination();
}

function stopMovement() {
  if (animation) cancelAnimationFrame(animation);
  animation = 0;
  step = null;
  heldDirections.clear();
  clearDestination();
  paint();
}

function pixelCenter(tile) {
  return { x: (tile.x + 0.5) * world.tileSize, y: (tile.y + 0.5) * world.tileSize };
}

function resizeScene() {
  const bounds = scene.getBoundingClientRect();
  const density = window.devicePixelRatio || 1;
  const width = Math.max(1, Math.round(bounds.width * density));
  const height = Math.max(1, Math.round(bounds.height * density));
  if (scene.width !== width) scene.width = width;
  if (scene.height !== height) scene.height = height;

  context.setTransform(width / sceneWidth, 0, 0, height / sceneHeight, 0, 0);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  paint();
}

function paint(progress = step ? Math.min(1, (performance.now() - step.started) / stepDuration) : 0) {
  context.clearRect(0, 0, sceneWidth, sceneHeight);
  if (destination) {
    const mark = pixelCenter(destination.tile);
    context.fillStyle = "#ffffcf";
    context.fillRect(mark.x - 6, mark.y - 6, 12, 12);
    context.fillStyle = "#547647";
    context.fillRect(mark.x - 4, mark.y - 4, 8, 8);
    context.fillStyle = "#ffffcf";
    context.fillRect(mark.x - 2, mark.y - 2, 4, 4);
  }

  const sprite = character && spriteImages.get(character.id);
  if (!sprite?.complete || !sprite.naturalWidth) return;
  const from = pixelCenter(position);
  const to = step ? pixelCenter(step.to) : from;
  const x = from.x + (to.x - from.x) * progress;
  const y = from.y + (to.y - from.y) * progress;
  const column = step && progress < 0.88 ? walkFrames[stride % walkFrames.length] : 1;
  context.fillStyle = "#24392648";
  context.fillRect(x - 8, y - 1, 16, 4);
  context.fillRect(x - 5, y - 2, 10, 6);
  context.drawImage(sprite, column * frameSize, directions[facing].spriteRow * frameSize,
    frameSize, frameSize, x - spriteSize / 2, y - spriteSize + 3, spriteSize, spriteSize);
}

function canMove() {
  return character && !room.open && !chooser.open;
}

function prepareStep(started) {
  const held = Array.from(heldDirections.values()).at(-1);
  const direction = held || pendingDirections.shift();
  if (!direction) return;
  facing = direction;
  const next = adjacentTile(position, direction);
  if (!isWalkable(next)) return;
  stride += 1;
  step = { to: next, started };
}

function startStep() {
  if (step || !canMove()) return;
  prepareStep(performance.now());
  if (step) animation = requestAnimationFrame(advanceStep);
  else paint();
}

function advanceStep(now) {
  animation = 0;
  // Carry elapsed time into the next tile when frames arrive late.
  while (step && now >= step.started + stepDuration) {
    const nextStart = step.started + stepDuration;
    position = step.to;
    step = null;
    const atDestination = destination && sameTile(position, destination.tile);
    const place = doors.get(tileIndex(position));
    if (atDestination) clearDestination();
    if (place && (!destination || atDestination)) {
      enterPlace(place);
      return;
    }
    prepareStep(nextStart);
  }

  paint(step ? Math.max(0, (now - step.started) / stepDuration) : 0);
  if (step) animation = requestAnimationFrame(advanceStep);
}

function enterPlace(place) {
  stopMovement();
  facing = "up";
  paint();
  window.location.hash = place.id;
}

function walkTo(tile, place) {
  if (!canMove()) return;
  const route = findPath(step?.to || position, tile);
  if (!route) return;
  heldDirections.clear();
  if (!step && route.length === 0) {
    clearDestination();
    paint();
    if (place) enterPlace(place);
    return;
  }
  destination = { tile, place };
  pendingDirections = route;
  refreshDestination();
  paint();
  startStep();
}

function holdDirection(token, direction) {
  if (!canMove()) return;
  clearDestination();
  heldDirections.set(token, direction);
  startStep();
}

function createGameItem(game, index) {
  const item = gameTemplate.content.firstElementChild.cloneNode(true);
  const link = item.querySelector(".game");
  const description = item.querySelector(".game-description");
  const note = item.querySelector(".game-note");
  const descriptionId = "game-description-" + index;

  link.href = game.url;
  link.setAttribute("aria-label", game.title + " 플레이");
  item.querySelector(".game-title").textContent = game.title;
  description.id = descriptionId;
  description.textContent = game.description;
  link.setAttribute("aria-describedby", descriptionId);

  if (game.note) {
    note.id = "game-note-" + index;
    note.textContent = game.note;
    note.hidden = false;
    link.setAttribute("aria-describedby", descriptionId + " " + note.id);
  }
  return item;
}

function syncLocation() {
  const place = placesByHash.get(window.location.hash.slice(1));
  if (place) {
    stopMovement();
    if (chooser.open) chooser.close();
    currentRoom = place;
    document.title = place.title + " · 게임 마을";
    room.dataset.theme = place.theme;
    roomTitle.textContent = place.title;
    roomCount.textContent = place.underConstruction ? "다음 공간 준비 중" : gameCount(place.games.length);
    gameList.replaceChildren(...place.games.map(createGameItem));
    gameList.hidden = place.games.length === 0;
    emptyMessage.hidden = place.underConstruction || place.games.length > 0;
    if (!room.open) room.showModal();
    room.querySelector(".room-content").scrollTop = 0;
    roomTitle.focus({ preventScroll: true });
  } else {
    const roomToFocus = currentRoom && placeButtons.get(currentRoom);
    currentRoom = null;
    document.title = "게임 마을 · 게임 아카이브";
    if (room.open) room.close();
    if (!character) showChooser();
    else if (roomToFocus) roomToFocus.focus({ preventScroll: true });
    else paint();
  }
}

function leaveRoom() {
  window.location.hash = "";
}

for (const option of characters) {
  const sprite = new Image();
  sprite.addEventListener("load", () => paint(), { once: true });
  spriteImages.set(option.id, sprite);
  sprite.src = option.sheet;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "character-choice";
  button.dataset.character = option.id;
  const portrait = document.createElement("span");
  portrait.className = "portrait";
  portrait.setAttribute("aria-hidden", "true");
  setPortrait(portrait, option);
  const label = document.createElement("strong");
  label.textContent = option.title;
  button.append(portrait, label);
  button.addEventListener("click", () => chooseCharacter(option));
  characterOptions.append(button);
}

for (const place of places) {
  const [x, y, width, height] = place.mapArea;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "building";
  button.dataset.theme = place.theme;
  button.style.left = x + "%";
  button.style.top = y + "%";
  button.style.width = width + "%";
  button.style.height = height + "%";
  const label = document.createElement("span");
  label.className = "building-label";
  label.textContent = place.title;
  button.append(label);
  button.setAttribute("aria-label", place.underConstruction
    ? place.title + " 건물"
    : place.title + " " + gameCount(place.games.length));
  button.addEventListener("click", () => walkTo(place.door, place));
  placeButtons.set(place, button);
  placeNav.append(button);
}

total.textContent = "전체 " + gameCount(places.reduce((sum, place) => sum + place.games.length, 0));
total.hidden = false;
updateCharacterButton();

scene.addEventListener("click", event => {
  const bounds = scene.getBoundingClientRect();
  const tile = {
    x: Math.floor((event.clientX - bounds.left) / bounds.width * world.columns),
    y: Math.floor((event.clientY - bounds.top) / bounds.height * world.rows),
  };
  walkTo(tile, doors.get(tileIndex(tile)));
});

for (const button of document.querySelectorAll("[data-move]")) {
  const direction = button.dataset.move;
  button.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    button.setPointerCapture(event.pointerId);
    holdDirection("pointer-" + event.pointerId, direction);
  });
  button.addEventListener("lostpointercapture", event => {
    heldDirections.delete("pointer-" + event.pointerId);
  });
  button.addEventListener("click", event => {
    if (event.detail !== 0) return;
    holdDirection("button", direction);
    heldDirections.delete("button");
  });
}

window.addEventListener("keydown", event => {
  const direction = directionKeys[event.key] || directionKeys[event.key.toLowerCase()];
  if (!direction || !canMove() || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  if (!event.repeat) holdDirection(event.code, direction);
});
window.addEventListener("keyup", event => heldDirections.delete(event.code));
window.addEventListener("blur", () => heldDirections.clear());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopMovement();
});

changeCharacter.addEventListener("click", showChooser);
cancelCharacter.addEventListener("click", () => chooser.close());
chooser.addEventListener("cancel", event => {
  if (!character) event.preventDefault();
});
document.querySelector("#leave-room").addEventListener("click", leaveRoom);
room.addEventListener("cancel", event => {
  event.preventDefault();
  leaveRoom();
});
window.addEventListener("hashchange", syncLocation);
window.addEventListener("resize", resizeScene);
const sceneSizeObserver = new ResizeObserver(resizeScene);
sceneSizeObserver.observe(scene);
resizeScene();
syncLocation();
