'use strict';

const ROUND_COUNT = 6;
const SAVE_KEY = 'food-trail-detectives-v3';
const CHARACTER_KEY = 'game-village.character';
const ARCHIVE_PATH = '/archive/food-detectives/';
const inArchive = location.pathname.startsWith(ARCHIVE_PATH);
const backToSchool = inArchive ? '../#school' : 'https://gamemakercho.github.io/archive/#school';

const CHARACTERS = {
  frog: { name: '밈청이', asset: 'frog-walk.png' },
  yam: { name: '까누', asset: 'yam-walk.png' },
};

const game = document.getElementById('game');
const popup = document.getElementById('popup');
const dialogContent = document.getElementById('dialog-content');
const profile = document.getElementById('profile');
const noteCount = document.getElementById('note-count');

function readItem(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function readJson(key) {
  try { return JSON.parse(readItem(key)); } catch { return null; }
}

const saved = readJson(SAVE_KEY);
const legacy = readJson('food-trail-detectives-v2');
const legacyIds = ['banh-xeo', 'khachapuri', 'causa', 'pastilla'];
const knownFoods = saved?.notebook ?? (legacy?.notebook ?? []).map(index => legacyIds[index]);
const notes = new Set(Array.isArray(knownFoods) ? knownFoods.filter(id => DISH_BY_ID.has(id)) : []);
let character = readItem(CHARACTER_KEY);
if (!Object.hasOwn(CHARACTERS, character)) {
  const passed = new URLSearchParams(location.search).get('character');
  character = Object.hasOwn(CHARACTERS, passed) ? passed : null;
}
let run = saved?.run?.route?.length === ROUND_COUNT && saved.run.route.every(stop => DISH_BY_ID.has(stop.id))
  ? saved.run
  : null;
let best = Number.isFinite(saved?.best) ? saved.best : 0;
let view = 'home';
let trip;
let cancelFlight;
let cancelAtlas;
let chaseTimer;
let modalOpener;

function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ notebook: [...notes], run, best })); } catch {
    // A private or storage-disabled browser can still play the current case.
  }
}

function shuffle(items) {
  const array = [...items];
  for (let index = array.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [array[index], array[other]] = [array[other], array[index]];
  }
  return array;
}

function destinations(correct) {
  const pool = shuffle(COUNTRY_CODES.filter(code => code !== correct));
  const selected = [correct];
  for (const code of pool) {
    const [lon, lat] = PLACES[code].pin;
    if (selected.every(other => Math.hypot(
      (lon - PLACES[other].pin[0]) / 360,
      (lat - PLACES[other].pin[1]) / 230,
    ) >= 0.128)) selected.push(code);
    if (selected.length === 4) return shuffle(selected);
  }
  return shuffle([...selected, ...pool.filter(code => !selected.includes(code)).slice(0, 4 - selected.length)]);
}

function makeRoute() {
  const used = new Set();
  const route = [];
  for (const item of shuffle(DISHES)) {
    if (used.has(item.country)) continue;
    used.add(item.country);
    route.push({ id: item.id, choices: destinations(item.country) });
    if (route.length === ROUND_COUNT) break;
  }
  return route;
}

function chooseCharacter(id) {
  if (!Object.hasOwn(CHARACTERS, id)) return;
  character = id;
  try { localStorage.setItem(CHARACTER_KEY, id); } catch {
    // Selection remains usable for this visit.
  }
  render({ focus: '[data-action="character"][data-value="' + id + '"]' });
}

function chooseStart() {
  if (!character) return;
  run = { route: makeRoute(), index: 0, phase: 'map', wrong: [], origin: 'kr', arrived: null, score: 0 };
  save();
  resume();
}

function resume() {
  if (!character || !run) return;
  view = 'play';
  render({ top: true, focus: '#heading' });
  if (run.phase === 'chase') beginChase();
}

function returnHome() {
  cancelFlight?.();
  cancelFlight = undefined;
  trip = undefined;
  clearTimeout(chaseTimer);
  view = 'home';
  render({ top: true, focus: '#heading' });
}

const stop = () => run.route[run.index];
const dish = () => DISH_BY_ID.get(stop().id);

function button(text, action, kind = 'primary', attributes = '') {
  return `<button type="button" class="btn ${kind}" data-action="${action}" ${attributes}>${text}</button>`;
}

function sprite(id, classes = '') {
  const asset = CHARACTERS[id].asset;
  const prefix = inArchive ? '../assets/' : 'assets/';
  const version = id === 'frog' ? '5' : '3';
  return `<span aria-hidden="true" class="sprite ${classes}" style="--sprite:url('${prefix}${asset}?v=${version}')"></span>`;
}

