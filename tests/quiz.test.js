import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENTS, ELEMENT_BY_NUMBER } from '../data/elements.js';
import { createSession, getResult, maxScoreFor, nextQuestion, submitAnswer } from '../js/quiz.js';

function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const session = (mode = 'symbol-to-name', seed = 42) => createSession({ elements: ELEMENTS, mode, rng: mulberry32(seed) });

test('세션은 10문제로 구성되고 같은 원소가 두 번 나오지 않는다', () => {
  const s = session();
  assert.equal(s.questions.length, 10);
  assert.equal(new Set(s.questions.map((q) => q.z)).size, 10);
  assert.equal(s.status, 'answering');
  assert.equal(s.score, 0);
});

test('같은 시드는 같은 문제를 만든다', () => {
  const a = session('symbol-to-name', 7);
  const b = session('symbol-to-name', 7);
  assert.deepEqual(a.questions, b.questions);
});

test('기호→이름 문제는 중복 없는 선택지 4개와 정답을 포함한다', () => {
  for (const question of session().questions) {
    assert.equal(question.options.length, 4);
    assert.equal(new Set(question.options).size, 4);
    assert.ok(question.options.includes(question.z));
    assert.equal(question.symbol, ELEMENT_BY_NUMBER.get(question.z).symbol);
  }
});

test('오답 선택지는 같은 분류 2개, 다른 분류 1개다', () => {
  for (const question of session().questions) {
    const target = ELEMENT_BY_NUMBER.get(question.z);
    const distractors = question.options.filter((z) => z !== question.z).map((z) => ELEMENT_BY_NUMBER.get(z));
    const same = distractors.filter((e) => e.category === target.category).length;
    assert.equal(same, 2, `${target.symbol}: ${distractors.map((d) => d.symbol).join(',')}`);
  }
});

test('원소 찾기 문제는 선택지 없이 이름 또는 원자번호로 묻는다', () => {
  const s = session('find-element');
  for (const question of s.questions) {
    assert.equal(question.mode, 'find-element');
    assert.equal(question.options, undefined);

    const element = ELEMENT_BY_NUMBER.get(question.z);
    if (question.promptType === 'name') {
      assert.ok(question.prompt.includes(element.nameKo), question.prompt);
    } else {
      assert.equal(question.promptType, 'number');
      assert.match(question.prompt, new RegExp(`${question.z}번`));
    }
  }
});

test('원소 찾기는 이름 문제가 다수이고 번호 문제도 섞인다', () => {
  const types = new Set();
  for (let seed = 1; seed <= 20; seed += 1) {
    for (const question of session('find-element', seed).questions) types.add(question.promptType);
  }
  assert.deepEqual([...types].sort(), ['name', 'number']);
});

test('정답 채점: 콤보와 점수 보너스', () => {
  let s = session();
  const first = s.questions[0].z;
  s = submitAnswer(s, first);
  assert.equal(s.score, 12);
  assert.equal(s.combo, 1);
  assert.equal(s.status, 'feedback');
  assert.equal(s.answers[0].correct, true);
  assert.equal(s.answers[0].gained, 12);
});

test('10문제 모두 맞히면 180점 만점이다', () => {
  let s = session();
  for (let i = 0; i < 10; i += 1) {
    s = submitAnswer(s, s.questions[s.index].z);
    s = nextQuestion(s, 1000 + i);
  }
  assert.equal(s.score, 180);
  assert.equal(s.combo, 10);
  assert.equal(s.status, 'finished');
  assert.equal(getResult(s).maxScore, 180);
  assert.equal(maxScoreFor(10), 180);
  assert.equal(getResult(s).accuracy, 100);
});

test('오답은 점수를 주지 않고 콤보를 0으로 만든다', () => {
  let s = session();
  s = submitAnswer(s, s.questions[0].z);
  const wrong = s.questions[1].options.find((z) => z !== s.questions[1].z);
  s = submitAnswer(nextQuestion(s), wrong);
  assert.equal(s.combo, 0);
  assert.equal(s.score, 12);
  assert.equal(s.answers[1].correct, false);
});

test('건너뛰기는 오답으로 기록된다', () => {
  let s = session();
  s = submitAnswer(s, null);
  assert.equal(s.answers[0].skipped, true);
  assert.equal(s.answers[0].picked, null);
  assert.equal(s.answers[0].correct, false);
  assert.equal(s.score, 0);
  assert.equal(s.combo, 0);
});

