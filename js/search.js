// search.js: 검색 정규화·랭킹(순수 함수). UI는 app.js가 조립한다.

/** 검색어를 비교 가능한 형태로 정규화한다. */
export function normalizeQuery(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function rankElement(element, query) {
  const symbol = element.symbol.toLowerCase();
  const name = element.name.toLowerCase();
  const nameKo = element.nameKo.toLowerCase();
  const number = String(element.atomicNumber);

  if (symbol === query) return 0;
  if (nameKo === query) return 1;
  if (name === query) return 2;
  if (number === query) return 3;

  if (symbol.startsWith(query) || name.startsWith(query) || nameKo.startsWith(query)) return 4;
  if (symbol.includes(query) || name.includes(query) || nameKo.includes(query)) return 5;

  return Infinity;
}

/**
 * 원소를 이름·한국어 이름·기호·원자번호로 검색한다.
 * @param {Array<object>} elements
 * @param {string} query
 * @param {{ limit?: number }} options
 * @returns {Array<object>} 랭킹 순서의 결과
 */
export function searchElements(elements, query, { limit = 8 } = {}) {
  const normalized = normalizeQuery(query);
  if (!normalized) return [];

  return elements
    .map((element) => ({ element, rank: rankElement(element, normalized) }))
    .filter(({ rank }) => Number.isFinite(rank))
    .sort((a, b) => a.rank - b.rank || a.element.atomicNumber - b.element.atomicNumber)
    .slice(0, limit)
    .map(({ element }) => element);
}