function tile(sheet, index, alt, css = '') {
  const description = alt ? `role="img" aria-label="${alt}"` : 'aria-hidden="true"';
  return `<span class="atlas-tile ${css}" ${description} style="--sheet:url('assets/${sheet}.webp');--tile-x:${(index % 3) * 50}%;--tile-y:${index < 3 ? 0 : 100}%"></span>`;
}

function foodPicture(item) {
  return item.sheet ? tile(item.sheet, item.tile, item.appearance)
    : `<img class="food-image" alt="${item.appearance}" src="assets/dish-${item.tile}.webp" width="768" height="512">`;
}

function foodLabel(item) {
  return `<strong class="food-name">${item.name}</strong><span class="local">${item.local}</span>`;
}

function foodFacts(item) {
  return `<dl><dt>생김새</dt><dd>${item.appearance}</dd><dt>음식문화</dt><dd>${item.culture}</dd></dl>`;
}

function homePanel() {
  const hasRun = run && run.phase !== 'end';
  return `<section class="intro">
    <figure class="home-art">
      ${tile('land-c', 5, '노을빛 국제 터미널 앞 돌길')}
      <img class="wanted" src="assets/magpie.png" alt="" width="184" height="122">
      <figcaption>용의자 · 맛 지도를 훔친 까치</figcaption>
    </figure>
    <p class="eyebrow">사건 파일 · 사라진 맛 지도</p>
    <h1 id="heading" tabindex="-1">세계 음식문화 <em>수사대</em></h1>
    <p class="intro-copy">까치가 남긴 음식 게시물을 보고 지도에서 나라를 찍으세요. 여섯 곳을 추적해 맛 지도를 되찾는 임무예요.</p>
    <div class="choose" role="group" aria-label="수사 캐릭터 선택">
      ${Object.entries(CHARACTERS).map(([id, entry]) => `<button class="pick-avatar" type="button" data-action="character" data-value="${id}" aria-pressed="${character === id}">
        ${sprite(id)}<span>${entry.name}</span></button>`).join('')}
    </div>
    <div class="actions">
      ${button(hasRun ? '수사 이어가기' : '수사 시작', hasRun ? 'resume' : 'start', 'primary', character ? '' : 'disabled')}
      ${hasRun ? button('새 수사', 'start', 'secondary', character ? '' : 'disabled') : ''}
    </div>
    <p class="intro-meta">음식 40종 · 랜드마크 17곳 · 한 판 6문제</p>
  </section>`;
}

function meter() {
  const cleared = run.phase === 'landed' || run.phase === 'chase' || run.phase === 'caught' || run.phase === 'end';
  return `<div class="case-meter">
    <strong>추적 ${run.index + 1}/${ROUND_COUNT}</strong>
    <ol aria-label="추적 진행" class="stamps">${run.route.map((entry, i) => {
      if (i < run.index || (i === run.index && cleared)) return '<li class="clear" aria-label="완료">✓</li>';
      return i === run.index ? '<li class="active" aria-current="step"></li>' : '<li aria-label="추적 전"></li>';
    }).join('')}</ol>
    <span><b>${run.score}</b>점</span>
  </div>`;
}

function casePanel() {
  const item = dish();
  return `${meter()}
    <article class="post" aria-label="용의자 음식 게시물">
      <header class="post-head">
        <img src="assets/magpie.png" width="38" height="32" alt=""><strong>지도 도둑의 게시물</strong><span>위치 숨김</span>
      </header>
      <button class="picture-button" type="button" data-action="inspect" aria-haspopup="dialog" aria-label="음식 그림 확대">${foodPicture(item)}<span class="zoom" aria-hidden="true">⊕</span></button>
      <div class="post-name">${foodLabel(item)}</div>
    </article>
    <section class="atlas" aria-labelledby="heading">
      <div class="atlas-head"><h2 id="heading" tabindex="-1">어느 나라로 갈까요?</h2><span>나라를 찍으면 출발</span></div>
      <div class="atlas-board" id="atlas-board" role="group" aria-label="세계 지도 후보 국가">
        <canvas id="atlas-map" width="640" height="350" role="img" aria-label="후보 나라를 누를 수 있는 세계 지도"></canvas>
        ${stop().choices.map(code => `<button type="button" class="map-pin" data-action="fly" data-value="${code}" ${run.wrong.includes(code) ? 'disabled' : ''}><span aria-hidden="true">${run.wrong.includes(code) ? '×' : '◆'}</span>${PLACES[code].name}</button>`).join('')}
      </div>
      ${run.wrong.length ? '<p class="atlas-caption">다른 항로를 살펴보세요.</p>' : ''}
    </section>`;
}

