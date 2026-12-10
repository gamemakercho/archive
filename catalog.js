// games에는 공개 게임 주소를, door에는 지도에서 문 앞에 해당하는 칸을 넣습니다.
const places = [
  {
    id: "library",
    title: "도서관",
    theme: "library",
    door: { x: 4, y: 8 },
    mapArea: [5, 10, 28, 23],
    games: [
      {
        title: "고양이가 된 사서",
        url: "https://gamemakercho.github.io/cat-librarian/",
        description: "몸이 바뀐 사서와 고양이를 도와 도서관에 숨은 단서를 찾아요.",
        note: "현장 방탈출 · 도서관 엽서 필요",
      },
      {
        title: "뒤바뀐 도서관 · 책을 부탁해!",
        url: "https://gamemakercho.github.io/library-game1/",
        description: "떨어지는 책을 카트로 받아 서가에 꽂아요.",
      },
      {
        title: "우당탕! 물감 청소",
        url: "https://gamemakercho.github.io/cleaning-game/",
        description: "걸레를 밀어 바닥의 물감 자국을 닦아요.",
      },
      {
        title: "책을 올바른 순서로 제자리에!",
        url: "https://gamemakercho.github.io/bookband/",
        description: "북카트에 놓인 책 열 권을 알맞은 자리에 꽂아요.",
      },
      {
        title: "반납 도서 분류하기",
        url: "https://gamemakercho.github.io/booksort/",
        description: "반납함에서 나온 책을 일반·어린이·유아 자료로 분류해요.",
      },
      {
        title: "사서를 잡아라!",
        url: "https://gamemakercho.github.io/catch-librarian/",
        description: "고양이와 함께 달려 사서를 따라잡아요.",
        note: "엔딩 퍼즐에 종이 엽서 필요",
      },
      {
        title: "안 돼! 사서님!",
        url: "https://gamemakercho.github.io/library/playable/",
        description: "고양이를 움직여 서가에 위태롭게 매달린 사서를 구해요.",
      },
    ],
  },
  {
    id: "cafeteria",
    title: "급식실",
    theme: "cafeteria",
    door: { x: 20, y: 8 },
    mapArea: [68, 10, 27, 23],
    games: [
      {
        id: "nutritioncycle",
        title: "튼튼바퀴! 식품구성자전거",
        url: "https://gamemakercho.github.io/nutritioncycle/",
        description: "자전거를 움직여 여러 식품군의 음식을 골고루 모아요.",
      },
      {
        id: "lunch-service",
        title: "급식실 타이쿤",
        url: "https://gamemakercho.github.io/lucnhtime/",
        description: "밥·국·반찬을 눌러 화면에 나온 주문대로 식판을 채워요.",
      },
      {
        title: "급식실 소동",
        url: "https://gamemakercho.github.io/lunchroom/",
        description: "테이블을 닦고 우유팩과 식기를 정리해요.",
      },
      {
        title: "감자, 급식 갑니다!",
        url: "https://gamemakercho.github.io/potato-lunch/",
        description: "감자 한 알과 함께 밭에서 급식실까지 달려요.",
      },
      {
        id: "frogjump",
        title: "밈청이의 거미줄 스윙",
        url: "./frogjump/",
        description: "고리에 거미줄을 걸어 급식실에서 옥상까지 올라가고, 마지막 점프 거리를 기록해요.",
      },
    ],
  },
  {
    id: "school",
    aliases: ["other"],
    title: "학교",
    theme: "school",
    door: { x: 12, y: 8 },
    mapArea: [34, 6, 32, 27],
    games: [
      {
        id: "food-detectives",
        title: "세계 음식문화 수사대",
        url: "./food-detectives/",
        description: "음식 그림을 보고 세계를 비행해 사라진 맛 지도를 찾아요.",
      },
      {
        title: "사라진 비법 요리책",
        url: "https://gamemakercho.github.io/lunchroom/mihyang-detective/",
        description: "한식박물관의 사진과 용의자 진술을 대조해 사라진 요리책을 찾아요.",
      },
    ],
  },
  {
    id: "warehouse",
    title: "창고",
    theme: "warehouse",
    door: { x: 4, y: 18 },
    mapArea: [3, 50, 30, 22],
    games: [],
  },
  {
    id: "construction",
    title: "공사 중",
    theme: "construction",
    door: { x: 20, y: 18 },
    mapArea: [67, 50, 30, 23],
    underConstruction: true,
    games: [],
  },
];
