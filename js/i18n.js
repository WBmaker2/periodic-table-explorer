// i18n.js: 한국어/영어 문구 조회와 언어별 데이터 선택.

import { DEFAULT_LANGUAGE, MESSAGES } from '../data/i18n.js';

let language = DEFAULT_LANGUAGE;

export function supportedLanguages() {
  return Object.keys(MESSAGES);
}

export function setLanguage(lang) {
  language = MESSAGES[lang] ? lang : DEFAULT_LANGUAGE;
  if (typeof document !== 'undefined') document.documentElement.lang = language;
  return language;
}

export function getLanguage() {
  return language;
}

/** 순수 번역 함수. 카탈로그에 없으면 한국어, 그것도 없으면 키를 돌려준다. */
export function translate(messages, lang, key, vars = {}) {
  const template = messages[lang]?.[key] ?? messages.ko?.[key] ?? key;
  return String(template).replace(/\{(\w+)\}/g, (match, name) => (
    vars[name] === undefined ? match : String(vars[name])
  ));
}

export function t(key, vars) {
  return translate(MESSAGES, language, key, vars);
}

export function categoryLabel(category) {
  return t(`category.${category}`);
}

export function stateLabel(value) {
  return t(`state.${value}`);
}

export function stateLabelWithPrediction(element) {
  const label = stateLabel(element.stateAtRoom);
  return element.statePredicted ? t('state.predicted', { label }) : label;
}

export function elementName(element) {
  return language === 'ko' ? element.nameKo : element.name;
}

export function elementSummary(element) {
  return language === 'ko' ? element.summaryKo : element.summaryEn;
}

export function elementUses(element) {
  return language === 'ko' ? element.usesKo : element.usesEn;
}

export function discoveredLabel(value) {
  return value === '고대부터 알려짐' ? t('detail.ancient') : value;
}

/** index.html의 data-i18n 속성을 현재 언어로 채운다. */
export function applyStaticTranslations(root = document) {
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-i18n-placeholder]')) el.setAttribute('placeholder', t(el.dataset.i18nPlaceholder));
  for (const el of root.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
}