function flightPanel() {
  const from = PLACES[trip.from];
  const to = PLACES[trip.to];
  return `<section class="flight" id="flight" aria-labelledby="heading">
    <header><p class="eyebrow">추적 비행</p><h2 id="heading" tabindex="-1">${to.name}행</h2></header>
    <div class="flight-board" role="img" aria-label="${from.city}에서 ${to.city}까지 비행기가 이동하는 항로">
      <canvas id="flight-base" width="800" height="446"></canvas>
      <canvas id="flight-trace" width="800" height="446" aria-hidden="true"></canvas>
      <img id="plane" src="assets/plane.png" width="32" height="32" alt="" hidden>
    </div>
    <div class="boarding">
      <div><small>출발</small><strong>${from.city}</strong></div>
      ${sprite(character, 'traveler')}
      <div><small>도착</small><strong>${to.city}</strong></div>
    </div>
    <progress id="flight-meter" max="100" value="0" aria-label="비행 진행률"></progress>
  </section>`;
}

function arrivalPanel() {
  const place = PLACES[run.arrived];
  const item = dish();
  const correct = run.phase === 'landed';
  const last = run.index + 1 === ROUND_COUNT;
  return `${meter()}
    <section class="arrival" aria-labelledby="heading">
      <figure class="landmark">
        ${tile(...place.scene, place.city + '의 ' + place.landmark + ' 픽셀 일러스트')}
        <figcaption><strong>${place.landmark}</strong><span>${place.name} · ${place.city}</span></figcaption>
      </figure>
      <div class="arrival-body">
        <p class="eyebrow">${correct ? '행선지 확인' : '현지 탐문'}</p>
        <h2 id="heading" tabindex="-1">${place.name} 도착!</h2>
        ${correct ? `<article class="arrival-food">
          <div class="thumbnail">${foodPicture(item)}</div><div>${foodLabel(item)}</div>
          ${foodFacts(item)}
        </article>
        <p class="arrival-lead">${last ? '터미널에서 용의자를 발견했어요!' : '음식 카드가 수사수첩에 등록됐어요.'}</p>
        ${button(last ? '범인 따라잡기' : '새 게시물 확인', last ? 'chase' : 'advance')}`
        : `<p>이곳에서는 용의자의 흔적을 찾지 못했어요. 남은 나라를 살펴보세요.</p>
        ${button('지도로 돌아가기', 'retry')}`}
      </div>
    </section>`;
}

function chasePanel() {
  const caught = run.phase === 'caught';
  return `<section class="capture${caught ? ' is-caught' : ''}" aria-labelledby="heading">
    <header><p class="eyebrow">터미널 추격</p><h2 id="heading" tabindex="-1">${caught ? '지도 도둑 검거!' : '까치를 따라잡아라!'}</h2></header>
    <div class="chase-scene">
      ${tile('land-c', 5, '노을빛 국제 터미널의 돌길')}
      <div class="pursuer">${sprite(character, 'run-sprite')}</div>
      <img class="suspect" src="assets/magpie.png" width="184" height="122" alt="" aria-hidden="true">
      ${caught ? '<div class="capture-stamp" aria-hidden="true">검거</div>' : ''}
    </div>
    <div class="capture-body">
      <p>${caught ? CHARACTERS[character].name + '가 까치를 붙잡고 사라진 맛 지도를 되찾았어요.' : '까치가 말아 둔 맛 지도를 들고 달아나고 있어요.'}</p>
      ${caught ? button('수사 결과', 'end') : ''}
    </div>
  </section>`;
}

function resultPanel() {
  return `<section class="result">
    <div class="result-cast">${sprite(character)}</div>
    <p class="eyebrow">사건 해결 · 맛 지도 회수</p>
    <h1 id="heading" tabindex="-1">수사 완료!</h1>
    <p class="record"><strong>${run.score}</strong> / ${ROUND_COUNT * 100}점 <span>최고 ${best}점</span></p>
    <ol class="result-route" aria-label="이번에 찾은 음식">
      ${run.route.map(({ id }) => {
        const item = DISH_BY_ID.get(id);
        return `<li><div class="thumbnail">${foodPicture(item)}</div><div><b>${item.name}</b><span>${PLACES[item.country].name}</span></div></li>`;
      }).join('')}
    </ol>
    <div class="actions">${button('다시 수사하기', 'start')}${button('수사수첩', 'notes', 'secondary', 'aria-haspopup="dialog"')}</div>
    <a class="village-link" href="${backToSchool}">게임 마을로</a>
  </section>`;
}

