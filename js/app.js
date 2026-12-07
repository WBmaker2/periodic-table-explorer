// app.js: 부트스트랩, 전역 상태, 화면 전환.
// 모든 모듈을 조립하는 진입점이다. DOM 접근은 boot() 안에서만 한다.

import { CATEGORIES, ELEMENTS, ELEMENT_BY_NUMBER } from '../data/elements.js';
import { UPDATES } from '../data/updates.js';
import { renderDetail } from './detail.js';
import { createSession, getResult, maxScoreFor, nextQuestion, QUIZ_MODES, submitAnswer } from './quiz.js';
import { normalizeQuery, searchElements } from './search.js';
import { createStore } from './storage.js';
import { applyCategoryColors, mountCards, mountTable, renderLegend } from './table.js';

const state = {
  screen: 'explore',
  selectedZ: null,
  view: 'table',
  search: '',
  animate: true,
  quiz: null,
  quizMode: 'symbol-to-name',
  quizOutcome: null
};

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function setupSearch({ table, cards, mobileQuery, openDetail }) {
  const form = document.getElementById('search-form');
  const input = document.getElementById('search-input');
  const list = document.getElementById('search-results');
  if (!form || !input || !list) return;

  let results = [];
  let activeIndex = -1;
  let composing = false;

  form.addEventListener('submit', (event) => event.preventDefault());

  const setExpanded = (open) => input.setAttribute('aria-expanded', String(open));

  function syncActive() {
    if (activeIndex < 0) {
      input.removeAttribute('aria-activedescendant');
    } else {
      input.setAttribute('aria-activedescendant', `search-option-${results[activeIndex].atomicNumber}`);
    }

    for (const option of list.querySelectorAll('[role="option"]')) {
      option.setAttribute('aria-selected', String(Number(option.dataset.z) === results[activeIndex]?.atomicNumber));
    }
  }

  function renderResults() {
    list.replaceChildren();

    if (results.length === 0) {
      const empty = make('p', 'search-results__empty', '검색 결과가 없습니다. 이름, 기호, 원자번호로 검색해 보세요.');
      list.append(empty);
      return;
    }

    const count = make('p', 'search-results__count', `검색 결과 ${results.length}개`);
    list.append(count);

    for (const [index, element] of results.slice(0, 8).entries()) {
      const option = make('div', 'search-results__option');
      option.id = `search-option-${element.atomicNumber}`;
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', String(index === activeIndex));
      option.dataset.z = String(element.atomicNumber);

      const symbol = make('span', 'search-results__symbol', element.symbol);
      const name = make('span', null, element.nameKo);
      const meta = make('span', 'search-results__num', `${element.atomicNumber} · ${CATEGORIES[element.category].label}`);

      option.append(symbol, name, meta);
      list.append(option);
    }
  }

  function updateSearch() {
    const query = input.value;

    if (!normalizeQuery(query)) {
      results = [];
      activeIndex = -1;
      list.hidden = true;
      setExpanded(false);
      input.removeAttribute('aria-activedescendant');
      table.setSearchMatches(null);
      cards.setSearchMatches(null);
      return;
    }

    results = searchElements(ELEMENTS, query, { limit: Infinity });
    const matches = new Set(results.map((element) => element.atomicNumber));
    table.setSearchMatches(matches);
    cards.setSearchMatches(matches);

    activeIndex = -1;
    renderResults();
    list.hidden = false;
    setExpanded(true);
    syncActive();
  }

  function selectResult(z) {
    openDetail(z, { focus: true });
    if (!mobileQuery.matches) table.focusCell(z);

    input.value = '';
    updateSearch();
  }

  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => {
    composing = false;
    updateSearch();
  });
  input.addEventListener('input', () => {
    if (!composing) updateSearch();
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (results.length === 0) return;
      event.preventDefault();
      const max = Math.min(results.length, 8) - 1;
      activeIndex = event.key === 'ArrowDown'
        ? Math.min(activeIndex + 1, max)
        : Math.max(activeIndex - 1, 0);
      syncActive();
      return;
    }

    if (event.key === 'Enter') {
      if (results.length === 0) return;
      event.preventDefault();
      selectResult(results[activeIndex >= 0 ? activeIndex : 0].atomicNumber);
      return;
    }

    if (event.key === 'Escape') {
      // type=search의 브라우저 기본 '지우기'를 막고 두 단계로 처리한다.
      event.preventDefault();
      if (!list.hidden) {
        list.hidden = true;
        setExpanded(false);
        input.removeAttribute('aria-activedescendant');
        event.stopPropagation();
      } else if (input.value) {
        input.value = '';
        updateSearch();
        event.stopPropagation();
      }
    }
  });

  // 브라우저가 type=search 입력값을 자체적으로 지우는 경우에도 상태를 맞춘다.
  input.addEventListener('search', () => {
    if (!composing) updateSearch();
  });

  list.addEventListener('click', (event) => {
    const option = event.target.closest('[data-z]');
    if (option) selectResult(Number(option.dataset.z));
  });

  document.addEventListener('pointerdown', (event) => {
    if (!form.contains(event.target)) {
      list.hidden = true;
      setExpanded(false);
    }
  });
}

