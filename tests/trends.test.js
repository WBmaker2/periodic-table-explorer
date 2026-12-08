import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENTS, ELEMENT_BY_SYMBOL } from '../data/elements.js';
import { formatTrendValue, normalize, TRENDS, trendColor, trendRange } from '../js/trends.js';

test('세 지표가 있고 대표 원소의 값을 읽는다', () => {
  assert.deepEqual(TRENDS.map((trend) => trend.id), ['electronegativity', 'shells', 'mass']);

  const byId = Object.fromEntries(TRENDS.map((trend) => [trend.id, trend]));
  assert.equal(byId.electronegativity.get(ELEMENT_BY_SYMBOL.get('F')), 3.98);
  assert.equal(byId.shells.get(ELEMENT_BY_SYMBOL.get('Fe')), 4);
  assert.equal(byId.mass.get(ELEMENT_BY_SYMBOL.get('H')), 1.008);
});

test('값이 없는 원소는 null이다', () => {
  const electronegativity = TRENDS.find((trend) => trend.id === 'electronegativity');
  assert.equal(electronegativity.get(ELEMENT_BY_SYMBOL.get('He')), null);
  assert.equal(electronegativity.get(ELEMENT_BY_SYMBOL.get('Og')), null);
});

test('지표 범위를 계산한다', () => {
  const electronegativity = TRENDS.find((trend) => trend.id === 'electronegativity');
  const range = trendRange(ELEMENTS, electronegativity);
  assert.equal(range.min, 0.79);
  assert.equal(range.max, 3.98);
  assert.equal(range.missing, 18);

  const shells = TRENDS.find((trend) => trend.id === 'shells');
  assert.deepEqual(trendRange(ELEMENTS, shells), { min: 1, max: 7, missing: 0 });
});

test('정규화는 0~1로 자른다', () => {
  assert.equal(normalize(5, 5, 10), 0);
  assert.equal(normalize(10, 5, 10), 1);
  assert.equal(normalize(7.5, 5, 10), 0.5);
  assert.equal(normalize(3, 5, 10), 0);
  assert.equal(normalize(12, 5, 10), 1);
  assert.equal(normalize(null, 5, 10), null);
  assert.equal(normalize(5, 5, 5), 0.5);
});

test('색상 램프의 양 끝과 중간값', () => {
  assert.equal(trendColor(0), 'rgb(239, 246, 255)');
  assert.equal(trendColor(1), 'rgb(96, 165, 250)');
  assert.equal(trendColor(0.5), 'rgb(168, 206, 253)');
  assert.equal(trendColor(-1), trendColor(0));
  assert.equal(trendColor(2), trendColor(1));
  assert.equal(trendColor(null), trendColor(0));
});

test('값 표시는 단위를 붙이고, 없는 값은 null이다', () => {
  assert.equal(formatTrendValue(4, '개'), '4 개');
  assert.equal(formatTrendValue(4), '4');
  assert.equal(formatTrendValue(null, '개'), null);
});
