const characters = [
  { id: "frog", title: "밈청이", sheet: "assets/frog-walk.png?v=5" },
  { id: "yam", title: "까누", sheet: "assets/yam-walk.png?v=3" },
];
const storageKey = "game-village.character";
const frameSize = 128;
const spriteSize = 40;
const stepDuration = 115;
const activityDuration = 780;
const walkFrames = [0, 1, 2, 1];
const directionKeys = {
  ArrowUp: "up", w: "up",
  ArrowLeft: "left", a: "left",
  ArrowRight: "right", d: "right",
  ArrowDown: "down", s: "down",
};

const scene = document.querySelector("#scene");
const context = scene.getContext("2d");

const map = document.querySelector("#map");
const mapTitle = document.querySelector("#map-title");
const terrain = document.querySelector("#terrain");
const terrainLayer = document.querySelector("#terrain-layer");
const labelLayer = document.querySelector("#label-layer");
const interiorLabels = document.querySelector("#interior-labels");
const interiorTools = document.querySelector("#interior-tools");
const interiorGames = document.querySelector("#interior-games");
const actionLink = document.querySelector("#cafeteria-action");
const actionGame = document.querySelector("#action-game");
const interactButton = document.querySelector("#cafeteria-interact");
const interactionLabel = document.querySelector("#interaction-label");
const findServing = document.querySelector("#find-serving");
const trayStatus = document.querySelector("#tray-status");
const areaHint = document.querySelector("#area-hint");
const floorPlan = document.querySelector("#floor-plan");
const floorPlanImage = document.querySelector("#floor-plan-image");
const floorShortcuts = document.querySelector("#floor-shortcuts");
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
const roomBackLabel = document.querySelector("#room-back-label");
const gameList = document.querySelector("#game-list");
const gameTemplate = document.querySelector("#game-template");
const emptyMessage = document.querySelector("#empty");
const travelStatus = document.querySelector("#travel-status");
const travelHint = travelStatus.textContent;

const placesByHash = new Map(places.flatMap(place =>
  [place.id, ...(place.aliases || [])].map(hash => [hash, place])
));
const cafeteriaPlace = placesByHash.get("cafeteria");
const cafeteriaActions = cafeteria.labels.filter(spot => spot.action).map(spot => ({
  ...spot,
  game: spot.action.gameId && cafeteriaPlace.games.find(game => game.id === spot.action.gameId),
})).filter(spot => spot.game || Number.isInteger(spot.action.motionRow));
const servingSpot = cafeteriaActions.find(spot => spot.action.gameId === "lunch-service");
const doors = new Map(places.map(place => [tileIndex(place.door), place]));
const villageExit = { title: "마을" };
const placeButtons = new Map();
const spriteImages = new Map();
const frogActionImage = new Image();
const heldDirections = new Map();
const view = { x: 0, y: 0, width: 400, height: 400, scale: 1 };
let character = readCharacter();
let layout = world;
let villagePosition = { ...world.spawn };
let position = { ...world.spawn };
let facing = "down";
let stride = -1;
let step = null;
let pendingDirections = [];
let destination = null;
let animation = 0;
let currentRoom = null;
let activeAction = null;
let activityMotion = null;
let activityMessage = "";
let hasTray = false;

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
    refreshAction();
  }
}

function gameCount(count) {
  return "게임 " + count + "개";
}

function refreshDestination() {
  for (const [place, button] of placeButtons) {
    button.classList.toggle("is-destination", destination?.place === place);
  }
  const status = destination?.place ? destination.place.title + " 이동 중" : activityMessage || travelHint;
  if (travelStatus.textContent !== status) travelStatus.textContent = status;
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
  if (activityMotion) {
    activityMotion = null;
    activityMessage = "";
  }
  clearDestination();
  refreshDestination();
  paint();
}

function pixelCenter(tile) {
  return { x: (tile.x + 0.5) * layout.tileSize, y: (tile.y + 0.5) * layout.tileSize };
}

