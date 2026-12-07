// quiz.js: 퀴즈 문제 생성·채점 엔진(순수 함수). UI는 app.js가 조립한다.

export const QUIZ_MODES = {
  'symbol-to-name': { label: '기호 → 이름', description: '원소 기호를 보고 한국어 이름을 고르세요.' },
  'find-element': { label: '원소 찾기', description: '주기율표에서 해당 원소를 찾아보세요.' },
  'name-to-symbol': { label: '이름 → 기호', description: '한국어 이름을 보고 원소 기호를 입력하세요.' },
  'shell-count': { label: '껍질 수 맞히기', description: '원소의 전자 껍질이 몇 개인지 고르세요.' }
};

function shuffle(array, rng) {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function pickDistractors(target, elements, rng, count = 3) {
  const pool = elements.filter((element) => element.atomicNumber !== target.atomicNumber);
  const picked = [];

  const take = (candidates, max = count) => {
    for (const candidate of shuffle(candidates, rng)) {
      if (picked.length >= count || picked.length >= max) break;
      if (!picked.some((p) => p.atomicNumber === candidate.atomicNumber)) picked.push(candidate);
    }
  };

  // 같은 분류 2개 + 다른 분류 1개 (후보가 부족하면 채워 넣는다)
  take(pool.filter((element) => element.category === target.category), 2);
  take(pool.filter((element) => element.category !== target.category));

  if (picked.length < count) {
    take([...pool].sort((a, b) => Math.abs(a.atomicNumber - target.atomicNumber) - Math.abs(b.atomicNumber - target.atomicNumber)));
  }
  if (picked.length < count) take(pool);

  return picked.slice(0, count);
}

function buildNumberOptions(answer, rng) {
  const values = [answer];

  for (const offset of shuffle([1, -1, 2, -2, 3, -3, 4], rng)) {
    if (values.length >= 4) break;
    const value = answer + offset;
    if (value >= 1 && value <= 7 && !values.includes(value)) values.push(value);
  }
  for (let value = 1; value <= 7 && values.length < 4; value += 1) {
    if (!values.includes(value)) values.push(value);
  }

  return shuffle(values, rng);
}

function makeQuestion(target, mode, elements, rng) {
  const base = { mode, z: target.atomicNumber };

  if (mode === 'find-element') {
    return {
      ...base,
      prompt: `원자번호 ${target.atomicNumber}번 원소를 주기율표에서 찾아보세요.`,
      answerType: 'z'
    };
  }

  if (mode === 'name-to-symbol') {
    return {
      ...base,
      prompt: '다음 원소의 기호는?',
      nameKo: target.nameKo,
      answerType: 'symbol',
      answer: target.symbol
    };
  }

  if (mode === 'shell-count') {
    return {
      ...base,
      prompt: `${target.nameKo}(${target.symbol})의 전자 껍질은 모두 몇 개일까요?`,
      answerType: 'number',
      answer: target.shells.length,
      options: buildNumberOptions(target.shells.length, rng)
    };
  }

  return {
    ...base,
    prompt: '다음 원소의 이름은?',
    symbol: target.symbol,
    answerType: 'z',
    options: shuffle([target, ...pickDistractors(target, elements, rng)], rng).map((element) => element.atomicNumber)
  };
}

/** count개 문제로 이루어진 새 퀴즈 세션을 만든다. */
export function createSession({ elements, mode, count = 10, rng = Math.random }) {
  if (!QUIZ_MODES[mode]) throw new Error(`알 수 없는 퀴즈 모드: ${mode}`);

  const total = Math.max(1, Math.min(count, elements.length));
  const targets = shuffle(elements, rng).slice(0, total);

  return {
    mode,
    index: 0,
    questions: targets.map((target) => makeQuestion(target, mode, elements, rng)),
    answers: [],
    score: 0,
    combo: 0,
    correctCount: 0,
    status: 'answering',
    finishedAt: null
  };
}

/** 문제의 정답과 사용자가 고른 값을 비교한다. UI의 정답 표시에도 쓴다. */
export function isCorrectAnswer(question, picked) {
  if (question.answerType === 'symbol') {
    return String(picked).trim().toLowerCase() === question.answer.toLowerCase();
  }
  if (question.answerType === 'number') {
    return Number(picked) === question.answer;
  }
  return Number(picked) === question.z;
}

/** 답을 제출한다. picked가 null·빈 문자열이면 건너뛰기다. */
export function submitAnswer(session, picked) {
  if (session.status !== 'answering') return session;

  const question = session.questions[session.index];
  const skipped = picked == null || picked === '';
  const correct = !skipped && isCorrectAnswer(question, picked);
  const combo = correct ? session.combo + 1 : 0;
  const gained = correct ? 10 + Math.min(combo, 5) * 2 : 0;

  return {
    ...session,
    answers: [...session.answers, { z: question.z, picked: skipped ? null : picked, correct, skipped, gained }],
    score: session.score + gained,
    combo,
    correctCount: session.correctCount + (correct ? 1 : 0),
    status: 'feedback'
  };
}

/** 다음 문제로 넘어간다. 마지막 문제였으면 세션을 끝낸다. */
export function nextQuestion(session, now = Date.now()) {
  if (session.status !== 'feedback') return session;

  const index = session.index + 1;
  if (index >= session.questions.length) {
    return { ...session, status: 'finished', finishedAt: now };
  }
  return { ...session, index, status: 'answering' };
}

/** 만점(모두 정답)일 때의 점수. */
export function maxScoreFor(total) {
  let score = 0;
  for (let i = 0; i < total; i += 1) score += 10 + Math.min(i + 1, 5) * 2;
  return score;
}

/** 결과 화면용 요약. */
export function getResult(session) {
  const total = session.questions.length;
  return {
    score: session.score,
    maxScore: maxScoreFor(total),
    correctCount: session.correctCount,
    total,
    answered: session.answers.length,
    accuracy: total ? Math.round((session.correctCount / total) * 100) : 0
  };
}
