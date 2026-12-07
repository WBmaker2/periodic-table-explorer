// quiz.js: 퀴즈 문제 생성·채점 엔진(순수 함수). UI는 app.js가 조립한다.

export const QUIZ_MODES = {
  'symbol-to-name': { label: '기호 → 이름', description: '원소 기호를 보고 한국어 이름을 고르세요.' },
  'find-element': { label: '원소 찾기', description: '주기율표에서 해당 원소를 찾아보세요.' }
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

  const take = (candidates) => {
    for (const candidate of shuffle(candidates, rng)) {
      if (picked.length >= count) break;
      if (!picked.some((p) => p.atomicNumber === candidate.atomicNumber)) picked.push(candidate);
    }
  };

  // 같은 분류 2개 + 다른 분류 1개 (후보가 부족하면 채워 넣는다)
  take(pool.filter((element) => element.category === target.category).slice(0, Math.max(0, 2)));
  take(pool.filter((element) => element.category !== target.category));

  if (picked.length < count) {
    take([...pool].sort((a, b) => Math.abs(a.atomicNumber - target.atomicNumber) - Math.abs(b.atomicNumber - target.atomicNumber)));
  }
  if (picked.length < count) take(pool);

  return picked.slice(0, count);
}

function makeQuestion(target, mode, elements, rng) {
  if (mode === 'find-element') {
    return {
      mode,
      z: target.atomicNumber,
      prompt: `원자번호 ${target.atomicNumber}번 원소를 주기율표에서 찾아보세요.`
    };
  }

  const options = shuffle([target, ...pickDistractors(target, elements, rng)], rng)
    .map((element) => element.atomicNumber);

  return {
    mode,
    z: target.atomicNumber,
    prompt: '다음 원소의 이름은?',
    symbol: target.symbol,
    options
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

/** 답을 제출한다. pickedZ가 null이면 건너뛰기다. */
export function submitAnswer(session, pickedZ) {
  if (session.status !== 'answering') return session;

  const question = session.questions[session.index];
  const skipped = pickedZ == null;
  const correct = !skipped && pickedZ === question.z;
  const combo = correct ? session.combo + 1 : 0;
  const gained = correct ? 10 + Math.min(combo, 5) * 2 : 0;

  return {
    ...session,
    answers: [...session.answers, { z: question.z, pickedZ: skipped ? null : pickedZ, correct, skipped, gained }],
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
