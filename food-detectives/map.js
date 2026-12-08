'use strict';

const WORLD_BOUNDS = [-180, -58, 180, 83];
const ATLAS_SIZE = [640, 350];
const FLIGHT_SIZE = [800, 446];

function projection(bounds, width, height) {
  const [west, south, east, north] = bounds;
  return {
    bounds, width, height,
    point: (lon, lat) => [(lon - west) * width / (east - west), (north - lat) * height / (north - south)],
    invert: (x, y) => [west + x * (east - west), north - y * (north - south)],
  };
}

function canvasContext(canvas, width, height) {
  const density = Math.min(2, window.devicePixelRatio || 1);
  const ctx = canvas.getContext('2d');
  canvas.width = width * density;
  canvas.height = height * density;
  ctx.setTransform(density, 0, 0, density, 0, 0);
  return ctx;
}

function coastPath(ctx, polygons, point, offset) {
  ctx.beginPath();
  for (const rings of polygons) {
    for (const ring of rings) {
      ctx.moveTo(...point(ring[0][0] + offset, ring[0][1]));
      for (let i = 1; i < ring.length; i++) ctx.lineTo(...point(ring[i][0] + offset, ring[i][1]));
      ctx.closePath();
    }
  }
}

function drawTerrain(ctx, view, destinations, flight) {
  const { bounds: [west, south, east, north], point, width, height } = view;
  const step = flight ? 10 : 30;

  ctx.fillStyle = flight ? '#162942' : '#315d68';
  ctx.fillRect(0, 0, width, height);
  ctx.lineWidth = 1;
  ctx.strokeStyle = flight ? '#50647b4d' : '#a4cfc733';
  ctx.beginPath();
  for (let lon = Math.ceil(west / step) * step; lon <= east; lon += step) {
    const [x] = point(lon, 0);
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let lat = Math.ceil(south / step) * step; lat <= north; lat += step) {
    const [, y] = point(0, lat);
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  if (!flight) {
    ctx.fillStyle = '#80b3b380';
    for (const at of [[-142, 35], [-133, -5], [-106, -32], [-43, 32], [-28, -16], [-18, -36], [62, -26], [82, -42], [161, 7], [153, -18], [174, 39]]) {
      const [x, y] = point(...at);
      ctx.fillRect(x, y, 14, 2);
      ctx.fillRect(x + 4, y + 4, 6, 2);
    }
  }

  const offsets = [0];
  if (west < -180) offsets.push(-360);
  if (east > 180) offsets.push(360);
  if (!flight) {
    ctx.save();
    ctx.translate(1, 3);
    ctx.fillStyle = '#20434d';
    for (const [, polygons] of WORLD_GEOMETRY) {
      coastPath(ctx, polygons, point, 0);
      ctx.fill('evenodd');
    }
    ctx.restore();
  }

  for (const [code, polygons] of WORLD_GEOMETRY) {
    if (flight) ctx.fillStyle = destinations.has(code) ? '#4e827c' : '#385870';
    else ctx.fillStyle = destinations.has(code) ? '#efc87f' : '#9caa79';
    ctx.strokeStyle = flight ? '#60849a' : '#637859';
    ctx.lineWidth = flight ? 1.05 : 1.25;
    for (const offset of offsets) {
      coastPath(ctx, polygons, point, offset);
      ctx.fill('evenodd');
      ctx.stroke();
    }
  }

  if (!flight) {
    const relief = [[-111, 46], [-115, 43], [-78, -10], [-72, -19], [-68, -30], [8, 47], [80, 33], [85, 35], [89, 33], [137, -24], [103, 52], [26, -1]];
    for (const at of relief) {
      const [x, y] = point(...at);
      ctx.fillStyle = '#526952';
      ctx.fillRect(x + 3, y, 3, 2);
      ctx.fillRect(x + 1, y + 2, 7, 2);
      ctx.fillRect(x - 1, y + 4, 11, 2);
      ctx.fillStyle = '#e1d9a4';
      ctx.fillRect(x + 3, y, 3, 2);
    }
  }
}

function marker(ctx, x, y, fill, radius = 5) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#19303d';
  ctx.stroke();
}

