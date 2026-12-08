'use strict';

// Airport and pin coordinates are longitude, latitude. A pin sits inside
// the country independently of the landmark stop used for the flight.
const PLACES = {
  kr: { name: '대한민국', city: '인천', point: [126.44, 37.46] },
  jp: { name: '일본', city: '도쿄', point: [139.75, 35.66], pin: [138.2, 36.3], landmark: '도쿄 타워', scene: ['land-a', 0] },
  cn: { name: '중국', city: '베이징', point: [116.02, 40.35], pin: [104.9, 34.4], landmark: '만리장성', scene: ['land-a', 1] },
  vn: { name: '베트남', city: '호이안', point: [108.33, 15.88], pin: [107.3, 16.3], landmark: '호이안 올드타운', scene: ['land-a', 2] },
  th: { name: '태국', city: '방콕', point: [100.49, 13.74], pin: [101.2, 15.3], landmark: '왓 아룬', scene: ['land-a', 3] },
  in: { name: '인도', city: '아그라', point: [78.04, 27.18], pin: [79.3, 22.3], landmark: '타지마할', scene: ['land-a', 4] },
  ge: { name: '조지아', city: '트빌리시', point: [44.81, 41.69], pin: [43.4, 42.1], landmark: '나리칼라 요새', scene: ['land-a', 5] },
  it: { name: '이탈리아', city: '로마', point: [12.49, 41.89], pin: [12.5, 43.1], landmark: '콜로세움', scene: ['land-b', 0] },
  fr: { name: '프랑스', city: '파리', point: [2.29, 48.86], pin: [2.9, 46.7], landmark: '에펠탑', scene: ['land-b', 1] },
  es: { name: '스페인', city: '바르셀로나', point: [2.17, 41.4], pin: [-3.4, 40], landmark: '사그라다 파밀리아', scene: ['land-b', 2] },
  gb: { name: '영국', city: '런던', point: [-0.12, 51.5], pin: [-2, 54], landmark: '빅벤', scene: ['land-b', 3] },
  tr: { name: '튀르키예', city: '이스탄불', point: [28.98, 41.01], pin: [35, 39.1], landmark: '아야 소피아', scene: ['land-b', 4] },
  ma: { name: '모로코', city: '페스', point: [-5, 34.06], pin: [-6, 31.8], landmark: '밥 부즐루드 청색문', scene: ['land-b', 5] },
  us: { name: '미국', city: '뉴욕', point: [-74.04, 40.69], pin: [-99.4, 38.5], landmark: '자유의 여신상', scene: ['land-c', 0] },
  mx: { name: '멕시코', city: '유카탄', point: [-88.57, 20.68], pin: [-103, 23.2], landmark: '치첸이트사', scene: ['land-c', 1] },
  br: { name: '브라질', city: '리우데자네이루', point: [-43.21, -22.95], pin: [-52.6, -12.8], landmark: '리우 거대 예수상', scene: ['land-c', 2] },
  pe: { name: '페루', city: '쿠스코주', point: [-72.55, -13.16], pin: [-75, -9.6], landmark: '마추픽추', scene: ['land-c', 3] },
  eg: { name: '이집트', city: '기자', point: [31.13, 29.98], pin: [29.4, 27.1], landmark: '기자 피라미드', scene: ['land-c', 4] },
};

