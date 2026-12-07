const archiveTitle = "게임 마을 · 게임 아카이브";
const placeById = new Map(places.map((place) => [place.id, place]));
const placeLinks = new Map();
const map = document.querySelector("#map");
const mapTitle = document.querySelector("#map-title");
const placeGrid = document.querySelector("#places");
const placeTemplate = document.querySelector("#place-template");
const room = document.querySelector("#room");
const roomTitle = document.querySelector("#room-title");
const roomCount = document.querySelector("#room-count");
const roomImage = document.querySelector("#room-image");
const gameList = document.querySelector("#game-list");
const gameTemplate = document.querySelector("#game-template");
const emptyMessage = document.querySelector("#empty");
const total = document.querySelector("#total");

let currentPlace;

function gameCount(count) {
  return "게임 " + count + "개";
}

function placeStatus(place) {
  return place.underConstruction ? "새 공간 준비 중" : gameCount(place.games.length);
}

function placeImage(place) {
  return place.image || "assets/other.webp";
}

for (const place of places) {
  const link = placeTemplate.content.firstElementChild.cloneNode(true);
  link.href = "#" + place.id;
  link.dataset.theme = place.theme || "other";
  link.querySelector(".place-image").src = placeImage(place);
  link.querySelector(".place-name").textContent = place.title;
  link.querySelector(".place-note").textContent = placeStatus(place);
  placeLinks.set(place.id, link);
  placeGrid.append(link);
}

const totalGames = places.reduce((sum, place) => sum + place.games.length, 0);
total.textContent = "전체 " + gameCount(totalGames);
total.hidden = false;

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

function renderLocation(moveFocus = false) {
  const previousPlace = currentPlace;
  currentPlace = placeById.get(window.location.hash.slice(1));
  map.hidden = Boolean(currentPlace);
  room.hidden = !currentPlace;

  if (currentPlace) {
    const place = currentPlace;
    document.title = place.title + " · 게임 마을";
    room.dataset.theme = place.theme || "other";
    roomTitle.textContent = place.title;
    roomCount.textContent = place.underConstruction
      ? "다음 게임 공간을 준비하고 있어요."
      : gameCount(place.games.length);
    roomImage.src = placeImage(place);
    gameList.replaceChildren(...place.games.map(createGameItem));
    gameList.hidden = place.games.length === 0;
    emptyMessage.hidden = place.underConstruction || place.games.length > 0;
  } else {
    document.title = archiveTitle;
  }

  if (moveFocus && currentPlace !== previousPlace) {
    const focusTarget = currentPlace
      ? roomTitle
      : placeLinks.get(previousPlace?.id) || mapTitle;
    window.scrollTo(0, 0);
    focusTarget.focus({preventScroll: true});
  }
}

window.addEventListener("hashchange", () => renderLocation(true));
renderLocation();
