import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CATEGORY_ORDER, ELEMENTS, STATE_LABELS } from '../data/elements.js';
import { DEFAULT_LANGUAGE, LANGUAGES, MESSAGES } from '../data/i18n.js';
import { UPDATES } from '../data/updates.js';
import {
  categoryLabel,
  elementName,
  elementSummary,
  elementUses,
  getLanguage,
  setLanguage,
  stateLabel,
  translate
} from '../js/i18n.js';
import { QUIZ_MODES, QUIZ_RANGES } from '../js/quiz.js';
import { ERAS } from '../js/timeline.js';

const root = new URL('../', import.meta.url);

test('두 언어의 키 집합이 같고 빈 값이 없다', () => {
  assert.equal(DEFAULT_LANGUAGE, 'ko');
  assert.ok(Object.hasOwn(LANGUAGES, DEFAULT_LANGUAGE));
  assert.deepEqual(Object.keys(MESSAGES.ko).sort(), Object.keys(MESSAGES.en).sort());
  assert.deepEqual(Object.keys(LANGUAGES).sort(), ['en', 'ko']);

  for (const [lang, catalog] of Object.entries(MESSAGES)) {
    for (const [key, value] of Object.entries(catalog)) {
      assert.equal(typeof value, 'string', `${lang}:${key}`);
      assert.ok(value.trim().length > 0, `${lang}:${key}`);
    }
  }
});

test('translate는 변수를 치환하고 한국어로 폴백한다', () => {
  const messages = { ko: { hello: '안녕 {name}', only: '한국어' }, en: { hello: 'Hello {name}' } };
  assert.equal(translate(messages, 'ko', 'hello', { name: '수소' }), '안녕 수소');
  assert.equal(translate(messages, 'en', 'hello', { name: 'Hydrogen' }), 'Hello Hydrogen');
  assert.equal(translate(messages, 'en', 'only'), '한국어');
  assert.equal(translate(messages, 'en', 'missing'), 'missing');
  assert.equal(translate(messages, 'en', 'hello', {}), 'Hello {name}');
});

test('언어 전환과 데이터 선택', () => {
  setLanguage('ko');
  assert.equal(getLanguage(), 'ko');
  assert.equal(categoryLabel('transition'), '전이 금속');
  assert.equal(stateLabel('gas'), '기체');
  assert.equal(elementName(ELEMENTS[0]), '수소');

  setLanguage('en');
  assert.equal(getLanguage(), 'en');
  assert.equal(categoryLabel('transition'), 'Transition metal');
  assert.equal(stateLabel('gas'), 'Gas');
  assert.equal(elementName(ELEMENTS[0]), 'Hydrogen');
  assert.equal(elementSummary(ELEMENTS[0]), ELEMENTS[0].summaryEn);
  assert.equal(elementUses(ELEMENTS[0]), ELEMENTS[0].usesEn);

  assert.equal(setLanguage('fr'), 'ko');
  setLanguage('ko');
});

test('모든 분류·상태·성질 문구가 두 언어에 있다', () => {
  for (const lang of ['ko', 'en']) {
    setLanguage(lang);
    for (const category of CATEGORY_ORDER) {
      assert.ok(MESSAGES[lang][`category.${category}`], `${lang}:${category}`);
    }
    for (const state of Object.keys(STATE_LABELS)) {
      assert.ok(MESSAGES[lang][`state.${state}`], `${lang}:${state}`);
    }
    for (const kind of ['metal', 'metalloid', 'nonmetal']) {
      assert.ok(MESSAGES[lang][`kind.${kind}`], `${lang}:${kind}`);
    }
  }
  setLanguage('ko');
});

test('소스에서 쓰는 t() 키와 data-i18n 키가 카탈로그에 있다', () => {
  const files = [
    ...readdirSync(new URL('js/', root)).filter((file) => file.endsWith('.js')).map((file) => `js/${file}`),
    ...readdirSync(new URL('data/', root)).filter((file) => file.endsWith('.js')).map((file) => `data/${file}`)
  ];

  const keys = new Set();
  for (const file of files) {
    const source = readFileSync(new URL(file, root), 'utf8');
    for (const match of source.matchAll(/\bt\('([^']+)'/g)) keys.add(match[1]);
  }

  const html = readFileSync(new URL('index.html', root), 'utf8');
  for (const match of html.matchAll(/data-i18n(?:-placeholder|-aria)?="([^"]+)"/g)) keys.add(match[1]);

  assert.ok(keys.size > 100, `수집된 키 ${keys.size}개`);
  for (const key of keys) {
    assert.ok(MESSAGES.ko[key], `ko에 ${key} 없음`);
    assert.ok(MESSAGES.en[key], `en에 ${key} 없음`);
  }
});

test('동적으로 만드는 키가 모두 있다', () => {
  for (const lang of ['ko', 'en']) {
    for (const mode of Object.keys(QUIZ_MODES)) {
      assert.ok(MESSAGES[lang][QUIZ_MODES[mode].labelKey], mode);
      assert.ok(MESSAGES[lang][QUIZ_MODES[mode].descriptionKey], mode);
    }
    for (const range of Object.keys(QUIZ_RANGES)) assert.ok(MESSAGES[lang][`quiz.range.${range}`], range);
    for (const era of ERAS) assert.ok(MESSAGES[lang][era.labelKey], era.id);
    for (const theme of ['system', 'light', 'dark']) assert.ok(MESSAGES[lang][`theme.${theme}`], theme);
    for (const trend of ['electronegativity', 'shells', 'mass']) {
      assert.ok(MESSAGES[lang][`trend.${trend}`], trend);
      assert.ok(MESSAGES[lang][`trend.${trend}.desc`], trend);
    }
  }
});

test('업데이트 내역의 한국어와 영어 항목 수가 같다', () => {
  for (const entry of UPDATES) {
    assert.equal(entry.itemsEn.length, entry.items.length, entry.date);
    for (const item of entry.itemsEn) assert.ok(item.length > 0);
  }
});