function resizeScene() {
  const bounds = scene.getBoundingClientRect();
  const density = window.devicePixelRatio || 1;
  view.width = Math.max(1, bounds.width);
  view.height = Math.max(1, bounds.height);
  const mapWidth = layout.columns * layout.tileSize;
  const mapHeight = layout.rows * layout.tileSize;
  view.scale = layout === world
    ? view.width / mapWidth
    : Math.max(0.86, Math.min(1.25, view.width / 400));
  for (const layer of [terrainLayer, labelLayer]) {
    layer.style.width = mapWidth * view.scale + "px";
    layer.style.height = mapHeight * view.scale + "px";
  }

  const width = Math.round(view.width * density);
  const height = Math.round(view.height * density);
  if (scene.width !== width) scene.width = width;
  if (scene.height !== height) scene.height = height;

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  paint();
}

function trackCharacter(x, y) {
  if (layout === world) {
    view.x = 0;
    view.y = 0;
  } else {
    const visibleWidth = view.width / view.scale;
    const visibleHeight = view.height / view.scale;
    const mapWidth = layout.columns * layout.tileSize;
    const mapHeight = layout.rows * layout.tileSize;
    view.x = Math.max(0, Math.min(x - visibleWidth / 2, mapWidth - visibleWidth));
    view.y = Math.max(0, Math.min(y - visibleHeight * 0.56, mapHeight - visibleHeight));
  }
  const transform = "translate(" + -view.x * view.scale + "px," + -view.y * view.scale + "px)";
  terrainLayer.style.transform = transform;
  labelLayer.style.transform = transform;
}

function paint(progress = step ? Math.min(1, (performance.now() - step.started) / stepDuration) : 0) {
  const from = pixelCenter(position);
  const to = step ? pixelCenter(step.to) : from;
  const x = from.x + (to.x - from.x) * progress;
  const y = from.y + (to.y - from.y) * progress;
  trackCharacter(x, y);
  refreshAction();
  const scaleX = view.scale * scene.width / view.width;
  const scaleY = view.scale * scene.height / view.height;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, scene.width, scene.height);
  context.setTransform(scaleX, 0, 0, scaleY, -view.x * scaleX, -view.y * scaleY);
  if (destination) {
    const mark = pixelCenter(destination.tile);
    context.fillStyle = "#ffffcf";
    context.fillRect(mark.x - 6, mark.y - 6, 12, 12);
    context.fillStyle = "#547647";
    context.fillRect(mark.x - 4, mark.y - 4, 8, 8);
    context.fillStyle = "#ffffcf";
    context.fillRect(mark.x - 2, mark.y - 2, 4, 4);
  }

  const showFrogMotion = activityMotion && character?.id === "frog" &&
    frogActionImage.complete && frogActionImage.naturalWidth;
  const sprite = showFrogMotion ? frogActionImage : character && spriteImages.get(character.id);
  if (!sprite?.complete || !sprite.naturalWidth) return;
  const walkColumn = step && progress < 0.88 ? walkFrames[stride % walkFrames.length] : 1;
  const column = showFrogMotion ? activityMotion.frame : walkColumn;
  const row = showFrogMotion ? activityMotion.action.motionRow : directions[facing].spriteRow;
  const frameWidth = showFrogMotion ? cafeteria.actionSheet.frameWidth : frameSize;
  const drawWidth = spriteSize * frameWidth / frameSize;
  context.fillStyle = "#24392648";
  context.fillRect(x - 8, y - 1, 16, 4);
  context.fillRect(x - 5, y - 2, 10, 6);
  context.drawImage(sprite, column * frameWidth, row * frameSize,
    frameWidth, frameSize, x - drawWidth / 2, y - spriteSize + 3, drawWidth, spriteSize);
  if (activityMotion && !showFrogMotion) drawActivityProp(x, y);
}

