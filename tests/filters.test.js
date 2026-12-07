import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, ELEMENTS, ELEMENT_BY_SYMBOL } from '../data/elements.js';
import { createFilters, isFilterActive, kindOf, matchesFilters, toggleInSet } from '../js/filters.js';

test('모든 분류가 금속·준금속·비금속 중 하나로 묶인다', () => {
  for (const category of Object.keys(CATEGORIES)) {
    assert.ok(['metal', 'metalloid', 'nonmetal'].includes(kindOf(category)), category);
  }
  assert.equal(kindOf('alkali'), 'metal');
  assert.equal(kindOf('lanthanide'), 'metal');
  assert.equal(kindOf('metalloid'), 'metalloid');
  assert.equal(kindOf('nonmetal'), 'nonmetal');
  assert.equal(kindOf('halogen'), 'nonmetal');
  assert.equal(kindOf('noble'), 'nonmetal');
});

test('빈 필터는 118개 모두와 일치한다', () => {
  const filters = createFilters();
  assert.equal(isFilterActive(filters), false);
  assert.equal(ELEMENTS.filter((e) => matchesFilters(e, filters)).length, 118);
});

test('성질 필터 개수가 92 / 6 / 20이다', () => {
  const counts = { metal: 0, metalloid: 0, nonmetal: 0 };
  for (const element of ELEMENTS) counts[kindOf(element.category)] += 1;
  assert.deepEqual(counts, { metal: 92, metalloid: 6, nonmetal: 20 });
});

test('분류·상태 필터는 같은 그룹 안에서 OR로 동작한다', () => {
  const filters = createFilters();
  filters.categories.add('alkali');
  filters.categories.add('noble');
  assert.equal(ELEMENTS.filter((e) => matchesFilters(e, filters)).length, 13);

  const gas = createFilters();
  gas.states.add('gas');
  assert.equal(ELEMENTS.filter((e) => matchesFilters(e, gas)).length, 11);

  const liquid = createFilters();
  liquid.states.add('liquid');
  assert.deepEqual(ELEMENTS.filter((e) => matchesFilters(e, liquid)).map((e) => e.symbol), ['Br', 'Hg', 'Cn']);
});

test('서로 다른 그룹은 AND로 결합된다', () => {
  const filters = createFilters();
  filters.categories.add('halogen');
  filters.states.add('gas');
  const result = ELEMENTS.filter((e) => matchesFilters(e, filters)).map((e) => e.symbol);
  assert.deepEqual(result, ['F', 'Cl']);
});

test('족 필터', () => {
  const filters = createFilters();
  filters.group = '1';
  const result = ELEMENTS.filter((e) => matchesFilters(e, filters)).map((e) => e.symbol);
  assert.deepEqual(result, ['H', 'Li', 'Na', 'K', 'Rb', 'Cs', 'Fr']);
});

test('toggleInSet은 원본을 바꾸지 않는다', () => {
  const original = new Set(['a']);
  const added = toggleInSet(original, 'b');
  const removed = toggleInSet(added, 'a');
  assert.deepEqual([...original], ['a']);
  assert.deepEqual([...added], ['a', 'b']);
  assert.deepEqual([...removed], ['b']);
});

test('필터 활성 여부', () => {
  const filters = createFilters();
  filters.kinds.add('metal');
  assert.equal(isFilterActive(filters), true);
  filters.kinds.clear();
  filters.group = '2';
  assert.equal(isFilterActive(filters), true);
});

test('수소는 1족이지만 금속 필터에 포함되지 않는다', () => {
  const filters = createFilters();
  filters.kinds.add('metal');
  assert.equal(matchesFilters(ELEMENT_BY_SYMBOL.get('H'), filters), false);
  assert.equal(matchesFilters(ELEMENT_BY_SYMBOL.get('Li'), filters), true);
});