function setupQuiz({ store, closeDetail }) {
  const quizScreen = document.getElementById('quiz-screen');
  const exploreScreen = document.getElementById('explore-screen');
  const content = document.getElementById('quiz-content');
  const progressText = document.getElementById('quiz-progress-text');
  const scoreText = document.getElementById('quiz-score');
  const progressBar = document.getElementById('quiz-progress');
  const progressFill = document.getElementById('quiz-progress-fill');
  const exitButton = document.getElementById('quiz-exit');
  const exitDialog = document.getElementById('quiz-exit-dialog');
  const exitCancel = document.getElementById('quiz-exit-cancel');
  const exitConfirm = document.getElementById('quiz-exit-confirm');
  const quizButton = document.getElementById('quiz-button');
  const skipLink = document.querySelector('.skip-link');

  let quizTable = null;

  function destroyQuizTable() {
    if (quizTable) {
      quizTable.destroy();
      quizTable = null;
    }
  }

  function focusHeading() {
    content.querySelector('h2')?.focus();
  }

  function renderChrome() {
    const session = state.quiz;
    if (!session) {
      progressText.textContent = '';
      scoreText.textContent = '';
      progressFill.style.width = '0%';
      progressBar.hidden = true;
      progressBar.setAttribute('aria-valuenow', '0');
      return;
    }

    const total = session.questions.length;
    const answered = session.answers.length;
    progressBar.hidden = false;
    progressBar.setAttribute('aria-valuemax', String(total));
    progressBar.setAttribute('aria-valuenow', String(answered));
    progressFill.style.width = `${(answered / total) * 100}%`;
    progressText.textContent = `${Math.min(session.index + 1, total)} / ${total}`;
    scoreText.textContent = `점수 ${session.score} · 콤보 ${session.combo}`;
  }

  function renderHome() {
    const saved = store.getState();

    const heading = make('h2', 'quiz__title', '퀴즈');
    heading.id = 'quiz-title';
    heading.tabIndex = -1;
    content.append(heading);
    content.append(make('p', 'quiz__lead', '배운 원소를 확인해 보세요. 10문제 한 세트입니다.'));

    const modes = make('div', 'quiz-modes');
    modes.setAttribute('role', 'group');
    modes.setAttribute('aria-label', '퀴즈 종류');

    for (const [mode, info] of Object.entries(QUIZ_MODES)) {
      const button = make('button', 'quiz-mode');
      button.type = 'button';
      button.dataset.action = 'mode';
      button.dataset.mode = mode;
      button.setAttribute('aria-pressed', String(state.quizMode === mode));
      button.append(make('strong', null, info.label), make('span', 'quiz-mode__desc', info.description));
      modes.append(button);
    }
    content.append(modes);

    content.append(make('p', 'quiz__stats', `최고 점수 ${saved.quiz.highScore} / ${maxScoreFor(10)} · 플레이 ${saved.quiz.plays}회`));

    const start = make('button', 'btn btn-pulse', '시작하기');
    start.type = 'button';
    start.dataset.action = 'start';
    content.append(start);
  }

  function renderQuestion() {
    const session = state.quiz;
    const question = session.questions[session.index];
    const target = ELEMENT_BY_NUMBER.get(question.z);
    const answering = session.status === 'answering';

    const heading = make('h2', 'quiz__question-title', question.prompt);
    heading.id = 'quiz-question-title';
    heading.tabIndex = -1;
    content.append(heading);

    if (question.mode === 'symbol-to-name') {
      content.append(make('p', 'quiz__symbol', question.symbol));

      const group = make('div', 'quiz-options');
      group.setAttribute('role', 'group');
      group.setAttribute('aria-labelledby', heading.id);

      question.options.forEach((z, index) => {
        const option = ELEMENT_BY_NUMBER.get(z);
        const button = make('button', 'quiz-option');
        button.type = 'button';
        button.dataset.z = String(z);
        button.append(make('span', 'quiz-option__badge', String(index + 1)), make('span', null, option.nameKo));

        if (!answering) {
          button.disabled = true;
          const answer = session.answers.at(-1);
          if (z === question.z) button.classList.add('is-correct');
          if (z === answer.pickedZ && !answer.correct) button.classList.add('is-wrong');
        }
        group.append(button);
      });
      content.append(group);

      if (answering) {
        const skip = make('button', 'btn btn--quiet', '건너뛰기');
        skip.type = 'button';
        skip.dataset.action = 'skip';
        content.append(skip);
      }
    } else {
      const host = make('div', 'quiz-table');
      content.append(host);
      quizTable = mountTable(host, { onSelect: (z) => handleAnswer(z) });

      if (!answering) {
        const answer = session.answers.at(-1);
        quizTable.mark(question.z, 'correct');
        if (answer.pickedZ && answer.pickedZ !== question.z) quizTable.mark(answer.pickedZ, 'wrong');
      }
    }

    if (!answering) {
      const answer = session.answers.at(-1);
      const box = make('div', `quiz-feedback quiz-feedback--${answer.correct ? 'correct' : 'wrong'}`);
      box.tabIndex = -1;
      const icon = make('span', 'quiz-feedback__icon', answer.correct ? '✓' : '✕');
      icon.setAttribute('aria-hidden', 'true');

      let message;
      if (answer.correct) message = `정답! +${answer.gained}점`;
      else if (answer.skipped) message = `건너뛰었습니다. 정답은 ${target.nameKo}(${target.symbol})입니다.`;
      else message = `오답. 정답은 ${target.nameKo}(${target.symbol})입니다.`;

      const next = make('button', 'btn btn-pulse', session.index === session.questions.length - 1 ? '결과 보기' : '다음 문제');
      next.type = 'button';
      next.id = 'quiz-next';
      next.dataset.action = 'next';

      box.append(icon, make('p', 'quiz-feedback__text', message), next);
      content.append(box);
    }
  }

  function renderResult() {
    const result = getResult(state.quiz);
    const outcome = state.quizOutcome ?? { isHighScore: false, highScore: store.getState().quiz.highScore };

    const heading = make('h2', 'quiz__title', '결과');
    heading.tabIndex = -1;
    content.append(heading);

    content.append(make('p', 'quiz-result__score', `${result.score} / ${result.maxScore}`));
    content.append(make('p', 'quiz__lead', `정답 ${result.correctCount} / ${result.total} · 정답률 ${result.accuracy}%`));
    content.append(make(
      'p',
      outcome.isHighScore ? 'quiz-result__new-high' : 'quiz__stats',
      outcome.isHighScore ? '새 최고 점수!' : `최고 점수 ${outcome.highScore} / ${result.maxScore}`
    ));

    const review = make('ol', 'quiz-result__review');
    review.setAttribute('aria-label', '문제별 결과');
    state.quiz.questions.forEach((question, index) => {
      const answer = state.quiz.answers[index];
      const element = ELEMENT_BY_NUMBER.get(question.z);
      const status = answer?.correct ? '정답' : answer?.skipped ? '건너뜀' : '오답';
      const picked = answer?.pickedZ ? ELEMENT_BY_NUMBER.get(answer.pickedZ).nameKo : '응답 없음';
      const item = make('li', 'quiz-result__item', `${index + 1}. ${element.symbol} ${element.nameKo} — ${status}`);
      if (!answer?.correct) item.append(make('span', 'quiz-result__picked', ` (내 답: ${picked})`));
      review.append(item);
    });
    content.append(review);

    const actions = make('div', 'quiz-result__actions');
    const retry = make('button', 'btn', '다시 도전');
    retry.type = 'button';
    retry.dataset.action = 'restart';
    const home = make('button', 'btn btn-pulse', '탐구로 돌아가기');
    home.type = 'button';
    home.dataset.action = 'home';
    actions.append(retry, home);
    content.append(actions);
  }

  function renderQuiz() {
    destroyQuizTable();
    content.replaceChildren();

    if (!state.quiz) renderHome();
    else if (state.quiz.status === 'finished') renderResult();
    else renderQuestion();

    renderChrome();
  }

  function handleAnswer(z) {
    if (!state.quiz || state.quiz.status !== 'answering') return;
    state.quiz = submitAnswer(state.quiz, z);
    renderQuiz();
    content.querySelector('#quiz-next')?.focus();
  }

  function finishQuiz() {
    const saved = store.getState();
    const result = getResult(state.quiz);
    const isHighScore = result.score > saved.quiz.highScore;
    const highScore = Math.max(saved.quiz.highScore, result.score);

    store.update({ quiz: { highScore, plays: saved.quiz.plays + 1 } });
    state.quizOutcome = { isHighScore, highScore };
    renderQuiz();
    focusHeading();
  }

  function advanceQuiz() {
    if (!state.quiz || state.quiz.status !== 'feedback') return;
    state.quiz = nextQuestion(state.quiz);

    if (state.quiz.status === 'finished') finishQuiz();
    else {
      renderQuiz();
      focusHeading();
    }
  }

  function startQuiz() {
    state.quiz = createSession({ elements: ELEMENTS, mode: state.quizMode, count: 10 });
    state.quizOutcome = null;
    renderQuiz();
    focusHeading();
  }

  function setQuizMode(mode) {
    if (!QUIZ_MODES[mode]) return;
    state.quizMode = mode;
    for (const button of content.querySelectorAll('[data-action="mode"]')) {
      button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    }
  }

  function showQuiz() {
    closeDetail({ restoreFocus: false });
    exploreScreen.hidden = true;
    quizScreen.hidden = false;
    skipLink.href = '#quiz-screen';
    state.screen = 'quiz';
    state.quiz = null;
    state.quizOutcome = null;
    renderQuiz();
    focusHeading();
  }

  function showExplore() {
    destroyQuizTable();
    if (exitDialog.open) exitDialog.close();
    quizScreen.hidden = true;
    exploreScreen.hidden = false;
    skipLink.href = '#explore-screen';
    state.screen = 'explore';
    state.quiz = null;
    state.quizOutcome = null;
    quizButton.focus();
  }

  quizButton.addEventListener('click', showQuiz);

  exitButton.addEventListener('click', () => {
    if (state.quiz && state.quiz.status !== 'finished') {
      exitDialog.showModal();
      exitCancel.focus();
    } else {
      showExplore();
    }
  });
  exitCancel.addEventListener('click', () => exitDialog.close());
  exitConfirm.addEventListener('click', () => {
    exitDialog.close();
    showExplore();
  });

  content.addEventListener('click', (event) => {
    const actionEl = event.target.closest('[data-action]');
    if (actionEl) {
      const action = actionEl.dataset.action;
      if (action === 'mode') return setQuizMode(actionEl.dataset.mode);
      if (action === 'start') return startQuiz();
      if (action === 'skip') return handleAnswer(null);
      if (action === 'next') return advanceQuiz();
      if (action === 'restart') {
        state.quiz = null;
        state.quizOutcome = null;
        renderQuiz();
        return focusHeading();
      }
      if (action === 'home') return showExplore();
    }

    const option = event.target.closest('.quiz-option');
    if (option && !option.disabled) handleAnswer(Number(option.dataset.z));
  });

  document.addEventListener('keydown', (event) => {
    if (state.screen !== 'quiz' || !state.quiz || state.quiz.status !== 'answering') return;
    if (state.quiz.mode !== 'symbol-to-name' || exitDialog.open) return;
    if (event.target.closest?.('input, textarea, [contenteditable]')) return;

    const index = Number(event.key) - 1;
    const options = state.quiz.questions[state.quiz.index].options;
    if (options && options[index] !== undefined) handleAnswer(options[index]);
  });
}