function render({ top, focus } = {}) {
  cancelAtlas?.();
  cancelAtlas = undefined;
  if (view === 'home') game.innerHTML = homePanel();
  else if (trip) game.innerHTML = flightPanel();
  else if (run.phase === 'landed' || run.phase === 'wrong') game.innerHTML = arrivalPanel();
  else if (run.phase === 'chase' || run.phase === 'caught') game.innerHTML = chasePanel();
  else if (run.phase === 'end') game.innerHTML = resultPanel();
  else game.innerHTML = casePanel();

  profile.innerHTML = character ? sprite(character) + `<span>${CHARACTERS[character].name}</span>` : '';
  profile.hidden = !character;
  noteCount.textContent = notes.size;
  const atlas = document.getElementById('atlas-board');
  if (atlas) cancelAtlas = mountAtlas(atlas, stop().choices, run.wrong, fly);
  if (top) window.scrollTo(0, 0);
  if (focus && !popup.open) game.querySelector(focus)?.focus({ preventScroll: true });
}

function openDialog(title, content) {
  modalOpener = document.activeElement;
  dialogContent.innerHTML = `<header class="dialog-head"><h2 id="dialog-title">${title}</h2>${button('닫기', 'close', 'secondary small', 'autofocus')}</header>${content}`;
  popup.showModal();
  popup.scrollTop = 0;
}

function inspect() {
  const item = dish();
  openDialog(item.name, `<div class="inspect-art">${foodPicture(item)}</div><p class="inspect-text">${item.appearance}</p>`);
}

function notebook() {
  const list = DISHES.filter(item => notes.has(item.id)).map(item => `<article class="memo">
    <div class="thumbnail">${foodPicture(item)}</div><div><p class="memo-country">${PLACES[item.country].name} · ${PLACES[item.country].landmark}</p>${foodLabel(item)}</div>
    ${foodFacts(item)}
    ${item.source ? `<a href="${item.source[1]}" target="_blank" rel="noopener noreferrer">${item.source[0]}</a>` : ''}
  </article>`).join('');
  openDialog(`수사수첩 · ${notes.size}/${DISHES.length}`, list || '<p class="inspect-text">찾아낸 나라와 음식 카드가 여기에 모여요.</p>');
}

function fly(destination) {
  if (trip || run.phase !== 'map' || run.wrong.includes(destination) || !stop().choices.includes(destination)) return;
  const flight = { from: run.origin, to: destination };
  trip = flight;
  render({ top: true, focus: '#heading' });
  cancelFlight = animateFlight(document.getElementById('flight'), flight.from, flight.to, () => {
    if (flight !== trip) return;
    trip = undefined;
    cancelFlight = undefined;
    run.arrived = destination;
    run.origin = destination;
    if (destination === dish().country) {
      run.phase = 'landed';
      run.score += 100 - run.wrong.length * 20;
      notes.add(dish().id);
    } else {
      run.phase = 'wrong';
      run.wrong.push(destination);
    }
    save();
    render({ top: true, focus: '#heading' });
  });
}

function updateRound(next) {
  if (next) {
    run.index++;
    run.wrong = [];
  }
  run.phase = 'map';
  save();
  render({ top: true, focus: '#heading' });
}

function beginChase() {
  clearTimeout(chaseTimer);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  chaseTimer = window.setTimeout(() => {
    if (view !== 'play' || run.phase !== 'chase') return;
    run.phase = 'caught';
    save();
    render({ focus: '#heading' });
  }, reduced ? 180 : 2360);
}

document.addEventListener('click', event => {
  const trigger = event.target.closest('button[data-action]');
  if (!trigger || trigger.disabled) return;
  switch (trigger.dataset.action) {
    case 'home': returnHome(); break;
    case 'character': chooseCharacter(trigger.dataset.value); break;
    case 'start': chooseStart(); break;
    case 'resume': resume(); break;
    case 'notes': notebook(); break;
    case 'inspect': inspect(); break;
    case 'close': popup.close(); break;
    case 'fly': fly(trigger.dataset.value); break;
    case 'retry': updateRound(false); break;
    case 'advance': updateRound(true); break;
    case 'chase':
      run.phase = 'chase';
      save();
      render({ top: true, focus: '#heading' });
      beginChase();
      break;
    case 'end':
      run.phase = 'end';
      best = Math.max(run.score, best);
      save();
      render({ top: true, focus: '#heading' });
      break;
  }
});

popup.addEventListener('click', event => {
  if (event.target === popup) popup.close();
});
popup.addEventListener('close', () => {
  if (modalOpener?.isConnected) modalOpener.focus({ preventScroll: true });
});

render();
