import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore, DEFAULT_STATE, sanitizeState, STORAGE_KEY } from '../js/storage.js';

function fakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
    _data: data
  };
}

test('저장값이 없으면 기본 상태로 시작한다', () => {
  const store = createStore(fakeStorage());
  assert.deepEqual(store.getState(), DEFAULT_STATE);
});

test('저장 키는 periodic-table:v1 하나다', () => {
  const storage = fakeStorage();
  const store = createStore(storage);
  store.update({ explored: [2, 1] });
  assert.deepEqual([...storage._data.keys()], [STORAGE_KEY]);
});

test('저장·불러오기 라운드트립', () => {
  const storage = fakeStorage();
  const first = createStore(storage);
  first.update({ explored: [26, 6], quiz: { highScore: 120, plays: 2 }, settings: { view: 'cards', theme: 'dark' } });

  const second = createStore(storage);
  assert.deepEqual(second.getState(), {
    favorites: [],
    explored: [6, 26],
    quiz: { highScore: 120, plays: 2 },
    settings: { animation: true, view: 'cards', category: 'all', theme: 'dark' }
  });
});

test('explored와 favorites는 1~118 범위의 중복 없는 정수만 남긴다', () => {
  const state = sanitizeState({ explored: [3, 3, 0, 119, '4', 5.5, 7], favorites: [-1, 2, 2, 118] });
  assert.deepEqual(state.explored, [3, 7]);
  assert.deepEqual(state.favorites, [2, 118]);
});

test('손상된 JSON은 기본값으로 복구한다', () => {
  const store = createStore(fakeStorage({ [STORAGE_KEY]: '{broken' }));
  assert.deepEqual(store.getState(), DEFAULT_STATE);
});

test('잘못된 타입과 값은 무시한다', () => {
  const raw = JSON.stringify({
    favorites: 'x',
    explored: { a: 1 },
    quiz: { highScore: -5, plays: 'many' },
    settings: { animation: 'yes', view: 'grid', category: 3, theme: 'neon' }
  });
  const store = createStore(fakeStorage({ [STORAGE_KEY]: raw }));
  assert.deepEqual(store.getState(), DEFAULT_STATE);
});

test('update는 quiz·settings를 얕게 병합한다', () => {
  const store = createStore(fakeStorage());
  store.update({ quiz: { highScore: 50 } });
  store.update({ settings: { animation: false } });
  assert.deepEqual(store.getState().quiz, { highScore: 50, plays: 0 });
  assert.deepEqual(store.getState().settings, { animation: false, view: 'table', category: 'all', theme: 'system' });
});

test('테마는 system·light·dark만 허용하고 나머지는 system으로 복구한다', () => {
  for (const theme of ['system', 'light', 'dark']) {
    const store = createStore(fakeStorage({ [STORAGE_KEY]: JSON.stringify({ settings: { theme } }) }));
    assert.equal(store.getState().settings.theme, theme);
  }

  const invalid = createStore(fakeStorage({ [STORAGE_KEY]: JSON.stringify({ settings: { theme: 'neon' } }) }));
  assert.equal(invalid.getState().settings.theme, 'system');
});

test('저장이 실패해도 메모리 상태로 계속 동작한다', () => {
  const storage = fakeStorage();
  storage.setItem = () => { throw new Error('QuotaExceededError'); };
  const store = createStore(storage);
  store.update({ explored: [1] });
  assert.deepEqual(store.getState().explored, [1]);
});

test('저장소가 없어도 동작한다', () => {
  const store = createStore(null);
  store.update({ quiz: { highScore: 10 } });
  assert.equal(store.getState().quiz.highScore, 10);
});

test('reset은 기본 상태로 되돌린다', () => {
  const storage = fakeStorage();
  const store = createStore(storage);
  store.update({ explored: [1, 2], quiz: { highScore: 30, plays: 1 } });
  assert.deepEqual(store.reset(), DEFAULT_STATE);
  assert.deepEqual(createStore(storage).getState(), DEFAULT_STATE);
});