test('이미 답한 세션에는 다시 답할 수 없다', () => {
  let s = session();
  s = submitAnswer(s, s.questions[0].z);
  const same = submitAnswer(s, s.questions[0].z);
  assert.equal(same, s);
  assert.equal(same.answers.length, 1);
});

test('다음 문제로 이동하고 마지막에는 finished가 된다', () => {
  let s = session();
  s = submitAnswer(s, s.questions[0].z);
  s = nextQuestion(s, 123);
  assert.equal(s.index, 1);
  assert.equal(s.status, 'answering');

  for (let i = 1; i < 10; i += 1) {
    s = submitAnswer(s, s.questions[s.index].z);
    s = nextQuestion(s, 200 + i);
  }
  assert.equal(s.status, 'finished');
  assert.equal(s.finishedAt, 209);
});

test('이름→기호 문제는 기호를 정답으로 가진다', () => {
  const s = session('name-to-symbol');
  for (const question of s.questions) {
    assert.equal(question.answerType, 'symbol');
    assert.equal(question.answer, ELEMENT_BY_NUMBER.get(question.z).symbol);
    assert.equal(question.options, undefined);
    assert.ok(question.nameKo);
  }
});

test('이름→기호 채점은 대소문자를 무시한다', () => {
  let s = session('name-to-symbol');
  const symbol = s.questions[0].answer;
  s = submitAnswer(s, symbol.toLowerCase());
  assert.equal(s.answers[0].correct, true);
  assert.equal(s.score, 12);
});

test('틀린 기호는 오답 처리된다', () => {
  let s = session('name-to-symbol');
  const wrong = s.questions[0].answer === 'H' ? 'He' : 'H';
  s = submitAnswer(s, wrong);
  assert.equal(s.answers[0].correct, false);
});

test('빈 문자열 입력도 건너뛰기로 기록된다', () => {
  let s = session('name-to-symbol');
  s = submitAnswer(s, '');
  assert.equal(s.answers[0].skipped, true);
  assert.equal(s.answers[0].picked, null);
});

test('껍질 수 문제는 1~7 사이의 중복 없는 선택지 4개와 정답을 포함한다', () => {
  const s = session('shell-count');
  for (const question of s.questions) {
    assert.equal(question.answerType, 'number');
    assert.equal(question.options.length, 4);
    assert.equal(new Set(question.options).size, 4);
    assert.ok(question.options.includes(question.answer));
    assert.ok(question.options.every((n) => n >= 1 && n <= 7));
    assert.equal(question.answer, ELEMENT_BY_NUMBER.get(question.z).shells.length);
  }
});

test('껍질 수 채점', () => {
  let s = session('shell-count');
  s = submitAnswer(s, s.questions[0].answer);
  assert.equal(s.answers[0].correct, true);
  assert.equal(s.score, 12);
});

test('세션은 전달한 원소 풀 안에서만 출제한다', () => {
  const pool = ELEMENTS.filter((element) => element.atomicNumber <= 20);
  const s = createSession({ elements: pool, mode: 'symbol-to-name', rng: mulberry32(3) });
  assert.equal(s.questions.length, 10);
  assert.ok(s.questions.every((question) => question.z <= 20));
});

test('최고 콤보를 기록한다', () => {
  let s = session();
  for (let i = 0; i < 3; i += 1) {
    s = submitAnswer(s, s.questions[s.index].z);
    s = nextQuestion(s);
  }
  const wrong = s.questions[s.index].options.find((z) => z !== s.questions[s.index].z);
  s = submitAnswer(s, wrong);
  assert.equal(s.combo, 0);
  assert.equal(s.bestCombo, 3);
  assert.equal(getResult(s).bestCombo, 3);
});

test('결과 요약이 정답률과 만점을 계산한다', () => {
  let s = session();
  s = submitAnswer(s, s.questions[0].z);
  s = nextQuestion(s);
  s = submitAnswer(s, null);
  s = nextQuestion(s);

  const result = getResult(s);
  assert.equal(result.total, 10);
  assert.equal(result.answered, 2);
  assert.equal(result.correctCount, 1);
  assert.equal(result.accuracy, 10);
  assert.equal(result.score, 12);
});
