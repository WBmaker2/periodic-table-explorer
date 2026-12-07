// filters.js: 원소 필터의 순수 로직.

const METAL_CATEGORIES = new Set(['alkali', 'alkaline', 'transition', 'postTransition', 'lanthanide', 'actinide']);
const METALLOID_CATEGORIES = new Set(['metalloid']);

/** 분류를 금속·준금속·비금속으로 묶는다. */
export function kindOf(category) {
  if (METAL_CATEGORIES.has(category)) return 'metal';
  if (METALLOID_CATEGORIES.has(category)) return 'metalloid';
  return 'nonmetal';
}

export function createFilters() {
  return {
    categories: new Set(),
    states: new Set(),
    kinds: new Set(),
    group: 'all'
  };
}

export function isFilterActive(filters) {
  return filters.categories.size > 0
    || filters.states.size > 0
    || filters.kinds.size > 0
    || filters.group !== 'all';
}

/** 같은 그룹 안에서는 OR, 그룹 사이에서는 AND로 판정한다. */
export function matchesFilters(element, filters) {
  if (filters.categories.size > 0 && !filters.categories.has(element.category)) return false;
  if (filters.states.size > 0 && !filters.states.has(element.stateAtRoom)) return false;
  if (filters.kinds.size > 0 && !filters.kinds.has(kindOf(element.category))) return false;
  if (filters.group !== 'all' && element.group !== Number(filters.group)) return false;
  return true;
}

/** Set을 바꾸지 않고 값의 포함 여부를 뒤집은 새 Set을 반환한다. */
export function toggleInSet(set, value) {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}
