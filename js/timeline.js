// timeline.js: 발견 연표 정렬·시대 묶기(순수 함수).

import { ELEMENTS } from '../data/elements.js';
import { DISCOVERY_YEARS } from '../data/timeline.js';

export const ERAS = [
  { id: 'ancient', labelKey: 'timeline.era.ancient', test: (year) => year == null },
  { id: '17c', labelKey: 'timeline.era.17c', test: (year) => year != null && year < 1700 },
  { id: '18c', labelKey: 'timeline.era.18c', test: (year) => year != null && year >= 1700 && year < 1800 },
  { id: '19c', labelKey: 'timeline.era.19c', test: (year) => year != null && year >= 1800 && year < 1900 },
  { id: '20c', labelKey: 'timeline.era.20c', test: (year) => year != null && year >= 1900 && year < 2000 },
  { id: '21c', labelKey: 'timeline.era.21c', test: (year) => year != null && year >= 2000 }
];

export function eraOf(year) {
  return ERAS.find((era) => era.test(year))?.id ?? '21c';
}

/** 원소 데이터와 발견 연도를 합쳐 고대 → 최근 순으로 정렬한다. */
export function getDiscoveryEntries() {
  return ELEMENTS
    .map((element) => ({
      z: element.atomicNumber,
      symbol: element.symbol,
      nameKo: element.nameKo,
      name: element.name,
      year: DISCOVERY_YEARS[element.symbol] ?? null
    }))
    .sort((a, b) => {
      if (a.year == null && b.year == null) return a.z - b.z;
      if (a.year == null) return -1;
      if (b.year == null) return 1;
      return a.year - b.year || a.z - b.z;
    });
}

/** 정렬된 항목을 시대별로 묶는다. 빈 시대는 넣지 않는다. */
export function groupByEra(entries) {
  return ERAS
    .map((era) => ({ id: era.id, labelKey: era.labelKey, entries: entries.filter((entry) => eraOf(entry.year) === era.id) }))
    .filter((group) => group.entries.length > 0);
}