function ringContains(ring, x, y) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[j];
    if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) inside = !inside;
  }
  return inside;
}

function countryAt(codes, lon, lat) {
  for (const code of codes) {
    const polygons = WORLD_GEOMETRY.find(country => country[0] === code)?.[1] ?? [];
    if (polygons.some(([outline, ...holes]) => ringContains(outline, lon, lat) && !holes.some(hole => ringContains(hole, lon, lat)))) return code;
  }
  return null;
}

function labelPositions(board, view) {
  const width = board.clientWidth;
  const height = board.clientHeight;
  const buttons = [...board.querySelectorAll('.map-pin')];
  const placements = [];
  const offsets = [[0, -27], [0, 28], [44, 0], [-44, 0], [36, -32], [-36, -32], [42, 34], [-42, 34], [0, -58], [0, 59]];
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  for (const button of buttons) {
    const [x, y] = view.point(...PLACES[button.dataset.value].pin);
    const ax = x * width / view.width;
    const ay = y * height / view.height;
    const halfWidth = button.offsetWidth / 2;
    const halfHeight = button.offsetHeight / 2;
    const inside = (x, y) => ({
      x: clamp(x, halfWidth + 4, width - halfWidth - 4),
      y: clamp(y, halfHeight + 4, height - halfHeight - 4),
    });
    const fits = ({ x, y }) => placements.every(pos =>
      Math.abs(x - pos.x) >= halfWidth + pos.halfWidth + 5 ||
      Math.abs(y - pos.y) >= halfHeight + pos.halfHeight + 5);

    let position = offsets.map(([dx, dy]) => inside(ax + dx, ay + dy)).find(fits);
    if (!position) {
      const spare = [];
      for (let y = halfHeight + 4; y <= height - halfHeight - 4; y += 8) {
        for (let x = halfWidth + 4; x <= width - halfWidth - 4; x += 8) {
          if (fits({ x, y })) spare.push({ x, y });
        }
      }
      position = spare.sort((a, b) => Math.hypot(a.x - ax, a.y - ay) - Math.hypot(b.x - ax, b.y - ay))[0] ?? inside(ax, ay);
    }
    button.style.left = position.x + 'px';
    button.style.top = position.y + 'px';
    placements.push({ ...position, ax, ay, halfWidth, halfHeight, disabled: button.disabled });
  }
  return placements;
}

