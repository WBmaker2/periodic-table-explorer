// url-state.js: 검색·필터·선택 원소를 URL 쿼리로 주고받는 순수 함수.

const GROUP_PATTERN = /^(?:[1-9]|1[0-8])$/;

function uniqueAllowed(values, allowed) {
  return [...new Set(values)].filter((value) => allowed.includes(value));
}

/**
 * URLSearchParams 문자열을 검증된 상태로 바꾼다.
 * 알 수 없는 값은 조용히 버린다.
 */
export function parseUrlState(search, { categoryKeys = [], stateKeys = [], kindKeys = [] } = {}) {
  const params = new URLSearchParams(search ?? '');

  const list = (name, allowed) => uniqueAllowed(
    (params.get(name) ?? '').split(',').map((value) => value.trim()).filter(Boolean),
    allowed
  );

  const group = params.get('group');

  return {
    q: (params.get('q') ?? '').trim(),
    element: (params.get('el') ?? '').trim() || null,
    categories: list('cat', categoryKeys),
    states: list('state', stateKeys),
    kinds: list('kind', kindKeys),
    group: group && GROUP_PATTERN.test(group) ? group : 'all',
    favoriteOnly: params.get('fav') === '1'
  };
}

/** 퀴즈 설정 공유 파라미터를 읽는다. 알 수 없는 값은 null. */
export function parseQuizShare(search, { modeKeys = [], rangeKeys = [] } = {}) {
  const params = new URLSearchParams(search ?? '');
  const mode = params.get('quiz');
  const range = params.get('range');

  return {
    mode: modeKeys.includes(mode) ? mode : null,
    range: rangeKeys.includes(range) ? range : null
  };
}

/** 퀴즈 모드·범위 공유 링크의 쿼리 문자열. */
export function buildQuizShare({ mode = null, range = null } = {}) {
  const params = new URLSearchParams();
  if (mode) params.set('quiz', mode);
  if (range) params.set('range', range);
  return params.toString();
}

/** 상태를 정규화된 쿼리 문자열로 만든다. 기본값은 생략한다. */
export function buildUrlState({
  q = '',
  element = null,
  categories = [],
  states = [],
  kinds = [],
  group = 'all',
  favoriteOnly = false
} = {}) {
  const params = new URLSearchParams();

  if (q.trim()) params.set('q', q.trim());
  if (element) params.set('el', element);
  if (categories.length) params.set('cat', [...categories].sort().join(','));
  if (states.length) params.set('state', [...states].sort().join(','));
  if (kinds.length) params.set('kind', [...kinds].sort().join(','));
  if (group !== 'all' && GROUP_PATTERN.test(String(group))) params.set('group', String(group));
  if (favoriteOnly) params.set('fav', '1');

  return params.toString();
}
