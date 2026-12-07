import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENT_BY_SYMBOL } from '../data/elements.js';
import { comparisonRows } from '../js/detail.js';

test('비교 행에 주요 속성이 모두 들어간다', () => {
  const rows = comparisonRows(ELEMENT_BY_SYMBOL.get('Fe'), ELEMENT_BY_SYMBOL.get('Au'));
  const labels = rows.map((row) => row.label);

  for (const label of ['원자번호', '기호', '질량', '분류', '족·주기', '상온 상태', '전자 껍질', '전자 배치', '발견', '주요 용도', '한 줄 설명']) {
    assert.ok(labels.includes(label), label);
  }
});

test('비교 값이 각 원소와 일치한다', () => {
  const byLabel = Object.fromEntries(
    comparisonRows(ELEMENT_BY_SYMBOL.get('Fe'), ELEMENT_BY_SYMBOL.get('Au')).map((row) => [row.label, row])
  );

  assert.equal(byLabel['원자번호'].a, '26');
  assert.equal(byLabel['원자번호'].b, '79');
  assert.equal(byLabel['기호'].a, 'Fe');
  assert.equal(byLabel['분류'].a, '전이 금속');
  assert.match(byLabel['질량'].a, /^55\.845/);
  assert.equal(byLabel['족·주기'].a, '8족 · 4주기 · d구역');
  assert.match(byLabel['전자 배치'].a, /3d⁶/);
  assert.match(byLabel['전자 껍질'].a, /K 2/);
});

test('f-block 원소는 계열 이름으로 표시된다', () => {
  const byLabel = Object.fromEntries(
    comparisonRows(ELEMENT_BY_SYMBOL.get('La'), ELEMENT_BY_SYMBOL.get('Ac')).map((row) => [row.label, row])
  );
  assert.equal(byLabel['족·주기'].a, '란타넘족 · 6주기');
  assert.equal(byLabel['족·주기'].b, '악티넘족 · 7주기');
});

test('모든 값이 문자열이고 비어 있지 않다', () => {
  for (const row of comparisonRows(ELEMENT_BY_SYMBOL.get('H'), ELEMENT_BY_SYMBOL.get('Og'))) {
    assert.equal(typeof row.a, 'string');
    assert.equal(typeof row.b, 'string');
    assert.ok(row.a.length > 0 && row.b.length > 0, row.label);
  }
});
