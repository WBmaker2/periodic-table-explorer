// reactions.js: 원소 두 개로 보여 줄 수 있는 대표 반응(큐레이션 데이터).
// 왼쪽 항은 반드시 원소 단일 물질이어야 한다(원소 선택기와 연결되므로).
// 모든 식은 tests/reactions.test.js에서 원자 수 균형을 검증한다.
// 표시에는 유니코드 아래첨자를 쓴다: H₂, O₂, Fe₂O₃ …

export const REACTIONS = [
  {
    elements: ['H', 'O'],
    equation: '2H₂ + O₂ → 2H₂O',
    productKo: '물',
    noteKo: '수소가 산소 속에서 타면 물이 만들어집니다.'
  },
  {
    elements: ['H', 'Cl'],
    equation: 'H₂ + Cl₂ → 2HCl',
    productKo: '염화 수소',
    noteKo: '빛을 쬐면 빠르게 반응해 자극적인 기체가 생깁니다.'
  },
  {
    elements: ['H', 'F'],
    equation: 'H₂ + F₂ → 2HF',
    productKo: '플루오린화 수소',
    noteKo: '매우 격렬하게 반응하며 유리도 녹이는 기체가 됩니다.'
  },
  {
    elements: ['H', 'N'],
    equation: 'N₂ + 3H₂ → 2NH₃',
    productKo: '암모니아',
    noteKo: '고온·고압과 촉매가 있어야 잘 진행됩니다.'
  },
  {
    elements: ['H', 'C'],
    equation: 'C + 2H₂ → CH₄',
    productKo: '메테인',
    noteKo: '천연가스의 주성분인 메테인이 만들어집니다.'
  },
  {
    elements: ['H', 'S'],
    equation: 'H₂ + S → H₂S',
    productKo: '황화 수소',
    noteKo: '썩은 달걀 냄새가 나는 기체입니다.'
  },
  {
    elements: ['H', 'I'],
    equation: 'H₂ + I₂ → 2HI',
    productKo: '아이오딘화 수소',
    noteKo: '가열하면 보라색 아이오딘 증기와 반응합니다.'
  },
  {
    elements: ['H', 'Br'],
    equation: 'H₂ + Br₂ → 2HBr',
    productKo: '브로민화 수소',
    noteKo: '붉은 갈색 브로민과 반응해 무색 기체가 됩니다.'
  },
  {
    elements: ['C', 'O'],
    equation: 'C + O₂ → CO₂',
    productKo: '이산화 탄소',
    noteKo: '숯이 산소 속에서 타면 이산화 탄소가 나옵니다.'
  },
  {
    elements: ['S', 'O'],
    equation: 'S + O₂ → SO₂',
    productKo: '이산화 황',
    noteKo: '황이 파란 불꽃으로 탈 때 생기는 자극성 기체입니다.'
  },
  {
    elements: ['Mg', 'O'],
    equation: '2Mg + O₂ → 2MgO',
    productKo: '산화 마그네슘',
    noteKo: '마그네슘은 눈부신 흰 빛을 내며 탑니다.'
  },
  {
    elements: ['Ca', 'O'],
    equation: '2Ca + O₂ → 2CaO',
    productKo: '산화 칼슘',
    noteKo: '생석회라고 부르는 흰 가루가 됩니다.'
  },
  {
    elements: ['Al', 'O'],
    equation: '4Al + 3O₂ → 2Al₂O₃',
    productKo: '산화 알루미늄',
    noteKo: '알루미늄 표면을 단단히 덮어 부식을 막는 막입니다.'
  },
  {
    elements: ['Fe', 'O'],
    equation: '4Fe + 3O₂ → 2Fe₂O₃',
    productKo: '산화 철(III)',
    noteKo: '철이 녹스는 현상을 단순하게 나타낸 반응입니다.'
  },
  {
    elements: ['Cu', 'O'],
    equation: '2Cu + O₂ → 2CuO',
    productKo: '산화 구리(II)',
    noteKo: '구리를 가열하면 표면이 검게 변합니다.'
  },
  {
    elements: ['Na', 'O'],
    equation: '4Na + O₂ → 2Na₂O',
    productKo: '산화 나트륨',
    noteKo: '나트륨은 공기 중에서도 빠르게 산화합니다.'
  },
  {
    elements: ['Li', 'O'],
    equation: '4Li + O₂ → 2Li₂O',
    productKo: '산화 리튬',
    noteKo: '리튬은 공기 중에서 은백색 광택을 잃습니다.'
  },
  {
    elements: ['Zn', 'O'],
    equation: '2Zn + O₂ → 2ZnO',
    productKo: '산화 아연',
    noteKo: '아연 도금 표면에 생기는 흰 산화물입니다.'
  },
  {
    elements: ['Pb', 'O'],
    equation: '2Pb + O₂ → 2PbO',
    productKo: '산화 납(II)',
    noteKo: '납을 가열하면 노란빛 산화물이 생깁니다.'
  },
  {
    elements: ['Sn', 'O'],
    equation: 'Sn + O₂ → SnO₂',
    productKo: '이산화 주석',
    noteKo: '주석을 높은 온도에서 가열할 때 생깁니다.'
  },
  {
    elements: ['P', 'O'],
    equation: 'P₄ + 5O₂ → P₄O₁₀',
    productKo: '오산화 인',
    noteKo: '흰 인은 공기 중에서 저절로 탑니다.'
  },
  {
    elements: ['Si', 'O'],
    equation: 'Si + O₂ → SiO₂',
    productKo: '이산화 규소',
    noteKo: '모래와 유리의 주성분과 같은 물질입니다.'
  },
  {
    elements: ['B', 'O'],
    equation: '4B + 3O₂ → 2B₂O₃',
    productKo: '산화 붕소',
    noteKo: '붕소가 탈 때 생기는 유리질 고체입니다.'
  },
  {
    elements: ['Ti', 'O'],
    equation: 'Ti + O₂ → TiO₂',
    productKo: '이산화 타이타늄',
    noteKo: '자외선을 막는 흰색 안료로 쓰입니다.'
  },
  {
    elements: ['W', 'O'],
    equation: '2W + 3O₂ → 2WO₃',
    productKo: '산화 텅스텐(VI)',
    noteKo: '텅스텐을 높은 온도에서 태우면 생깁니다.'
  },
  {
    elements: ['Ni', 'O'],
    equation: '2Ni + O₂ → 2NiO',
    productKo: '산화 니켈(II)',
    noteKo: '니켈 표면에 생기는 녹색빛 산화물입니다.'
  },
  {
    elements: ['Na', 'Cl'],
    equation: '2Na + Cl₂ → 2NaCl',
    productKo: '염화 나트륨',
    noteKo: '우리가 먹는 소금의 화학식입니다.'
  },
  {
    elements: ['Fe', 'Cl'],
    equation: '2Fe + 3Cl₂ → 2FeCl₃',
    productKo: '염화 철(III)',
    noteKo: '철이 염소 기체 속에서 타며 생기는 염입니다.'
  },
  {
    elements: ['Mg', 'Cl'],
    equation: 'Mg + Cl₂ → MgCl₂',
    productKo: '염화 마그네슘',
    noteKo: '마그네슘이 염소 속에서 탈 때 생깁니다.'
  },
  {
    elements: ['Cu', 'Cl'],
    equation: 'Cu + Cl₂ → CuCl₂',
    productKo: '염화 구리(II)',
    noteKo: '구리가 염소와 반응해 갈색 염을 만듭니다.'
  },
  {
    elements: ['K', 'Cl'],
    equation: '2K + Cl₂ → 2KCl',
    productKo: '염화 칼륨',
    noteKo: '칼륨은 염소와 매우 격렬하게 반응합니다.'
  },
  {
    elements: ['Ca', 'Cl'],
    equation: 'Ca + Cl₂ → CaCl₂',
    productKo: '염화 칼슘',
    noteKo: '제설제와 습기 제거제로 쓰이는 염입니다.'
  },
  {
    elements: ['Ba', 'Cl'],
    equation: 'Ba + Cl₂ → BaCl₂',
    productKo: '염화 바륨',
    noteKo: '불꽃 반응 시약으로 쓰이는 흰 염입니다.'
  },
  {
    elements: ['Li', 'Cl'],
    equation: '2Li + Cl₂ → 2LiCl',
    productKo: '염화 리튬',
    noteKo: '배터리 전해질에도 쓰이는 염입니다.'
  },
  {
    elements: ['Al', 'Cl'],
    equation: '2Al + 3Cl₂ → 2AlCl₃',
    productKo: '염화 알루미늄',
    noteKo: '화학 반응을 돕는 촉매로도 쓰입니다.'
  },
  {
    elements: ['Fe', 'S'],
    equation: 'Fe + S → FeS',
    productKo: '황화 철(II)',
    noteKo: '가열한 철가루와 황이 반응해 검은 고체가 됩니다.'
  },
  {
    elements: ['Ag', 'S'],
    equation: '2Ag + S → Ag₂S',
    productKo: '황화 은',
    noteKo: '은 제품이 공기 중에서 검게 변하는 이유입니다.'
  },
  {
    elements: ['Hg', 'S'],
    equation: 'Hg + S → HgS',
    productKo: '황화 수은(II)',
    noteKo: '수은 액체를 다루기 쉬운 고체로 바꿉니다.'
  },
  {
    elements: ['K', 'Br'],
    equation: '2K + Br₂ → 2KBr',
    productKo: '브로민화 칼륨',
    noteKo: '브로민 증기가 진한 갈색을 띠며 반응합니다.'
  },
  {
    elements: ['K', 'I'],
    equation: '2K + I₂ → 2KI',
    productKo: '아이오딘화 칼륨',
    noteKo: '사진과 의약품에 쓰이는 염입니다.'
  },
  {
    elements: ['N', 'O'],
    equation: 'N₂ + O₂ → 2NO',
    productKo: '일산화 질소',
    noteKo: '번개나 고온의 엔진 속에서 생깁니다.'
  },
  {
    elements: ['Ba', 'O'],
    equation: '2Ba + O₂ → 2BaO',
    productKo: '산화 바륨',
    noteKo: '바륨은 공기 중에서 쉽게 산화합니다.'
  },
  {
    elements: ['Sr', 'O'],
    equation: '2Sr + O₂ → 2SrO',
    productKo: '산화 스트론튬',
    noteKo: '불꽃을 붉게 만드는 원소의 산화물입니다.'
  },
  {
    elements: ['Be', 'O'],
    equation: '2Be + O₂ → 2BeO',
    productKo: '산화 베릴륨',
    noteKo: '베릴륨을 태우면 생기는 흰 산화물입니다.'
  }
];
