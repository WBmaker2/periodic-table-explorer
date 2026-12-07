import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENT_BY_SYMBOL } from '../data/elements.js';
import { createBohrSvg, formatElectronConfig } from '../js/detail.js';

const countElectrons = (svg) => (svg.match(/class="bohr-electron"/g) || []).length;
const countShells = (svg) => (svg.match(/class="bohr-shell/g) || []).length;

test('전자 배치 표기가 위첨자로 변환된다', () => {
  assert.equal(formatElectronConfig('[Ar] 3d6 4s2'), '[Ar] 3d⁶ 4s²');
  assert.equal(formatElectronConfig('1s2 2s2 2p6'), '1s² 2s² 2p⁶');
  assert.equal(formatElectronConfig('[Rn] 5f14 6d10 7s2 7p6'), '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁶');
});

test('철의 Bohr 모델은 껍질 4개와 전자 26개를 가진다', () => {
  const svg = createBohrSvg(ELEMENT_BY_SYMBOL.get('Fe'));
  assert.equal(countShells(svg), 4);
  assert.equal(countElectrons(svg), 26);
  assert.match(svg, /role="img"/);
  assert.match(svg, /K껍질 2개/);
  assert.match(svg, /M껍질 14개/);
  assert.match(svg, /N껍질 2개/);
});

test('애니메이션 옵션이 회전 스타일을 제어한다', () => {
  const animated = createBohrSvg(ELEMENT_BY_SYMBOL.get('Fe'), { animate: true });
  const still = createBohrSvg(ELEMENT_BY_SYMBOL.get('Fe'), { animate: false });

  assert.match(animated, /--spin-duration/);
  assert.doesNotMatch(still, /--spin-duration/);
  assert.match(still, /bohr-shell--static/);
});

test('우라늄처럼 전자가 많은 원소도 껍질 수·전자 수가 맞고 좌표가 겹치지 않는다', () => {
  const svg = createBohrSvg(ELEMENT_BY_SYMBOL.get('U'));
  assert.equal(countShells(svg), 7);
  assert.equal(countElectrons(svg), 92);

  const coords = [...svg.matchAll(/class="bohr-electron" cx="([\d.]+)" cy="([\d.]+)"/g)]
    .map((match) => `${match[1]},${match[2]}`);
  assert.equal(new Set(coords).size, coords.length);
});
