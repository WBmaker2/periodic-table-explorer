import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENTS, ELEMENT_BY_SYMBOL } from '../data/elements.js';
import { getDisplayPosition, getKeyboardTarget } from '../js/table.js';

const pos = (z) => getDisplayPosition(ELEMENTS[z - 1]);

test('대표 원소의 화면 좌표가 맞다', () => {
  const expected = {
    H: { row: 1, col: 1 },
    He: { row: 1, col: 18 },
    C: { row: 2, col: 14 },
    Fe: { row: 4, col: 8 },
    La: { row: 8, col: 3 },
    Lu: { row: 8, col: 17 },
    Hf: { row: 6, col: 4 },
    Ac: { row: 9, col: 3 },
    Lr: { row: 9, col: 17 },
    Og: { row: 7, col: 18 }
  };

  for (const [symbol, position] of Object.entries(expected)) {
    assert.deepEqual(pos(ELEMENT_BY_SYMBOL.get(symbol).atomicNumber), position, symbol);
  }
});

test('118개 원소의 좌표가 겹치지 않고 9×18 범위 안에 있다', () => {
  const seen = new Set();
  for (const element of ELEMENTS) {
    const { row, col } = getDisplayPosition(element);
    assert.ok(row >= 1 && row <= 9, `${element.symbol} row`);
    assert.ok(col >= 1 && col <= 18, `${element.symbol} col`);
    const key = `${row}:${col}`;
    assert.ok(!seen.has(key), `${element.symbol} 좌표 중복 ${key}`);
    seen.add(key);
  }
  assert.equal(seen.size, 118);
});

test('가로 이동은 빈 칸을 건너뛴다', () => {
  assert.deepEqual(getKeyboardTarget({ row: 1, col: 1 }, 'ArrowRight'), { row: 1, col: 18 });
  assert.deepEqual(getKeyboardTarget({ row: 1, col: 18 }, 'ArrowLeft'), { row: 1, col: 1 });
  assert.deepEqual(getKeyboardTarget({ row: 2, col: 2 }, 'ArrowRight'), { row: 2, col: 13 });
  assert.equal(getKeyboardTarget({ row: 1, col: 1 }, 'ArrowLeft'), null);
});

test('세로 이동은 본 표 안에서만 일어난다', () => {
  assert.deepEqual(getKeyboardTarget({ row: 4, col: 8 }, 'ArrowDown'), { row: 5, col: 8 });
  assert.deepEqual(getKeyboardTarget({ row: 6, col: 4 }, 'ArrowDown'), { row: 7, col: 4 });
  assert.equal(getKeyboardTarget({ row: 7, col: 4 }, 'ArrowDown'), null);
  assert.equal(getKeyboardTarget({ row: 1, col: 1 }, 'ArrowUp'), null);
});

test('f-block 플레이스홀더와 첫 원소가 서로 연결된다', () => {
  assert.deepEqual(getKeyboardTarget({ row: 6, col: 3 }, 'ArrowDown'), { row: 8, col: 3 });
  assert.deepEqual(getKeyboardTarget({ row: 8, col: 3 }, 'ArrowUp'), { row: 6, col: 3 });
  assert.deepEqual(getKeyboardTarget({ row: 7, col: 3 }, 'ArrowDown'), { row: 9, col: 3 });
  assert.deepEqual(getKeyboardTarget({ row: 9, col: 3 }, 'ArrowUp'), { row: 7, col: 3 });
});

test('f-block 두 행은 같은 열끼리 연결되고 바깥으로 새지 않는다', () => {
  assert.deepEqual(getKeyboardTarget({ row: 8, col: 17 }, 'ArrowDown'), { row: 9, col: 17 });
  assert.deepEqual(getKeyboardTarget({ row: 9, col: 17 }, 'ArrowUp'), { row: 8, col: 17 });
  assert.equal(getKeyboardTarget({ row: 8, col: 4 }, 'ArrowUp'), null);
  assert.equal(getKeyboardTarget({ row: 9, col: 4 }, 'ArrowDown'), null);
  assert.equal(getKeyboardTarget({ row: 8, col: 3 }, 'ArrowDown'), null);
  assert.equal(getKeyboardTarget({ row: 9, col: 3 }, 'ArrowDown'), null);
});

test('Home과 End는 현재 행의 첫·마지막 셀로 이동한다', () => {
  assert.deepEqual(getKeyboardTarget({ row: 8, col: 10 }, 'Home'), { row: 8, col: 3 });
  assert.deepEqual(getKeyboardTarget({ row: 8, col: 10 }, 'End'), { row: 8, col: 17 });
  assert.deepEqual(getKeyboardTarget({ row: 1, col: 5 }, 'Home'), { row: 1, col: 1 });
  assert.deepEqual(getKeyboardTarget({ row: 1, col: 5 }, 'End'), { row: 1, col: 18 });
});
