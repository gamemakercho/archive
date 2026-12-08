# 게임 마을

캐릭터를 골라 탑뷰 마을을 돌아다니는 모바일 게임 아카이브입니다. 화면 방향키나 키보드의 방향키·WASD로 이동할 수 있습니다. 길을 누르면 해당 지점으로, 건물을 누르면 그 문 앞으로 걸어갑니다. 문에 닿으면 해당 건물의 게임 목록이 열립니다.

## 게임과 건물

- [마을 열기](https://gamemakercho.github.io/archive/)
- 게임을 추가하려면 `catalog.js`의 해당 건물 `games`에 `title`, `url`, `description`을 적습니다. 준비물은 선택 항목인 `note`에 넣습니다.
- 주소 뒤에 `#library`, `#cafeteria`, `#school`, `#warehouse`, `#construction`을 붙이면 건물의 목록을 바로 열 수 있습니다. 기존 `#other` 주소는 학교 목록으로 연결됩니다.
- 지도는 가로세로 25칸으로 구성됩니다. 건물의 `door`는 문 앞 칸의 좌표이고, `mapArea`는 지도를 기준으로 한 [왼쪽, 위쪽, 너비, 높이]의 백분율입니다. 걸을 수 있는 구간은 `world.js`의 `paths`에 적습니다.

## 캐릭터 스프라이트

두 PNG 모두 배경이 투명하며 전체 크기는 96×128px입니다. 한 칸은 32×32px입니다.

| 파일 | 캐릭터 |
| --- | --- |
| [assets/frog-walk.png](assets/frog-walk.png) | 요리사 개구리 |
| [assets/yam-walk.png](assets/yam-walk.png) | 고구마 친구 |

위에서부터 아래·왼쪽·오른쪽·위 방향입니다. 각 줄에는 걷기 첫 자세, 기본 자세, 걷기 두 번째 자세가 들어 있습니다.
