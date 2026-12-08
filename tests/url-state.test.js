import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORY_ORDER, STATE_LABELS } from '../data/elements.js';
import { buildQuizShare, buildUrlState, parseQuizShare, parseUrlState } from '../js/url-state.js';

const keys = {
  categoryKeys: CATEGORY_ORDER,
  stateKeys: Object.keys(STATE_LABELS),
  kindKeys: ['metal', 'metalloid', 'nonmetal']
};

test('빈 URL은 기본 상태가 된다', () => {
  assert.deepEqual(parseUrlState('', keys), {
    q: '',
    element: null,
    categories: [],
    states: [],
    kinds: [],
    group: 'all',
    favoriteOnly: false
  });
});

test('유효한 값을 읽는다', () => {
  const parsed = parseUrlState('?q=수소&el=H&cat=nonmetal,halogen&state=gas&kind=nonmetal&group=17&fav=1', keys);
  assert.equal(parsed.q, '수소');
  assert.equal(parsed.element, 'H');
  assert.deepEqual(parsed.categories, ['nonmetal', 'halogen']);
  assert.deepEqual(parsed.states, ['gas']);
  assert.deepEqual(parsed.kinds, ['nonmetal']);
  assert.equal(parsed.group, '17');
  assert.equal(parsed.favoriteOnly, true);
});

test('알 수 없는 값·중복·잘못된 족은 제거한다', () => {
  const parsed = parseUrlState('?cat=nonmetal,unknown,nonmetal&state=plasma&kind=wood&group=19&fav=0', keys);
  assert.deepEqual(parsed.categories, ['nonmetal']);
  assert.deepEqual(parsed.states, []);
  assert.deepEqual(parsed.kinds, []);
  assert.equal(parsed.group, 'all');
  assert.equal(parsed.favoriteOnly, false);
});

test('족은 1~18만 허용한다', () => {
  for (const group of ['1', '9', '18']) {
    assert.equal(parseUrlState(`?group=${group}`, keys).group, group);
  }
  for (const group of ['0', '19', 'abc', '']) {
    assert.equal(parseUrlState(`?group=${group}`, keys).group, 'all');
  }
});

test('검색어 앞뒤 공백을 정리한다', () => {
  assert.equal(parseUrlState('?q=%20%20FE%20%20', keys).q, 'FE');
});

test('build는 기본값을 생략하고 배열을 정렬한다', () => {
  assert.equal(buildUrlState(), '');
  assert.equal(buildUrlState({ categories: ['halogen', 'nonmetal'], group: 'all' }), 'cat=halogen%2Cnonmetal');
  assert.equal(buildUrlState({ q: '  수소 ', element: 'H', favoriteOnly: true }), 'q=%EC%88%98%EC%86%8C&el=H&fav=1');
});

test('parse와 build가 같은 상태를 유지한다', () => {
  const original = {
    q: '수소 & 산소',
    element: 'Fe',
    categories: ['transition'],
    states: ['solid'],
    kinds: ['metal'],
    group: '8',
    favoriteOnly: true
  };

  const parsed = parseUrlState(`?${buildUrlState(original)}`, keys);
  assert.equal(parsed.q, original.q);
  assert.equal(parsed.element, original.element);
  assert.deepEqual(parsed.categories, original.categories);
  assert.deepEqual(parsed.states, original.states);
  assert.deepEqual(parsed.kinds, original.kinds);
  assert.equal(parsed.group, original.group);
  assert.equal(parsed.favoriteOnly, true);
});

test('특수 문자가 있는 검색어도 왕복한다', () => {
  const query = '100% & #해시, 콤마';
  assert.equal(parseUrlState(`?${buildUrlState({ q: query })}`, keys).q, query);
});

test('퀴즈 공유 파라미터를 읽고 만든다', () => {
  const options = { modeKeys: ['symbol-to-name', 'find-element'], rangeKeys: ['all', 'basic'] };
  assert.deepEqual(parseQuizShare('?quiz=find-element&range=basic', options), { mode: 'find-element', range: 'basic' });
  assert.deepEqual(parseQuizShare('?quiz=nope&range=everything', options), { mode: null, range: null });
  assert.deepEqual(parseQuizShare('', options), { mode: null, range: null });
  assert.equal(buildQuizShare({ mode: 'symbol-to-name', range: 'transition' }), 'quiz=symbol-to-name&range=transition');
  assert.equal(buildQuizShare({}), '');
});