function mountAtlas(board, codes, wrong, select) {
  const canvas = board.querySelector('canvas');
  const [width, height] = ATLAS_SIZE;
  const view = projection(WORLD_BOUNDS, width, height);
  const ctx = canvas.getContext('2d');
  const eligible = codes.filter(code => !wrong.includes(code));

  function paint() {
    const placements = labelPositions(board, view);
    drawTerrain(ctx, view, new Set(eligible), false);
    const xScale = width / board.clientWidth;
    const yScale = height / board.clientHeight;
    for (const pos of placements) {
      const color = pos.disabled ? '#766e72' : '#fff0af';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pos.ax * xScale, pos.ay * yScale);
      ctx.lineTo(pos.x * xScale, pos.y * yScale);
      ctx.stroke();
      marker(ctx, pos.ax * xScale, pos.ay * yScale, color, 7);
    }
  }

  canvas.addEventListener('click', event => {
    const box = canvas.getBoundingClientRect();
    const coordinates = view.invert((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
    const country = countryAt(eligible, ...coordinates);
    if (country) select(country);
  });

  paint();
  const observer = new ResizeObserver(paint);
  observer.observe(board);
  return () => observer.disconnect();
}

function fitFlight(from, to) {
  const [startLon, startLat] = PLACES[from].point;
  const [destinationLon, endLat] = PLACES[to].point;
  const difference = (destinationLon - startLon + 540) % 360 - 180;
  const endLon = startLon + difference;
  const middle = (startLon + endLon) / 2;
  const span = Math.max(52, Math.abs(difference) + 42, Math.abs(startLat - endLat) * 1.25 + 24);
  const view = projection([middle - span / 2, Math.min(startLat, endLat) - 19, middle + span / 2, Math.max(startLat, endLat) + 23], ...FLIGHT_SIZE);
  const start = view.point(startLon, startLat);
  const end = view.point(endLon, endLat);
  const altitude = Math.min(start[1], end[1]) - Math.max(32, Math.min(83, Math.hypot(end[0] - start[0], end[1] - start[1]) * 0.23));
  const bend = [(start[0] + end[0]) / 2 + (Math.abs(difference) < 10 ? -95 : 0), altitude];
  return { view, start, bend, end };
}

function curvePoint({ start, bend, end }, t) {
  const s = 1 - t;
  return [s * s * start[0] + 2 * s * t * bend[0] + t * t * end[0], s * s * start[1] + 2 * s * t * bend[1] + t * t * end[1]];
}

function drawTrail(ctx, arc, t) {
  ctx.beginPath();
  ctx.moveTo(...arc.start);
  for (let i = 1; i <= 54; i++) ctx.lineTo(...curvePoint(arc, t * i / 54));
  ctx.stroke();
}

function animateFlight(section, from, to, arrived) {
  const canvas = section.querySelector('#flight-base');
  const trace = section.querySelector('#flight-trace');
  const plane = section.querySelector('#plane');
  const meter = section.querySelector('#flight-meter');
  const arc = fitFlight(from, to);
  const [width, height] = FLIGHT_SIZE;
  const base = canvasContext(canvas, width, height);
  const ink = canvasContext(trace, width, height);
  drawTerrain(base, arc.view, new Set([from, to]), true);
  base.lineWidth = 2.5;
  base.strokeStyle = '#e4d6a1';
  base.setLineDash([7, 9]);
  drawTrail(base, arc, 1);

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration = reduced ? 90 : 2050;
  const hold = reduced ? 130 : 290;
  let started;
  let frame;

  function tick(now) {
    started ??= now;
    const elapsed = now - started;
    const progress = Math.min(1, elapsed / duration);
    const t = reduced ? 1 : progress * progress * (3 - 2 * progress);
    const [x, y] = curvePoint(arc, t);
    const tangentStart = curvePoint(arc, Math.max(0, t - 0.005));
    const tangentEnd = curvePoint(arc, Math.min(1, t + 0.005));
    const heading = Math.atan2((tangentEnd[1] - tangentStart[1]) * trace.clientHeight / height,
      (tangentEnd[0] - tangentStart[0]) * trace.clientWidth / width) * 180 / Math.PI + 90;

    ink.clearRect(0, 0, width, height);
    ink.lineCap = 'round';
    ink.lineJoin = 'round';
    ink.lineWidth = 10;
    ink.strokeStyle = '#ffc78442';
    drawTrail(ink, arc, t);
    ink.lineWidth = 4;
    ink.strokeStyle = '#ffe599';
    drawTrail(ink, arc, t);
    const signal = 10 + (reduced ? 0 : 6 * (0.5 + 0.5 * Math.sin(elapsed / 130)));
    ink.beginPath();
    ink.arc(...arc.end, signal, 0, Math.PI * 2);
    ink.lineWidth = 2;
    ink.strokeStyle = '#e4ffcb80';
    ink.stroke();
    marker(ink, ...arc.start, '#a5e8d1', 6);
    marker(ink, ...arc.end, '#e5ffc9', 7);

    plane.style.left = String(x * 100 / width) + '%';
    plane.style.top = String(y * 100 / height) + '%';
    plane.style.transform = 'translate(-50%, -50%) rotate(' + heading + 'deg)';
    plane.hidden = false;
    meter.value = reduced ? 100 : Math.round(progress * 100);

    if (elapsed >= duration + hold) arrived();
    else frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}