// Each sheet uses a 3 by 2 grid. The row order here matches its tile order.
const SHEETS = {
  'food-a': [
    ['sushi', 'jp', '초밥(스시)', 'Sushi', '작게 쥔 밥 위에 생선 조각을 얹었어요.', '그림의 니기리 스시는 식초로 간한 밥을 손으로 쥐어 만들어요.'],
    ['okonomiyaki', 'jp', '오코노미야키', 'Okonomiyaki', '둥근 부침 위에 진한 소스와 마요네즈를 뿌려요.', '양배추와 반죽을 철판에 굽고 지역과 취향에 따라 재료를 달리해요.'],
    ['har-gow', 'cn', '딤섬(하가우)', 'Har gow', '얇고 반투명한 주름 피 사이로 분홍 새우가 보여요.', '하가우는 작은 요리를 차와 함께 즐기는 광둥식 딤섬의 한 종류예요.'],
    ['jiaozi', 'cn', '자오쯔', 'Jiǎozi', '흰 만두피를 반달로 접어 가장자리를 오므려요.', '중국 여러 지역에서 먹으며, 특히 북부에서 춘절 음식으로 친숙해요.'],
    ['pho', 'vn', '쌀국수(퍼)', 'Phở bò', '맑은 육수에 하얀 쌀국수와 얇은 쇠고기, 향채가 담겨요.', '그림은 쇠고기 퍼인 퍼보예요. 닭고기를 쓰는 퍼가도 있어요.'],
    ['banh-mi', 'vn', '반미', 'Bánh mì', '짧고 바삭한 빵 속에 채소 절임, 고기, 향채를 채워요.', '바게트 형태의 빵이 베트남의 재료와 만나 익숙한 길거리 음식이 되었어요.'],
  ],
  'food-b': [
    ['pad-thai', 'th', '팟타이', 'Pad thai', '볶은 납작 쌀국수에 새우와 숙주, 땅콩, 라임이 보여요.', '타마린드의 새콤함과 설탕, 피시 소스가 함께 어우러져요.'],
    ['tom-yum', 'th', '똠얌꿍', 'Tom yum kung', '새우와 버섯이 든 국물에 레몬그라스 같은 향신 채소가 들어가요.', '새콤하고 매콤한 태국식 새우 수프예요. ‘꿍’은 새우를 뜻해요.'],
    ['curry', 'in', '인도식 치킨 커리', 'Chicken curry', '향신료를 넣은 진한 소스에 닭고기가 담겨요.', '인도에는 쓰는 향신료와 조리법이 다른 여러 커리 요리가 있어요.'],
    ['naan', 'in', '난', 'Naan', '물방울처럼 생긴 빵에 볼록한 기포와 구운 자국이 있어요.', '탄두르라는 화덕의 안쪽 벽에 반죽을 붙여 굽기도 해요.'],
    ['tandoori', 'in', '탄두리 치킨', 'Tandoori chicken', '붉은빛 양념과 검게 그을린 부분이 보이는 구운 닭고기예요.', '요구르트와 향신료로 양념한 닭을 탄두르에 구워요.'],
    ['pizza', 'it', '피자(마르게리타)', 'Pizza Margherita', '둥근 반죽 위에 토마토, 모차렐라와 바질이 보여요.', '이탈리아 나폴리 피자를 대표하는 조합 가운데 하나예요.'],
  ],
  'food-c': [
    ['pasta', 'it', '파스타(토마토 스파게티)', 'Spaghetti al pomodoro', '길고 가는 면이 붉은 토마토 소스에 감겨 있어요.', '스파게티는 여러 파스타 모양 중 하나예요. 면과 소스의 조합도 다양해요.'],
    ['gelato', 'it', '젤라토', 'Gelato', '작은 컵에 색이 다른 부드러운 얼음 디저트를 담아요.', '이탈리아에서는 우유, 견과류, 과일처럼 여러 맛의 젤라토를 즐겨요.'],
    ['baguette', 'fr', '바게트', 'Baguette', '길고 가는 빵 윗면에 여러 개의 비스듬한 칼집이 있어요.', '프랑스 빵집에서 흔히 볼 수 있는 빵으로, 겉은 바삭하고 속은 부드러워요.'],
    ['croissant', 'fr', '크루아상', 'Croissant', '둥글게 휜 빵에 버터 반죽이 겹겹으로 보여요.', '프랑스 빵집에서 아침에 즐겨 찾는 페이스트리예요.'],
    ['escargot', 'fr', '에스카르고', 'Escargots de Bourgogne', '달팽이 껍데기 입구에 초록색 허브 버터가 채워져 있어요.', '부르고뉴식에서는 달팽이를 마늘과 파슬리를 섞은 버터와 함께 구워요.'],
    ['paella', 'es', '파에야', 'Paella de marisco', '손잡이가 양쪽에 달린 얕은 팬에 노란 쌀과 해산물이 담겨요.', '발렌시아 지방과 깊은 관련이 있는 쌀 요리예요. 그림은 해산물 버전이에요.'],
  ],
  'food-d': [
    ['bravas', 'es', '타파스(파타타스 브라바스)', 'Patatas bravas', '한입 크기의 바삭한 감자 조각에 붉은 소스를 얹어요.', '타파스는 작은 접시에 내는 요리예요. 이 그림은 감자 타파스예요.'],
    ['churros', 'es', '추로스', 'Churros con chocolate', '길쭉한 튀김에 홈이 나 있고, 진한 초콜릿이 곁에 있어요.', '스페인에서는 초콜릿에 찍어 아침이나 간식으로 먹기도 해요.'],
    ['fish-and-chips', 'gb', '피시 앤 칩스', 'Fish and chips', '두툼한 감자튀김과 노릇하게 튀긴 생선이 함께 나와요.', '영국의 대표적인 포장 음식으로 식초나 소스를 곁들여요.'],
    ['afternoon-tea', 'gb', '애프터눈 티 세트', 'Afternoon tea', '차와 함께 샌드위치, 스콘, 작은 케이크가 층층이 놓여요.', '영국에서 오후에 차와 가벼운 음식을 함께 즐기는 방식이에요.'],
    ['doner', 'tr', '되네르 케밥', 'Döner kebap', '세로 꼬치에 겹겹이 꽂아 구운 고기를 얇게 잘라요.', '‘되네르’는 돌아가는 꼬치에서 구워 내는 방식과 관련된 이름이에요.'],
    ['baklava', 'tr', '바클라바', 'Baklava', '마름모 조각의 옆면에 얇은 반죽과 견과류 층이 보여요.', '튀르키예에서 즐기는 달콤한 과자로 주변 여러 지역에도 다양한 바클라바가 있어요.'],
  ],
  'food-e': [
    ['hamburger', 'us', '햄버거', 'Hamburger', '둥근 빵 사이에 고기 패티, 채소, 치즈 등이 들어가요.', '미국의 식당과 패스트푸드 문화에서 흔히 만나는 메뉴예요.'],
    ['bbq', 'us', '미국식 바비큐', 'American barbecue', '겉이 진하게 구워진 고기를 두껍게 썰어 내요.', '오래 훈연한 쇠고기 브리스킷은 미국식 바비큐의 여러 지역식 중 하나예요.'],
    ['apple-pie', 'us', '애플파이', 'Apple pie', '격자 반죽 아래로 익힌 사과 조각이 보여요.', '미국의 가정식과 명절 식탁에서 익숙한 디저트예요.'],
    ['taco', 'mx', '타코', 'Taco', '작은 토르티야를 접어 고기와 양파, 고수를 얹어요.', '멕시코에서는 옥수수 토르티야를 많이 쓰고 속 재료도 지역마다 달라요.'],
    ['burrito', 'mx', '부리토', 'Burrito', '큰 밀 토르티야가 콩과 고기 같은 속을 완전히 감싸요.', '멕시코 북부와 미국 접경 지역에서 다양한 방식으로 만날 수 있어요.'],
    ['guacamole', 'mx', '과카몰리', 'Guacamole', '초록 아보카도를 으깬 소스를 그릇에 담아요.', '라임, 양파 등을 섞어 타코에 곁들이거나 칩에 찍어 먹어요.'],
  ],
  'food-f': [
    ['churrasco', 'br', '슈하스코', 'Churrasco', '긴 꼬챙이에 끼운 고기를 불에 구워 썰어 내요.', '브라질 남부의 식문화와 관련이 깊고, 여러 종류의 고기를 구워 먹어요.'],
    ['feijoada', 'br', '페이조아다', 'Feijoada', '어두운 콩 스튜에 고기가 들어 있고, 밥과 오렌지를 곁들여요.', '브라질식 페이조아다는 검은콩과 여러 돼지고기 재료로 끓여요.'],
    ['ceviche', 'pe', '세비체', 'Ceviche', '흰 생선 조각 사이에 보라색 양파, 옥수수, 고구마가 보여요.', '페루에서는 생선을 라임즙에 버무려 만드는 방식이 대표적이에요.'],
    ['lomo-saltado', 'pe', '로모 살타도', 'Lomo saltado', '쇠고기, 양파, 토마토, 감자튀김을 볶아 밥과 내요.', '페루의 재료와 중국계 이민자들의 볶음 조리 문화가 어우러진 음식이에요.'],
    ['koshari', 'eg', '코샤리', 'Koshari', '쌀, 렌틸콩, 마카로니 위에 붉은 토마토 소스와 튀긴 양파를 얹어요.', '재료를 층층이 담고 소스를 섞어 먹는 이집트의 대표적인 한 그릇 음식이에요.'],
    ['taameya', 'eg', '타아메야(이집트식 팔라펠)', 'Ta’ameya', '납작한 튀김의 자른 단면에 초록색 콩과 향채가 보여요.', '이집트식 팔라펠에는 잠두를 많이 써요. 빵에 채소와 함께 넣어 먹기도 해요.'],
  ],
};

