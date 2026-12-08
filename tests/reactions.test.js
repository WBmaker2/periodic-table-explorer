import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENT_BY_SYMBOL } from '../data/elements.js';
import { REACTIONS } from '../data/reactions.js';
import { REACTIONS_EN } from '../data/reactions-en.js';
import { findReaction, suggestReactions } from '../js/reactions.js';

const SUBSCRIPTS = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
const normalize = (text) => text.replace(/[₀-₉]/g, (ch) => SUBSCRIPTS[ch]);

function parseSide(side) {
  const counts = {};

  for (const term of side.split('+').map((part) => part.trim()).filter(Boolean)) {
    const match = term.match(/^(\d*)([A-Za-z0-9]+)$/);
    assert.ok(match, `잘못된 항: "${term}"`);

    const coefficient = match[1] ? Number(match[1]) : 1;
    const formula = match[2];
    const tokens = [...formula.matchAll(/([A-Z][a-z]?)(\d*)/g)];

    assert.equal(tokens.map((token) => token[0]).join(''), formula, `잘못된 화학식: "${formula}"`);

    for (const [, symbol, count] of tokens) {
      counts[symbol] = (counts[symbol] || 0) + coefficient * (count ? Number(count) : 1);
    }
  }

  return counts;
}

test('모든 반응식의 원자 수가 균형을 이룬다', () => {
  for (const reaction of REACTIONS) {
    const [left, right] = normalize(reaction.equation).split('→').map((side) => side.trim());
    assert.ok(left && right, `반응식 형식: ${reaction.equation}`);
    assert.deepEqual(parseSide(left), parseSide(right), reaction.equation);
  }
});

test('반응물은 원소 단일 물질이고 elements 목록과 일치한다', () => {
  for (const reaction of REACTIONS) {
    const left = normalize(reaction.equation).split('→')[0].trim();
    const symbols = new Set();

    for (const term of left.split('+').map((part) => part.trim())) {
      const formula = term.replace(/^\d+/, '');
      assert.match(formula, /^[A-Z][a-z]?\d*$/, `${reaction.equation}: "${term}"는 원소 단일 물질이 아님`);
      symbols.add(formula.match(/^[A-Z][a-z]?/)[0]);
    }

    assert.deepEqual([...symbols].sort(), [...reaction.elements].sort(), reaction.equation);
  }
});

test('원소 기호가 실제 원소이고 쌍이 중복되지 않는다', () => {
  const pairs = new Set();

  for (const reaction of REACTIONS) {
    assert.equal(reaction.elements.length, 2, reaction.equation);
    for (const symbol of reaction.elements) {
      assert.ok(ELEMENT_BY_SYMBOL.has(symbol), symbol);
    }
    const key = [...reaction.elements].sort().join('-');
    assert.ok(!pairs.has(key), `중복된 원소 쌍: ${key}`);
    pairs.add(key);

    assert.ok(reaction.productKo.length > 0, reaction.equation);
    assert.ok(reaction.noteKo.length > 0, reaction.equation);
  }
});

test('모든 반응에 영어 생성물·설명이 있다', () => {
  for (const reaction of REACTIONS) {
    const english = REACTIONS_EN[reaction.equation];
    assert.ok(english, reaction.equation);
    assert.ok(english.product.length > 0, reaction.equation);
    assert.ok(english.note.length > 0, reaction.equation);
  }
  assert.equal(Object.keys(REACTIONS_EN).length, REACTIONS.length);
});

test('두 원소의 반응을 순서와 상관없이 찾는다', () => {
  const water = findReaction('H', 'O');
  assert.ok(water);
  assert.equal(water.equation, '2H₂ + O₂ → 2H₂O');
  assert.equal(findReaction('O', 'H'), water);
  assert.equal(findReaction('H', 'H'), null);
  assert.equal(findReaction('H', 'Xx'), null);
});

test('원소가 들어간 반응을 제안한다', () => {
  const suggestions = suggestReactions('O', 3);
  assert.equal(suggestions.length, 3);
  assert.ok(suggestions.every((reaction) => reaction.elements.includes('O')));
  assert.deepEqual(suggestReactions('Og'), []);
});
