import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENTS, ELEMENT_BY_SYMBOL } from '../data/elements.js';
import { DISCOVERY_YEARS } from '../data/timeline.js';
import { eraOf, getDiscoveryEntries, groupByEra } from '../js/timeline.js';

test('118개 원소 모두 발견 연도 항목을 가진다', () => {
  const entries = getDiscoveryEntries();
  assert.equal(entries.length, 118);
  assert.equal(new Set(entries.map((entry) => entry.symbol)).size, 118);
  for (const element of ELEMENTS) {
    assert.ok(Object.hasOwn(DISCOVERY_YEARS, element.symbol), element.symbol);
  }
});

test('연도가 없거나 1600~2026 범위이고 고대 원소가 앞에 온다', () => {
  const entries = getDiscoveryEntries();
  for (const entry of entries) {
    if (entry.year != null) assert.ok(entry.year >= 1600 && entry.year <= 2026, `${entry.symbol}: ${entry.year}`);
  }

  const years = entries.filter((entry) => entry.year != null).map((entry) => entry.year);
  assert.deepEqual(years, [...years].sort((a, b) => a - b));
  assert.ok(entries.findIndex((entry) => entry.year != null) >= 9, '고대 원소가 먼저');
});

test('대표 원소의 연도가 맞다', () => {
  assert.equal(DISCOVERY_YEARS.H, 1766);
  assert.equal(DISCOVERY_YEARS.Fe, null);
  assert.equal(DISCOVERY_YEARS.Au, null);
  assert.equal(DISCOVERY_YEARS.Og, 2002);
  assert.equal(DISCOVERY_YEARS.P, 1669);
});

test('고대 원소에 알려진 금속이 포함된다', () => {
  const ancient = getDiscoveryEntries().filter((entry) => entry.year == null).map((entry) => entry.symbol);
  for (const symbol of ['C', 'S', 'Fe', 'Cu', 'Ag', 'Sn', 'Au', 'Hg', 'Pb']) {
    assert.ok(ancient.includes(symbol), symbol);
  }
});

test('시대 묶기가 모든 항목을 빠짐없이, 순서대로 담는다', () => {
  const entries = getDiscoveryEntries();
  const groups = groupByEra(entries);
  assert.equal(groups.reduce((sum, group) => sum + group.entries.length, 0), 118);
  assert.deepEqual(groups.map((group) => group.id), ['ancient', '17c', '18c', '19c', '20c', '21c']);
  assert.equal(groups[0].labelKey, 'timeline.era.ancient');

  const flat = groups.flatMap((group) => group.entries.map((entry) => entry.symbol));
  assert.deepEqual(flat, entries.map((entry) => entry.symbol));
});

test('시대 판정', () => {
  assert.equal(eraOf(null), 'ancient');
  assert.equal(eraOf(1669), '17c');
  assert.equal(eraOf(1766), '18c');
  assert.equal(eraOf(1868), '19c');
  assert.equal(eraOf(1945), '20c');
  assert.equal(eraOf(2010), '21c');
});

test('전자 배치가 아니라 발견 연도 데이터만 사용한다', () => {
  assert.equal(ELEMENT_BY_SYMBOL.get('H').nameKo, '수소');
  assert.equal(DISCOVERY_YEARS.H, 1766);
});
