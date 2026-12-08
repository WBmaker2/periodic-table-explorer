// storage.js: localStorage 기반 저장소와 메모리 폴백.

import { DEFAULT_LANGUAGE, LANGUAGES } from '../data/i18n.js';

export const STORAGE_KEY = 'periodic-table:v1';

export const DEFAULT_STATE = {
  favorites: [],
  explored: [],
  quiz: { highScore: 0, plays: 0 },
  stats: {},
  settings: { animation: true, view: 'table', category: 'all', theme: 'system', language: DEFAULT_LANGUAGE }
};

const VIEWS = new Set(['table', 'cards']);
const THEMES = new Set(['system', 'light', 'dark']);

function defaultState() {
  return {
    favorites: [],
    explored: [],
    quiz: { ...DEFAULT_STATE.quiz },
    stats: {},
    settings: { ...DEFAULT_STATE.settings }
  };
}

function uniqueNumbers(value) {
  if (!Array.isArray(value)) return [];
  const numbers = value
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 118);
  return [...new Set(numbers)].sort((a, b) => a - b);
}

function nonNegativeInteger(value) {
  return Number.isInteger(value) && value >= 0 ? value : 0;
}

function sanitizeStats(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};

  const stats = {};
  for (const [key, value] of Object.entries(raw)) {
    const z = Number(key);
    if (!Number.isInteger(z) || z < 1 || z > 118) continue;
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;

    const correct = nonNegativeInteger(value.correct);
    const wrong = nonNegativeInteger(value.wrong);
    if (correct > 0 || wrong > 0) stats[z] = { correct, wrong };
  }
  return stats;
}

/** 저장된 원시 값을 안전한 상태 객체로 복구한다. */
export function sanitizeState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;

  const quiz = raw.quiz && typeof raw.quiz === 'object' ? raw.quiz : {};
  const settings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};

  return {
    favorites: uniqueNumbers(raw.favorites),
    explored: uniqueNumbers(raw.explored),
    quiz: {
      highScore: nonNegativeInteger(quiz.highScore),
      plays: nonNegativeInteger(quiz.plays)
    },
    stats: sanitizeStats(raw.stats),
    settings: {
      animation: typeof settings.animation === 'boolean' ? settings.animation : base.settings.animation,
      view: VIEWS.has(settings.view) ? settings.view : base.settings.view,
      category: typeof settings.category === 'string' && settings.category ? settings.category : base.settings.category,
      theme: THEMES.has(settings.theme) ? settings.theme : base.settings.theme,
      language: Object.hasOwn(LANGUAGES, settings.language) ? settings.language : base.settings.language
    }
  };
}

function safeLocalStorage() {
  try {
    const storage = globalThis.localStorage;
    if (!storage) return null;
    const probe = '__periodic_probe__';
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

function readStorage(storage) {
  if (!storage) return defaultState();
  try {
    const text = storage.getItem(STORAGE_KEY);
    if (!text) return defaultState();
    return sanitizeState(JSON.parse(text));
  } catch {
    return defaultState();
  }
}

/**
 * 저장소를 만든다. localStorage가 없거나 막혀 있으면 메모리에서만 동작한다.
 * @param {Storage | null} storage
 */
export function createStore(storage = safeLocalStorage()) {
  let state = readStorage(storage);

  function persist() {
    if (!storage) return;
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // 저장 실패(용량 초과·프라이빗 모드)는 무시하고 메모리 상태로 계속한다.
    }
  }

  return {
    getState() {
      return {
        favorites: [...state.favorites],
        explored: [...state.explored],
        quiz: { ...state.quiz },
        stats: Object.fromEntries(Object.entries(state.stats).map(([z, value]) => [z, { ...value }])),
        settings: { ...state.settings }
      };
    },
    setState(next) {
      state = sanitizeState(next);
      persist();
      return this.getState();
    },
    update(patch) {
      const merged = {
        ...state,
        ...patch,
        quiz: { ...state.quiz, ...(patch.quiz ?? {}) },
        settings: { ...state.settings, ...(patch.settings ?? {}) }
      };
      state = sanitizeState(merged);
      persist();
      return this.getState();
    },
    reset() {
      state = defaultState();
      persist();
      return this.getState();
    }
  };
}