const ORIGINAL_FOODS = [
  ['banh-xeo', 'vn', '반쎄오', 'Bánh xèo', '새우와 숙주가 들어 있는 노란 반달 모양 전이에요.', '뜨거운 팬에 반죽을 부을 때 나는 소리가 이름에 담겼어요.'],
  ['khachapuri', 'ge', '아자리식 하차푸리', 'Adjarian khachapuri', '달걀과 치즈가 얹힌 배 모양 빵이에요.', '흑해에 닿은 아자리 지역의 모양이며, 조지아에서는 다른 모양도 만날 수 있어요.'],
  ['causa', 'pe', '카우사 리메냐', 'Causa limeña', '노란 으깬 감자 사이에 아보카도와 닭고기 등을 채웠어요.', '리마를 대표하는 전채 요리예요. 노란 고추와 레몬으로 감자에 맛을 내요.'],
  ['pastilla', 'ma', '파스티야', 'Pastilla', '얇은 파이 안에는 닭고기와 아몬드가, 위에는 설탕과 계피가 보여요.', '특별한 날에 즐기는 파이로, 고기 속과 달콤한 겉을 함께 맛볼 수 있어요.'],
];

const SOURCES = {
  okonomiyaki: ['일본정부관광국', 'https://www.japan.travel/ko/guide/okonomiyaki-guide/'],
  'har-gow': ['홍콩 관광청', 'https://www.discoverhongkong.com/eng/food-and-drink/a-beginner-s-guide-to-dim-sum-must-order-dishes.html'],
  'tom-yum': ['유네스코 무형유산', 'https://ich.unesco.org/en/RL/tom-yum-kung-01879'],
  'banh-xeo': ['베트남 관광청', 'https://vietnam.travel/things-to-do/21-must-try-vietnamese-dishes/'],
  pho: ['베트남 관광청', 'https://vietnam.travel/things-to-do/21-must-try-vietnamese-dishes/'],
  'banh-mi': ['베트남 관광청', 'https://vietnam.travel/things-to-do/21-must-try-vietnamese-dishes/'],
  'lomo-saltado': ['페루 관광청', 'https://www.peru.travel/gastronomy/en/peruvian-cuisine/cuisine-of-lima.html'],
  ceviche: ['페루 관광청', 'https://www.peru.travel/gastronomy/en/peruvian-cuisine/cuisine-of-lima.html'],
  causa: ['페루 관광청', 'https://www.peru.travel/stories/hurrah-the-peruvian-potato-learn-about-4-emblematic-peruvian-potato-based-dishes-and-where-they-come-from'],
  khachapuri: ['조지아 관광청', 'https://georgia.travel/ship-and-sun-the-inspiration-for-ajarian-khachapuri'],
  pastilla: ['모로코 관광청', 'https://www.visitmorocco.com/en/travel-info/food-drinks'],
  koshari: ['이집트 관광 자료', 'https://visitegypt.travel/food/discover.html'],
  taameya: ['이집트 관광 자료', 'https://visitegypt.travel/food/discover.html'],
};

function dishFromRow([id, country, name, local, appearance, culture], sheet, tile) {
  return { id, country, name, local, appearance, culture, sheet, tile, source: SOURCES[id] };
}

const DISHES = [
  ...Object.entries(SHEETS).flatMap(([sheet, rows]) => rows.map((row, i) => dishFromRow(row, sheet, i))),
  ...ORIGINAL_FOODS.map((row, i) => dishFromRow(row, null, i)),
];

const DISH_BY_ID = new Map(DISHES.map(dish => [dish.id, dish]));
const COUNTRY_CODES = Object.keys(PLACES).filter(code => code !== 'kr');