function setupUpdates() {
  const button = document.getElementById('updates-button');
  const dialog = document.getElementById('updates-dialog');
  const list = document.getElementById('updates-list');
  if (!button || !dialog || !list) return;

  const sorted = [...UPDATES].sort((a, b) => a.date.localeCompare(b.date));

  if (sorted.length === 0) {
    list.append(make('li', null, '아직 업데이트 내역이 없습니다.'));
  }

  for (const entry of sorted) {
    const item = make('li');
    item.append(make('p', 'updates-list__date', entry.date));

    const items = make('ul', 'updates-list__items');
    for (const text of entry.items) items.append(make('li', null, text));
    item.append(items);
    list.append(item);
  }

  button.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}

export function boot() {
  const mobileQuery = window.matchMedia('(max-width: 899px)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const store = createStore();
  const saved = store.getState();

  state.animate = !reducedMotionQuery.matches && saved.settings.animation;

  applyCategoryColors();
  renderLegend(document.getElementById('legend'));

  const progressEl = document.getElementById('explore-progress');
  const renderProgress = () => {
    progressEl.textContent = `탐구 ${store.getState().explored.length} / 118`;
  };
  renderProgress();

  const tooltip = document.getElementById('tooltip');
  const panel = document.getElementById('detail-panel');
  const sheet = document.getElementById('detail-sheet');
  const sheetContent = document.getElementById('detail-sheet-content');
  const sheetClose = document.getElementById('detail-sheet-close');

  let lastTrigger = null;

  const table = mountTable(document.getElementById('periodic-table'), {
    onSelect: (z) => openDetail(z, { focus: true }),
    onSeriesSelect: (series) => {
      const z = series === 'actinide' ? 89 : 57;
      openDetail(z, { focus: true });
      table.focusCell(z);
    },
    tooltip
  });

  const cards = mountCards(document.getElementById('element-cards'), {
    onSelect: (z) => openDetail(z, { focus: true })
  });

  function openDetail(z, { focus = true } = {}) {
    const element = ELEMENT_BY_NUMBER.get(z);
    if (!element) return;

    state.selectedZ = z;
    table.select(z);
    cards.select(z);

    if (!store.getState().explored.includes(z)) {
      store.update({ explored: [...store.getState().explored, z] });
      renderProgress();
    }

    if (mobileQuery.matches) {
      panel.hidden = true;
      lastTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      renderDetail(element, sheetContent, { animate: state.animate });
      if (!sheet.open) sheet.showModal();
      if (focus) sheetClose.focus();
    } else {
      if (sheet.open) sheet.close();
      panel.hidden = false;
      renderDetail(element, panel, { animate: state.animate });
    }
  }

  function closeDetail({ restoreFocus = true } = {}) {
    panel.hidden = true;
    if (sheet.open) sheet.close();

    if (restoreFocus) {
      if (lastTrigger?.isConnected) lastTrigger.focus();
      else if (state.selectedZ != null) table.focusCell(state.selectedZ);
    }
  }

  function syncDetailMode() {
    if (state.selectedZ == null) return;
    openDetail(state.selectedZ, { focus: false });
  }

  const onDetailAction = (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;

    if (target.dataset.action === 'close-detail') closeDetail();
    if (target.dataset.action === 'toggle-animation') {
      state.animate = !state.animate;
      store.update({ settings: { animation: state.animate } });
      if (state.selectedZ != null) openDetail(state.selectedZ, { focus: false });
    }
  };

  panel.addEventListener('click', onDetailAction);
  sheetContent.addEventListener('click', onDetailAction);
  sheetClose.addEventListener('click', () => closeDetail());
  sheet.addEventListener('click', (event) => {
    if (event.target === sheet) sheet.close();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !sheet.open && state.screen === 'explore' && !panel.hidden) closeDetail();
  });

  reducedMotionQuery.addEventListener('change', (event) => {
    state.animate = !event.matches;
    if (state.selectedZ != null) openDetail(state.selectedZ, { focus: false });
  });

  const viewCards = document.getElementById('view-cards');
  const viewTable = document.getElementById('view-table');

  function setView(view) {
    state.view = view;
    document.body.dataset.view = view;
    viewCards.setAttribute('aria-pressed', String(view === 'cards'));
    viewTable.setAttribute('aria-pressed', String(view === 'table'));
  }

  viewCards.addEventListener('click', () => setView('cards'));
  viewTable.addEventListener('click', () => setView('table'));
  setView(mobileQuery.matches ? 'cards' : 'table');

  mobileQuery.addEventListener('change', (event) => {
    setView(event.matches ? 'cards' : 'table');
    syncDetailMode();
  });

  setupSearch({ table, cards, mobileQuery, openDetail });
  setupQuiz({ store, closeDetail });
  setupUpdates();
}

if (typeof document !== 'undefined') {
  boot();
}
