// Rectangles describe walkable tiles in the cafeteria floor plan.
const cafeteriaWorld = createWorld(96, 32, { x: 86, y: 27 }, [
  // Public dining aisles and the two sides of the serving counter.
  [84, 6, 6, 21],
  [47, 6, 43, 1],
  [47, 6, 2, 21],
  [47, 12, 43, 1],
  [47, 19, 43, 1],
  [47, 26, 43, 1],
  [42, 9, 5, 15],
  [36, 10, 8, 1],
  [36, 11, 1, 12],
  [85, 26, 3, 4],

  // Kitchen, service corridor and rooms on the left of the plan.
  [11, 13, 26, 4],
  [28, 17, 9, 10],
  [11, 17, 4, 10],
  [12, 27, 3, 3],

  // The lounge and office doors face across the corridor on row 25.
  [5, 25, 14, 1],
  [16, 24, 3, 3],
  [5, 26, 4, 1],
  [5, 20, 1, 5],
  [3, 16, 6, 4],

  // The bathroom has one entrance through the shared lounge wall.
  [6, 13, 3, 2],
  [6, 15, 1, 1],
]);

const cafeteria = {
  hash: "cafeteria-room",
  gamesHash: "cafeteria-room/games",
  image: "assets/cafeteria-interior.webp?v=6",
  exits: [85, 86, 87, 12, 13, 14].map(x => ({ x, y: 29 })),
  labels: [
    { title: "화장실 · 샤워실", x: 6.2, y: 22.3, tile: { x: 7, y: 14 } },
    { title: "휴게실", x: 5.9, y: 58.4, tile: { x: 6, y: 19 } },
    { title: "영양교사실", x: 22.4, y: 57.6, tile: { x: 18, y: 25 } },
    { title: "조리공간", x: 25.6, y: 45.7, tile: { x: 25, y: 14 } },
    { title: "선택 메뉴대", x: 45.3, y: 17.8 },
    {
      title: "배식대",
      x: 41.1,
      y: 34.9,
      tile: { x: 36, y: 16 },
      facing: "right",
      action: {
        gameId: "lunch-service",
        label: "배식 시작",
        approach: [36, 13, 1, 9],
        target: [37, 11, 5, 12],
      },
    },
    { title: "식판 · 수저 · 젓가락", x: 45.3, y: 74 },
    { title: "식사공간", x: 69, y: 49.9, tile: { x: 66, y: 19 } },
    {
      title: "식품구성자전거 포스터",
      tile: { x: 67, y: 6 },
      facing: "up",
      action: {
        gameId: "nutritioncycle",
        label: "자전거 경주",
        approach: [66, 6, 3, 1],
        target: [65, 2, 4, 4],
      },
    },
    { title: "퇴식구", x: 95.7, y: 15.8 },
    { title: "물 · 컵", x: 95.7, y: 54.6 },
    { title: "마을로", x: 89.7, y: 87 },
  ],
};
