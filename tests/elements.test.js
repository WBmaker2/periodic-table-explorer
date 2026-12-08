import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CATEGORIES, CATEGORY_ORDER, ELEMENTS, ELEMENT_BY_NUMBER, ELEMENT_BY_SYMBOL } from '../data/elements.js';

const CORE_ELECTRONS = { He: 2, Ne: 10, Ar: 18, Kr: 36, Xe: 54, Rn: 86 };

function configElectrons(config) {
  const coreMatch = config.match(/^\[(He|Ne|Ar|Kr|Xe|Rn)\]/);
  let total = coreMatch ? CORE_ELECTRONS[coreMatch[1]] : 0;
  const rest = config.replace(/^\[(He|Ne|Ar|Kr|Xe|Rn)\]/, '').trim();

  for (const part of rest.split(/\s+/).filter(Boolean)) {
    const match = part.match(/^(\d)([spdf])(\d+)$/);
    assert.ok(match, `잘못된 오비탈 표기: "${part}" in "${config}"`);
    total += Number(match[3]);
  }
  return total;
}

function channelToLinear(value) {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => channelToLinear(parseInt(hex.slice(i, i + 2), 16)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a, b) {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}

test('118개 원소가 원자번호 순서로 연속 존재한다', () => {
  assert.equal(ELEMENTS.length, 118);
  assert.deepEqual(ELEMENTS.map((e) => e.atomicNumber), Array.from({ length: 118 }, (_, i) => i + 1));
  assert.equal(ELEMENT_BY_NUMBER.size, 118);
  assert.equal(ELEMENT_BY_SYMBOL.size, 118);
});

test('기호·영문명·한국어명이 각각 중복 없이 유일하다', () => {
  for (const key of ['symbol', 'name', 'nameKo']) {
    const values = ELEMENTS.map((e) => e[key]);
    assert.equal(new Set(values).size, 118, `${key} 중복`);
  }
});

test('기호 형식과 조회 맵이 일치한다', () => {
  for (const element of ELEMENTS) {
    assert.match(element.symbol, /^[A-Z][a-z]?$/);
    assert.equal(ELEMENT_BY_NUMBER.get(element.atomicNumber), element);
    assert.equal(ELEMENT_BY_SYMBOL.get(element.symbol), element);
  }
});

test('분류 키가 유효하고 배정 개수가 계획과 일치한다', () => {
  const counts = {};
  for (const element of ELEMENTS) {
    assert.ok(CATEGORIES[element.category], `${element.symbol}의 분류 ${element.category}`);
    counts[element.category] = (counts[element.category] || 0) + 1;
  }

  const expected = {
    alkali: 6,
    alkaline: 6,
    transition: 38,
    postTransition: 12,
    metalloid: 6,
    nonmetal: 7,
    halogen: 6,
    noble: 7,
    lanthanide: 15,
    actinide: 15
  };

  assert.deepEqual(counts, expected);
  assert.equal(Object.keys(counts).length, CATEGORY_ORDER.length);
  assert.equal(CATEGORY_ORDER.reduce((sum, key) => sum + counts[key], 0), 118);
});

test('족·주기·블록 값이 유효하다', () => {
  for (const element of ELEMENTS) {
    assert.ok(Number.isInteger(element.group) && element.group >= 1 && element.group <= 18, `${element.symbol} group`);
    assert.ok(Number.isInteger(element.period) && element.period >= 1 && element.period <= 7, `${element.symbol} period`);
    assert.ok(['s', 'p', 'd', 'f'].includes(element.block), `${element.symbol} block`);
  }
});

test('전자 껍질 데이터가 원자번호와 일치한다', () => {
  for (const element of ELEMENTS) {
    assert.ok(Array.isArray(element.shells) && element.shells.length >= 1 && element.shells.length <= 7, `${element.symbol} shells 길이`);
    assert.equal(element.shells.reduce((a, b) => a + b, 0), element.atomicNumber, `${element.symbol} shells 합`);
    element.shells.forEach((count, index) => {
      const n = index + 1;
      assert.ok(count <= 2 * n * n, `${element.symbol} ${n}껍질 ${count} > ${2 * n * n}`);
    });
  }
});

test('전자 배치 문자열의 전자 수가 원자번호와 일치한다', () => {
  for (const element of ELEMENTS) {
    assert.equal(configElectrons(element.electronConfig), element.atomicNumber, `${element.symbol}: ${element.electronConfig}`);
  }
});

test('상온 상태가 유효하고 알려진 기체·액체가 맞다', () => {
  for (const element of ELEMENTS) {
    assert.ok(['solid', 'liquid', 'gas'].includes(element.stateAtRoom), `${element.symbol} state`);
  }

  const gases = ['H', 'He', 'N', 'O', 'F', 'Ne', 'Cl', 'Ar', 'Kr', 'Xe', 'Rn'];
  for (const symbol of gases) {
    assert.equal(ELEMENT_BY_SYMBOL.get(symbol).stateAtRoom, 'gas', `${symbol} 기체`);
  }
  for (const symbol of ['Br', 'Hg']) {
    assert.equal(ELEMENT_BY_SYMBOL.get(symbol).stateAtRoom, 'liquid', `${symbol} 액체`);
  }
  assert.ok(ELEMENTS.filter((e) => e.stateAtRoom === 'gas').length >= 11);
});

test('질량이 양수이고 대표 원소 값이 맞다', () => {
  for (const element of ELEMENTS) {
    assert.ok(element.mass > 0, `${element.symbol} mass`);
    if (element.massIsApprox) {
      assert.equal(element.mass, Math.round(element.mass), `${element.symbol} 대표 동위원소 질량은 정수`);
    }
  }

  const expected = { H: 1.008, C: 12.011, Fe: 55.845, Au: 196.967 };
  for (const [symbol, mass] of Object.entries(expected)) {
    assert.ok(Math.abs(ELEMENT_BY_SYMBOL.get(symbol).mass - mass) < 0.001, `${symbol} mass`);
  }
});

test('초중원소 기호가 IUPAC 표기와 일치한다', () => {
  const expected = ['Nh', 'Fl', 'Mc', 'Lv', 'Ts', 'Og'];
  assert.deepEqual(expected.map((s) => ELEMENT_BY_SYMBOL.get(s).atomicNumber), [113, 114, 115, 116, 117, 118]);
});

test('요약·용도 문구가 길이 제한을 지킨다', () => {
  for (const element of ELEMENTS) {
    assert.ok(element.summaryKo.length > 0 && element.summaryKo.length <= 70, `${element.symbol} summary ${element.summaryKo.length}자`);
    assert.ok(Array.isArray(element.usesKo) && element.usesKo.length >= 2 && element.usesKo.length <= 3, `${element.symbol} uses 개수`);
    for (const use of element.usesKo) {
      assert.ok(use.length > 0 && use.length <= 14, `${element.symbol} use "${use}" ${use.length}자`);
    }
    assert.ok(element.discoveredBy.length > 0, `${element.symbol} discoveredBy`);
  }
});

test('영어 요약·용도 데이터가 모든 원소에 있다', () => {
  for (const element of ELEMENTS) {
    assert.ok(element.summaryEn && element.summaryEn.length <= 90, `${element.symbol} summaryEn ${element.summaryEn?.length}자`);
    assert.ok(Array.isArray(element.usesEn) && element.usesEn.length >= 2 && element.usesEn.length <= 3, `${element.symbol} usesEn 개수`);
    for (const use of element.usesEn) {
      assert.ok(use.length > 0 && use.length <= 20, `${element.symbol} useEn "${use}" ${use.length}자`);
    }
  }
});

test('데이터 파일이 100KB 이하다', () => {
  const bytes = readFileSync(new URL('../data/elements.js', import.meta.url)).byteLength;
  assert.ok(bytes <= 102400, `data/elements.js ${bytes} bytes`);
});

test('분류 색상이 본문 텍스트와 4.5:1 이상 대비를 가진다', () => {
  for (const [key, category] of Object.entries(CATEGORIES)) {
    const ratio = contrastRatio(category.color, '#111827');
    assert.ok(ratio >= 4.5, `${key} ${category.color}: ${ratio.toFixed(2)}:1`);
  }
});
