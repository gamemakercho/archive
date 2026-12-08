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
  actionSheet: { image: "assets/frog-cafeteria-actions.png", frameWidth: 176 },
  exits: [85, 86, 87, 12, 13, 14].map(x => ({ x, y: 29 })),
  labels: [
    { title: "화장실 · 샤워실", x: 6.2, y: 22.3, tile: { x: 7, y: 14 } },
    { title: "휴게실", x: 5.9, y: 58.4, tile: { x: 6, y: 19 } },
    { title: "영양교사실", x: 22.4, y: 57.6, tile: { x: 18, y: 25 } },
    { title: "조리공간", x: 25.6, y: 45.7, tile: { x: 25, y: 14 } },
    { title: "선택 메뉴대", x: 45.3, y: 17.8 },
    {
      title: "배식대",
      marker: "배식 게임",
      x: 37.9,
      y: 39.8,
      tile: { x: 36, y: 16 },
      facing: "right",
      action: {
        gameId: "lunch-service",
        label: "배식 시작",
        approach: [36, 13, 1, 9],
        target: [37, 11, 5, 12],
      },
    },
    {
      title: "식판대",
      marker: "식판대",
      x: 45.2,
      y: 74.1,
      tile: { x: 47, y: 25 },
      facing: "left",
      action: {
        label: "식판 집기",
        motionRow: 0,
        tray: true,
        during: "식판을 집는 중…",
        done: "식판을 집었어요.",
        approach: [47, 24, 1, 3],
        target: [40, 24, 7, 3],
      },
    },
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
    {
      title: "퇴식구",
      marker: "퇴식구",
      x: 94.7,
      y: 18,
      tile: { x: 89, y: 9 },
      facing: "right",
      action: {
        label: "식판 반납",
        motionRow: 2,
        tray: false,
        during: "식판을 반납하는 중…",
        done: "식판을 반납했어요.",
        approach: [89, 6, 1, 7],
        target: [90, 4, 4, 9],
      },
    },
    {
      title: "물 코너",
      marker: "물 코너",
      x: 94.7,
      y: 54.6,
      tile: { x: 89, y: 20 },
      facing: "right",
      action: {
        label: "물 마시기",
        motionRow: 1,
        during: "컵을 들어 물을 마시는 중…",
        done: "물 한 모금 마셨어요.",
        approach: [89, 18, 1, 8],
        target: [90, 17, 4, 9],
      },
    },
    { title: "마을로", x: 89.7, y: 87 },
  ],
};