function drawActivityProp(x, y) {
  const { action, frame } = activityMotion;
  const side = facing === "left" ? -1 : 1;
  if (typeof action.tray !== "boolean") {
    const left = x + side * 11 - 3;
    const top = y - (frame === 1 ? 24 : 17);
    context.fillStyle = "#2d4658";
    context.fillRect(left, top, 7, 8);
    context.fillStyle = "#a9ddf0";
    context.fillRect(left + 1, top + 1, 5, 6);
    return;
  }
  if (action.tray && frame === 0) return;
  const reach = !action.tray && frame > 0 ? 17 : 12;
  const left = x + side * reach - 6;
  const top = y - (!action.tray && frame === 2 ? 8 : 14);
  context.fillStyle = "#44494d";
  context.fillRect(left, top, 13, 7);
  context.fillStyle = "#dee1e3";
  context.fillRect(left + 1, top + 1, 3, 5);
  context.fillRect(left + 5, top + 1, 3, 5);
  context.fillRect(left + 9, top + 1, 3, 5);
}

function canMove() {
  return character && !activityMotion && !room.open && !chooser.open && !floorPlan.open;
}

function inTileArea(tile, [x, y, width, height]) {
  return tile.x >= x && tile.x < x + width && tile.y >= y && tile.y < y + height;
}

function availableAction() {
  if (layout !== cafeteriaWorld || step || !canMove()) return null;
  return cafeteriaActions.find(spot =>
    spot.facing === facing && inTileArea(position, spot.action.approach)
  ) || null;
}

function refreshAction() {
  const nextAction = availableAction();
  if (nextAction === activeAction) return;
  activeAction = nextAction;
  actionLink.hidden = !activeAction?.game;
  interactButton.hidden = !activeAction || Boolean(activeAction.game);
  if (activeAction?.game) {
    actionGame.textContent = activeAction.action.label;
    actionLink.href = activeAction.game.url;
    actionLink.setAttribute("aria-label", "행동, " + activeAction.game.title + " 플레이");
  } else if (activeAction) {
    interactionLabel.textContent = activeAction.action.label;
    interactButton.setAttribute("aria-label", "행동, " + activeAction.action.label);
  }
}

function playActivity(action) {
  if (action.tray === hasTray) {
    activityMessage = hasTray ? "이미 식판을 들고 있어요." : "식판대에서 식판을 먼저 집어요.";
    refreshDestination();
    return;
  }
  heldDirections.clear();
  activityMotion = { action, started: performance.now(), frame: 0 };
  activityMessage = action.during;
  refreshDestination();
  paint();
  animation = requestAnimationFrame(advanceActivity);
}

function advanceActivity(now) {
  const { action, started } = activityMotion;
  const elapsed = now - started;
  if (elapsed >= activityDuration) {
    animation = 0;
    activityMotion = null;
    if (typeof action.tray === "boolean") {
      hasTray = action.tray;
      trayStatus.hidden = !hasTray;
    }
    activityMessage = action.done;
    refreshDestination();
    paint();
    return;
  }
  const frame = elapsed < 185 ? 0 : elapsed < 525 ? 1 : 2;
  if (frame !== activityMotion.frame) {
    activityMotion.frame = frame;
    paint();
  }
  animation = requestAnimationFrame(advanceActivity);
}

function prepareStep(started) {
  const held = Array.from(heldDirections.values()).at(-1);
  const direction = held || pendingDirections.shift();
  if (!direction) return;
  facing = direction;
  const next = adjacentTile(position, direction);
  if (!isWalkable(next, layout)) return;
  stride += 1;
  step = { to: next, started };
}

function startStep() {
  if (step || !canMove()) return;
  prepareStep(performance.now());
  paint(0);
  if (step) animation = requestAnimationFrame(advanceStep);
}

