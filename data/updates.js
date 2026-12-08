// updates.js: 앱 하단 "업데이트 내역" 모달에 표시할 변경 기록.
// docs/UPDATELOG.md와 같은 날짜·항목을 유지한다. 오래된 날짜가 위에 오도록 정렬해 보여 준다.

export const UPDATES = [
  {
    date: '2026-12-07',
    items: [
      '주기율표 탐구 구현 계획서를 작성했습니다.',
      '프로젝트 기반과 공통 디자인 토큰, 업데이트 내역 모달을 준비했습니다.',
      '118개 원소 데이터와 한국어 설명을 준비했습니다.',
      '주기율표, 원소 카드 목록, 분류 범례를 만들었습니다.',
      '원소 상세 화면에 전자 껍질 애니메이션을 넣었습니다.',
      '이름·기호·원자번호 검색을 추가했습니다.',
      '기호→이름, 원소 찾기 두 가지 퀴즈를 만들었습니다.',
      '탐구 진행도와 퀴즈 최고 점수를 저장합니다.',
      '키보드·스크린리더·모바일 화면을 점검했습니다.',
      '즐겨찾기와 즐겨찾기만 보기를 추가했습니다.',
      '분류·상태·성질·족 필터를 추가했습니다.',
      '이름→기호, 껍질 수 맞히기 퀴즈를 추가했습니다.',
      '원소 2개를 나란히 보는 비교 모드를 추가했습니다.',
      '인쇄용 빈칸 주기율표와 정답지를 만드는 교사 모드를 추가했습니다.',
      '원소 2개를 고르면 대표 반응식을 보여 주는 반응 시연을 추가했습니다.',
      '반응식 44개의 원자 수 균형을 자동 테스트로 확인합니다.',
      '118개 원소의 발견 연도를 시대별로 보는 타임라인을 추가했습니다.',
      '다크 모드와 테마 선택(시스템·라이트·다크)을 추가했습니다.',
      '인터넷 없이도 열리고 설치할 수 있는 앱(PWA)으로 만들었습니다.',
      '검색·필터·선택한 원소를 주소로 공유하고 복사하는 기능을 추가했습니다.'
    ],
    itemsEn: [
      'Wrote the implementation plan for Periodic Table Explorer.',
      'Set up the project foundation, shared design tokens, and the update-history modal.',
      'Prepared data and Korean descriptions for all 118 elements.',
      'Built the periodic table, element card list, and category legend.',
      'Added the animated electron-shell view to element details.',
      'Added search by name, symbol, and atomic number.',
      'Added two quiz modes: symbol to name, and find the element.',
      'Saves explored elements and the best quiz score.',
      'Checked keyboard, screen reader, and mobile layouts.',
      'Added favorites and a favorites-only view.',
      'Added filters for category, state, properties, and group.',
      'Added name-to-symbol and shell-count quiz modes.',
      'Added a compare mode for two elements side by side.',
      'Added teacher mode with printable blank tables and an answer key.',
      'Added a reaction demo showing a representative equation for two elements.',
      'Added automated atom-balance checks for all 44 reactions.',
      'Added a timeline of element discoveries by era.',
      'Added dark mode and theme selection (system, light, dark).',
      'Turned the app into an installable PWA that works offline.',
      'Added shareable links for search, filters, and the selected element.'
    ]
  },
  {
    date: '2026-12-08',
    items: [
      '퀴즈에 출제 범위, 원소별 기록, 오답 다시 풀기를 추가했습니다.',
      '전기 음성도·껍질 수·원자량을 색으로 보는 경향 히트맵을 추가했습니다.',
      '학습지에 문제 유형, 색 힌트, 정답지 페이지 옵션을 추가했습니다.',
      '새 버전이 준비되면 업데이트 안내가 표시됩니다.',
      '한국어/영어 언어 전환을 추가했습니다.',
      '기본 언어를 한국어로 명시하고 테스트를 추가했습니다.',
      '퀴즈 원소 찾기에서 원소 칸이 너무 크게 보이던 문제를 고쳤습니다.',
      '원소 찾기 문제를 원자번호 대신 원소 이름으로 묻도록 바꿨습니다.'
    ],
    itemsEn: [
      'Added quiz ranges, per-element records, and retry for missed elements.',
      'Added a periodic-trend heatmap for electronegativity, shells, and mass.',
      'Added worksheet question types, color hints, and answer-key page options.',
      'Shows an update notice when a new version is ready.',
      'Added Korean/English language switching.',
      'Made Korean the explicit default language and added a test.',
      'Fixed oversized element cells in the find-the-element quiz.',
      'The find-the-element quiz now mostly asks by element name instead of atomic number.'
    ]
  }
];
