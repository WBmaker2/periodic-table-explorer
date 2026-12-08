# 주기율표 탐구 (Periodic Table Explorer)

118개 원소를 둘러보고, 전자 껍질 애니메이션과 퀴즈로 익히는 인터랙티브 주기율표입니다.
서버·API·외부 라이브러리 없이 브라우저에서만 동작하는 정적 웹 앱입니다.

## 기능

- **주기율표**: 18열 표, 란타넘족·악티넘족 별도 행, 분류별 색상과 텍스트 범례
- **원소 카드 목록**: 작은 화면에서 검색과 함께 쓰는 카드 보기
- **원소 상세**: 한국어/영문 이름, 질량, 분류, 족·주기, 상온 상태, 전자 배치, 껍질별 전자 수(Bohr 모델), 발견 정보, 주요 용도
- **즐겨찾기**: 상세에서 ☆ 토글, 표·목록에 별 표시, 즐겨찾기만 보기
- **필터**: 분류·상온 상태·성질(금속/준금속/비금속)·족 필터, 결과 개수와 초기화
- **검색**: 한국어 이름, 영문 이름, 기호, 원자번호
- **퀴즈**: `기호 → 이름`, `원소 찾기`, `이름 → 기호`, `껍질 수 맞히기` 4종, 10문제 세트, 점수·콤보
- **퀴즈 학습 루프**: 출제 범위(전체/기본/전이 금속/즐겨찾기), 원소별 정답·오답 기록, 오답 원소만 다시 풀기, 최고 콤보, 설정 링크 공유
- **주기적 경향**: 전기 음성도·전자 껍질 수·원자량을 색 히트맵으로 표시
- **비교 모드**: 원소 2개를 골라 속성을 나란히 비교
- **반응 시연**: 원소 2개를 고르면 큐레이션한 대표 화학 반응식(균형 검증됨)을 보여 줌
- **발견 연표**: 118개 원소를 대표 발견 연도 순으로 시대별로 묶어 보여 주고, 항목을 누르면 상세로 이동
- **교사 모드**: 문제 유형(기호/이름/원자번호), 분류 색 힌트, 정답지 페이지 옵션을 갖춘 인쇄용 빈칸 주기율표
- **공유 링크**: 검색어·필터·선택한 원소가 주소에 담겨 같은 화면을 링크로 공유
- **언어**: 한국어/영어 전환 (UI, 원소 설명, 반응, 업데이트 내역)
- **테마**: 시스템 설정을 따르거나 라이트·다크 모드를 선택
- **업데이트 알림**: 새 버전이 준비되면 배너로 안내
- **오프라인 지원(PWA)**: 첫 방문 후 인터넷 없이도 열 수 있고, 지원 브라우저에서 앱으로 설치 가능
- **저장**: 탐구한 원소, 즐겨찾기, 퀴즈 최고 점수, 플레이 횟수, 테마를 브라우저에 저장

## 실행

Python 3가 필요합니다(정적 파일 서버).

```bash
npm run serve
# 브라우저에서 http://localhost:8000 열기
```

`index.html`을 `file://`로 직접 열면 ES Modules가 동작하지 않으므로 반드시 로컬 서버를 사용합니다.

## 테스트

Node.js 20 이상이 필요합니다. 의존성 설치(`npm install`)는 필요 없습니다.

```bash
npm test
```

| 테스트 파일 | 대상 |
| --- | --- |
| `tests/elements.test.js` | 원소 데이터 불변식·크기·색 대비 |
| `tests/layout.test.js` | 주기율표 좌표와 키보드 이동 |
| `tests/bohr.test.js` | Bohr SVG·전자 배치 표기 |
| `tests/search.test.js` | 검색 정규화·랭킹 |
| `tests/quiz.test.js` | 퀴즈 4종 생성·채점 |
| `tests/filters.test.js` | 필터 조합·성질 분류 |
| `tests/compare.test.js` | 원소 비교 속성 행 |
| `tests/reactions.test.js` | 반응식 원자 수 균형·원소 쌍 조회 |
| `tests/timeline.test.js` | 발견 연도 완전성·정렬·시대 묶기 |
| `tests/storage.test.js` | localStorage 저장·복구·폴백 |
| `tests/url-state.test.js` | URL 상태 파싱·생성·왕복 |
| `tests/pwa.test.js` | 매니페스트·아이콘·서비스 워커 캐시 목록 |
| `tests/i18n.test.js` | 언어 카탈로그 키 일치·소스 키 누락·동적 키 |
| `tests/smoke.test.js` | HTML 골격·모듈 로드 |

## 파일 구조

```text
index.html            화면 골격
styles.css            디자인 토큰과 모든 스타일
manifest.webmanifest  앱 설치 정보
service-worker.js     오프라인 캐시
icons/                앱 아이콘(SVG 원본 + PNG)
data/elements.js      118개 원소 데이터(한/영), 분류 상수
data/i18n.js          한국어/영어 UI 문구
data/reactions.js     큐레이션한 대표 반응식
data/reactions-en.js  반응 영어 설명
data/timeline.js      원소 발견 연도
data/updates.js       업데이트 내역 모달 데이터(한/영)
js/app.js             부트스트랩·상태·화면 전환
js/table.js           주기율표 좌표·표/카드/범례 렌더링
js/detail.js          상세 패널·Bohr SVG
js/search.js          검색 정규화·랭킹
js/filters.js         필터 조합·성질 분류
js/i18n.js            언어 전환·번역 조회
js/reactions.js       반응 조회
js/trends.js          경향 지표·색상 스케일
js/timeline.js        발견 연표 정렬·시대 묶기
js/url-state.js       검색·필터·선택 원소 URL 상태
js/quiz.js            퀴즈 엔진
js/storage.js         localStorage 저장소
tests/                node:test 단위 테스트
docs/                 구현 계획, 데이터 출처, QA 리포트, 업데이트 내역
```

## 데이터와 접근성

- 원소 데이터의 출처·가공 원칙은 [`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md)에 정리했습니다.
- 키보드만으로 표 탐색, 상세 보기, 검색, 퀴즈 응답이 가능합니다.
- `prefers-reduced-motion` 설정에서는 전자 껍질 회전과 버튼 펄스가 멈춥니다.
- 분류는 색뿐 아니라 텍스트 라벨로도 표시합니다.
- 자세한 점검 결과는 [`docs/QA_REPORT.md`](docs/QA_REPORT.md)를 참고하세요.

## 브라우저 지원

최신 Chrome, Edge, Firefox, Safari와 iOS Safari, Android Chrome을 대상으로 합니다.