function advanceStep(now) {
  animation = 0;
  // Carry elapsed time into the next tile when frames arrive late.
  while (step && now >= step.started + stepDuration) {
    const nextStart = step.started + stepDuration;
    position = step.to;
    step = null;
    const atDestination = destination && sameTile(position, destination.tile);
    const place = doorAt(position);
    if (atDestination) {
      facing = destination.place?.facing || facing;
      clearDestination();
    }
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
  if (place === villageExit) window.location.hash = "";
  else window.location.hash = place === cafeteriaPlace ? cafeteria.hash : place.id;
}

function doorAt(tile) {
  if (layout === world) return doors.get(tileIndex(tile));
  return cafeteria.exits.some(exit => sameTile(exit, tile)) ? villageExit : undefined;
}

function walkTo(tile, place) {
  if (!canMove()) return;
  const route = findPath(step?.to || position, tile, layout);
  if (!route) return;
  heldDirections.clear();
  activityMessage = "";
  if (place === cafeteriaPlace && !floorPlanImage.hasAttribute("src")) floorPlanImage.src = cafeteria.image;
  if (!step && route.length === 0) {
    clearDestination();
    facing = place?.facing || facing;
    refreshDestination();
    paint();
    const door = doorAt(tile);
    if (door) enterPlace(door);
    return;
  }
  destination = { tile, place };
  pendingDirections = route;
  refreshDestination();
  if (step) paint();
  else startStep();
}

function holdDirection(token, direction) {
  if (!canMove()) return;
  clearDestination();
  if (activityMessage) {
    activityMessage = "";
    refreshDestination();
  }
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

function showArea(nextLayout) {
  if (layout === nextLayout) return;
  stopMovement();
  if (floorPlan.open) floorPlan.close();
  if (layout === world) villagePosition = position;
  layout = nextLayout;
  const inside = layout === cafeteriaWorld;
  if (inside && !frogActionImage.src) frogActionImage.src = cafeteria.actionSheet.image;
  hasTray = false;
  trayStatus.hidden = true;
  activityMessage = "";
  refreshDestination();
  position = inside ? { ...cafeteriaWorld.spawn } : villagePosition;
  facing = inside ? "up" : "down";
  map.dataset.area = inside ? "cafeteria" : "village";
  terrain.src = inside ? cafeteria.image : "assets/village-map.webp";
  placeNav.hidden = inside;
  interiorLabels.hidden = !inside;
  interiorTools.hidden = !inside;
  total.hidden = inside;
  mapTitle.textContent = inside ? "급식실" : "게임 마을";
  areaHint.textContent = inside ? "표지를 누르면 가까이 가요. 도착하면 행동을 눌러요." : "건물을 누르면 문 앞까지 걸어가요.";
  resizeScene();
  mapTitle.focus({ preventScroll: true });
}

function syncLocation() {
  const hash = window.location.hash.slice(1);
  const inside = hash === cafeteria.hash || hash === cafeteria.gamesHash;
  showArea(inside ? cafeteriaWorld : world);
  const place = hash === cafeteria.gamesHash ? cafeteriaPlace : placesByHash.get(hash);
  if (place) {
    stopMovement();
    if (chooser.open) chooser.close();
    currentRoom = place;
    document.title = place.title + " · 게임 마을";
    room.dataset.theme = place.theme;
    roomTitle.textContent = place.title;
    roomCount.textContent = place.underConstruction ? "다음 공간 준비 중" : gameCount(place.games.length);
    roomBackLabel.textContent = inside ? "급식실로" : "마을로";
    gameList.replaceChildren(...place.games.map(createGameItem));
    gameList.hidden = place.games.length === 0;
    emptyMessage.hidden = place.underConstruction || place.games.length > 0;
    if (!room.open) room.showModal();
    room.querySelector(".room-content").scrollTop = 0;
    roomTitle.focus({ preventScroll: true });
  } else {
    const roomToFocus = currentRoom && (inside ? interiorGames : placeButtons.get(currentRoom));
    currentRoom = null;
    document.title = inside ? "급식실 · 게임 마을" : "게임 마을 · 게임 아카이브";
    if (room.open) room.close();
    if (!character) showChooser();
    else if (roomToFocus) roomToFocus.focus({ preventScroll: true });
    else paint();
  }
  refreshAction();
}

function leaveRoom() {
  window.location.hash = layout === cafeteriaWorld ? cafeteria.hash : "";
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
frogActionImage.addEventListener("load", () => paint(), { once: true });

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
interiorGames.textContent = "급식 " + gameCount(cafeteriaPlace.games.length);
findServing.hidden = !servingSpot;
if (servingSpot) findServing.addEventListener("click", () => walkTo(servingSpot.tile, servingSpot));
for (const spot of cafeteria.labels) {
  if (spot.x !== undefined) {
    const label = document.createElement(spot.marker ? "button" : "span");
    if (spot.marker) {
      label.type = "button";
      label.tabIndex = -1;
      label.className = "station-marker";
      label.setAttribute("aria-label", spot.marker + " 표지, 앞으로 이동");
      const sign = document.createElement("span");
      sign.className = "station-sign";
      sign.textContent = spot.marker;
      if (spot.action.gameId === "lunch-service") sign.classList.add("serving-sign");
      label.append(sign);
      label.addEventListener("click", () => walkTo(spot.tile, spot));
    } else {
      label.className = "interior-label";
      label.textContent = spot.title;
      label.setAttribute("aria-hidden", "true");
    }
    label.style.left = spot.x + "%";
    label.style.top = spot.y + "%";
    interiorLabels.append(label);
  }
  if (spot.tile) {
    const shortcut = document.createElement("button");
    shortcut.type = "button";
    shortcut.className = "interior-link";
    const offersServing = spot.action?.gameId === "lunch-service";
    shortcut.textContent = offersServing ? "배식 게임 · 배식대" : spot.title;
    if (offersServing) shortcut.classList.add("serving-link");
    shortcut.addEventListener("click", () => {
      floorPlan.close();
      walkTo(spot.tile, spot);
    });
    floorShortcuts.append(shortcut);
  }
}
updateCharacterButton();

scene.addEventListener("click", event => {
  const bounds = scene.getBoundingClientRect();
  const tile = {
    x: Math.floor((view.x + (event.clientX - bounds.left) / view.scale) / layout.tileSize),
    y: Math.floor((view.y + (event.clientY - bounds.top) / view.scale) / layout.tileSize),
  };
  const target = layout === cafeteriaWorld &&
    cafeteriaActions.find(spot => inTileArea(tile, spot.action.target));
  if (target) walkTo(target.tile, target);
  else if (isWalkable(tile, layout)) walkTo(tile, doorAt(tile));
});

actionLink.addEventListener("click", event => {
  if (!availableAction()?.game) event.preventDefault();
});
interactButton.addEventListener("click", () => {
  const spot = availableAction();
  if (spot && !spot.game) playActivity(spot.action);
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
  if (!canMove() || event.altKey || event.ctrlKey || event.metaKey) return;
  const key = event.key.toLowerCase();
  const action = key === "e" && availableAction();
  if (action) {
    event.preventDefault();
    if (!event.repeat) (action.game ? actionLink : interactButton).click();
    return;
  }
  const direction = directionKeys[event.key] || directionKeys[key];
  if (!direction) return;
  event.preventDefault();
  if (!event.repeat) holdDirection(event.code, direction);
});
window.addEventListener("keyup", event => heldDirections.delete(event.code));
window.addEventListener("blur", () => heldDirections.clear());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopMovement();
});

changeCharacter.addEventListener("click", showChooser);
document.querySelector("#show-floor-plan").addEventListener("click", () => {
  stopMovement();
  if (!floorPlanImage.hasAttribute("src")) floorPlanImage.src = cafeteria.image;
  floorPlan.showModal();
  refreshAction();
});
floorPlan.addEventListener("close", refreshAction);
chooser.addEventListener("close", refreshAction);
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
