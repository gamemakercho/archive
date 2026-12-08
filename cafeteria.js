// Rectangles map onto the floor in cafeteria-interior.webp.
const cafeteriaWorld = createWorld(96, 32, { x: 86, y: 27 }, [
  // Public dining aisles and the two sides of the serving counter.
  [84, 6, 6, 21],
  [47, 9, 2, 18],
  [47, 12, 43, 1],
  [47, 19, 43, 1],
  [47, 26, 43, 1],
  [42, 9, 5, 15],
  [36, 10, 8, 1],
  [36, 10, 1, 7],
  [85, 26, 3, 4],

  // Kitchen, service corridor and rooms on the left of the plan.
  [11, 13, 26, 4],
  [28, 17, 9, 10],
  [2, 16, 13, 1],
  [12, 16, 3, 14],
  [9, 16, 2, 6],
  [7, 13, 2, 4],
  [14, 24, 5, 3],
]);

const cafeteria = {
  hash: "cafeteria-room",
  gamesHash: "cafeteria-room/games",
  image: "assets/cafeteria-interior.webp",
  exits: [85, 86, 87, 12, 13, 14].map(x => ({ x, y: 29 })),
  labels: [
    { title: "화장실 · 샤워실", x: 6.2, y: 22.3, tile: { x: 7, y: 13 } },
    { title: "휴게실", x: 7, y: 56.4, tile: { x: 10, y: 20 } },
    { title: "영양교사실", x: 22.4, y: 57.6, tile: { x: 18, y: 25 } },
    { title: "조리공간", x: 25.6, y: 45.7, tile: { x: 25, y: 14 } },
    { title: "선택 메뉴대", x: 45.3, y: 17.8 },
    { title: "배식대", x: 41.1, y: 34.9, tile: { x: 42, y: 16 } },
    { title: "식판 · 수저 · 젓가락", x: 45.3, y: 74 },
    { title: "식사공간", x: 69, y: 49.9, tile: { x: 66, y: 19 } },
    { title: "퇴식구", x: 95.7, y: 15.8 },
    { title: "물 · 컵", x: 95.7, y: 54.6 },
    { title: "마을로", x: 89.7, y: 87 },
  ],
};
