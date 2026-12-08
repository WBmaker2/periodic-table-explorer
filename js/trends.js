// trends.js: 주기적 경향 히트맵의 지표·정규화·색상(순수 함수).
// 화면 문구는 data/i18n.js의 trend.* 키를 쓴다.

export const MISSING_COLOR = '#9ca3af';

export const TRENDS = [
  {
    id: 'electronegativity',
    get: (element) => element.electronegativity ?? null
  },
  {
    id: 'shells',
    unitKey: 'trend.unit.shells',
    get: (element) => element.shells.length
  },
  {
    id: 'mass',
    get: (element) => element.mass
  }
];

/** 지표의 최솟값·최댓값과 값이 없는 원소 수. */
export function trendRange(elements, trend) {
  const values = elements.map((element) => trend.get(element)).filter((value) => Number.isFinite(value));
  return {
    min: Math.min(...values),
    max: Math.max(...values),
    missing: elements.length - values.length
  };
}

/** 값을 0~1로 정규화한다. 값이 없으면 null. */
export function normalize(value, min, max) {
  if (!Number.isFinite(value)) return null;
  if (max === min) return 0.5;
  return Math.min(1, Math.max(0, (value - min) / (max - min)));
}

/** 0(연한 파랑)~1(진한 파랑) 색상. 흰/검정 글자 모두와 대비를 고려해 너무 어둡게 가지 않는다. */
export function trendColor(ratio) {
  const from = [239, 246, 255];
  const to = [96, 165, 250];
  const clamped = Math.min(1, Math.max(0, Number.isFinite(ratio) ? ratio : 0));
  const mixed = from.map((channel, index) => Math.round(channel + (to[index] - channel) * clamped));
  return `rgb(${mixed.join(', ')})`;
}

/** 값이 없으면 null을 돌려주고, 표시 문구는 호출하는 쪽에서 정한다. */
export function formatTrendValue(value, unit = '') {
  if (!Number.isFinite(value)) return null;
  return unit ? `${value} ${unit}` : String(value);
}
