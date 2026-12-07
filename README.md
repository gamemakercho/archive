# 게임 마을

`index.html`을 열면 마을 지도가 표시됩니다. 장소 주소는 `#library`, `#cafeteria`, `#other`, `#construction`을 붙여 바로 열 수 있습니다.

## 게임 추가

1. `catalog.js`에서 해당 공간을 찾습니다.
2. `games`에 `title`, `url`, `description`을 넣습니다. 엽서처럼 플레이에 필요한 준비물이 있으면 `note`도 추가합니다.
3. `url`에는 브라우저에서 바로 열 수 있는 공개 게임 주소를 넣습니다. 마을과 각 공간의 게임 개수는 자동으로 갱신됩니다.

## 공간 추가

`catalog.js`의 `places` 배열에 항목을 하나 추가합니다. `id`는 다른 공간과 겹치지 않는 영문 이름으로 정합니다. `title`은 건물 이름이고 `games`에는 그곳에서 열 게임을 넣습니다.

`theme`에 `library`, `cafeteria`, `other`, `construction` 중 하나를 지정할 수 있습니다. 새 건물 그림은 가로세로 3:2 비율로 `assets`에 넣고 `image`에 파일 경로를 적습니다. `image`를 생략하면 기타 건물 그림을 사용합니다. 공사 중 건물을 새 공간으로 열 때는 해당 항목에서 `underConstruction`을 제거합니다.
