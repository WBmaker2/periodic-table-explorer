import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENTS, ELEMENT_BY_SYMBOL } from '../data/elements.js';
import { normalizeQuery, searchElements } from '../js/search.js';

const symbols = (query, options) => searchElements(ELEMENTS, query, options).map((e) => e.symbol);

test('검색어 정규화', () => {
  assert.equal(normalizeQuery('  FE '), 'fe');
  assert.equal(normalizeQuery('Ｆｅ'), 'fe');
  assert.equal(normalizeQuery('  탄소  '), '탄소');
  assert.equal(normalizeQuery('a   b'), 'a b');
  assert.equal(normalizeQuery(null), '');
});

test('빈 검색어는 결과가 없다', () => {
  assert.deepEqual(searchElements(ELEMENTS, ''), []);
  assert.deepEqual(searchElements(ELEMENTS, '   '), []);
});

test('한국어 이름·기호·원자번호·영문명으로 찾는다', () => {
  assert.equal(symbols('탄소')[0], 'C');
  assert.equal(symbols('C')[0], 'C');
  assert.equal(symbols('6')[0], 'C');
  assert.equal(symbols('Carbon')[0], 'C');
  assert.equal(symbols('수소')[0], 'H');
  assert.equal(symbols('FE')[0], 'Fe');
});

test('정확 일치가 접두·포함 일치보다 앞선다', () => {
  const fe = symbols('FE');
  assert.equal(fe[0], 'Fe');
  assert.ok(fe.includes('Fm'), '페르뮴(Fermium)도 접두 일치로 포함');

  const c = symbols('C');
  assert.equal(c[0], 'C');
  assert.equal(new Set(c).size, c.length);
});

test('동점이면 원자번호 오름차순이다', () => {
  const results = searchElements(ELEMENTS, 'c');
  const ranks = results.map((e) => e.atomicNumber);
  assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b));
});

test('없는 검색어는 빈 배열', () => {
  assert.deepEqual(searchElements(ELEMENTS, '없는원소'), []);
  assert.deepEqual(searchElements(ELEMENTS, 'zzzz'), []);
});

test('결과 개수를 제한할 수 있다', () => {
  assert.equal(searchElements(ELEMENTS, 'c', { limit: 3 }).length, 3);
  assert.ok(searchElements(ELEMENTS, 'c', { limit: Infinity }).length > 3);
});

test('모든 결과는 실제 원소다', () => {
  for (const element of searchElements(ELEMENTS, '수')) {
    assert.equal(ELEMENT_BY_SYMBOL.get(element.symbol), element);
  }
});
