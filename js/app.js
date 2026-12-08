// app.js: 부트스트랩, 전역 상태, 화면 전환.
// 모든 모듈을 조립하는 진입점이다. DOM 접근은 boot() 안에서만 한다.

import { CATEGORIES, CATEGORY_ORDER, ELEMENTS, ELEMENT_BY_NUMBER, ELEMENT_BY_SYMBOL, STATE_LABELS } from '../data/elements.js';
import { REACTIONS } from '../data/reactions.js';
import { UPDATES } from '../data/updates.js';
import { renderComparison, renderDetail } from './detail.js';
import { createFilters, isFilterActive, matchesFilters, toggleInSet } from './filters.js';
import { createSession, getResult, isCorrectAnswer, maxScoreFor, nextQuestion, QUIZ_MODES, submitAnswer } from './quiz.js';
import { findReaction, suggestReactions } from './reactions.js';
import { normalizeQuery, searchElements } from './search.js';
import { createStore } from './storage.js';
import { getDiscoveryEntries, groupByEra } from './timeline.js';
import { buildUrlState, parseUrlState } from './url-state.js';
import { applyCategoryColors, mountCards, mountTable, renderAnswerKey, renderLegend, renderWorksheet } from './table.js';

const state = {
  screen: 'explore',
  selectedZ: null,
  view: 'table',
  animate: true,
  favoriteOnly: false,
  filters: createFilters(),
  quiz: null,
  quizMode: 'symbol-to-name',
  quizOutcome: null,
  compare: [],
  urlReady: false
};

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function setupSearch({ table, mobileQuery, openDetail, applyFilters }) {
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
      list.append(make('p', 'search-results__empty', '검색 결과가 없습니다. 이름, 기호, 원자번호로 검색해 보세요.'));
      return;
    }

    list.append(make('p', 'search-results__count', `검색 결과 ${results.length}개`));

    for (const [index, element] of results.slice(0, 8).entries()) {
      const option = make('div', 'search-results__option');
      option.id = `search-option-${element.atomicNumber}`;
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', String(index === activeIndex));
      option.dataset.z = String(element.atomicNumber);

      const meta = make('span', 'search-results__num', `${element.atomicNumber} · ${CATEGORIES[element.category].label}`);
      option.append(make('span', 'search-results__symbol', element.symbol), make('span', null, element.nameKo), meta);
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
      applyFilters();
      return;
    }

    results = searchElements(ELEMENTS, query, { limit: Infinity });
    activeIndex = -1;
    renderResults();
    list.hidden = false;
    setExpanded(true);
    syncActive();
    applyFilters();
  }

  function selectResult(z) {
    openDetail(z, { focus: true });
    if (!mobileQuery.matches) table.focusCell(z);

    input.value = '';
    updateSearch();
  }

  function setQuery(value, { openList = true } = {}) {
    input.value = value;
    updateSearch();

    if (!openList) {
      list.hidden = true;
      setExpanded(false);
    }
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
      if (list.hidden) {
        list.hidden = false;
        setExpanded(true);
      }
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

  return { setQuery };
}

function setupFilters({ applyFilters }) {
  const body = document.getElementById('filter-body');
  const favoriteButton = document.getElementById('favorites-filter');
  if (!body || !favoriteButton) return;

  const groupSelect = document.createElement('select');
  groupSelect.id = 'filter-group';

  const resetButton = make('button', 'btn btn--quiet', '필터 초기화');
  resetButton.type = 'button';
  resetButton.id = 'filter-reset';

  const chip = (filter, value, label) => {
    const button = make('button', 'filter-chip', label);
    button.type = 'button';
    button.dataset.filter = filter;
    button.dataset.value = value;
    button.setAttribute('aria-pressed', 'false');
    return button;
  };

  const categoryGroup = make('fieldset', 'filters__group');
  categoryGroup.append(make('legend', null, '분류'));
  const categoryChips = make('div', 'filters__chips');
  for (const category of CATEGORY_ORDER) {
    categoryChips.append(chip('category', category, CATEGORIES[category].label));
  }
  categoryGroup.append(categoryChips);

  const stateGroup = make('fieldset', 'filters__group');
  stateGroup.append(make('legend', null, '상온 상태'));
  const stateChips = make('div', 'filters__chips');
  for (const [value, label] of Object.entries(STATE_LABELS)) {
    stateChips.append(chip('state', value, label));
  }
  stateGroup.append(stateChips);

  const kindGroup = make('fieldset', 'filters__group');
  kindGroup.append(make('legend', null, '성질'));
  const kindChips = make('div', 'filters__chips');
  for (const [value, label] of [['metal', '금속'], ['metalloid', '준금속'], ['nonmetal', '비금속']]) {
    kindChips.append(chip('kind', value, label));
  }
  kindGroup.append(kindChips);

  const groupLabel = make('label', 'filters__select', '족');
  groupSelect.replaceChildren();
  for (const value of ['all', ...Array.from({ length: 18 }, (_, i) => String(i + 1))]) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = value === 'all' ? '전체' : `${value}족`;
    groupSelect.append(option);
  }
  groupLabel.append(groupSelect);

  body.append(categoryGroup, stateGroup, kindGroup, groupLabel, resetButton);

  function syncChips() {
    for (const button of body.querySelectorAll('.filter-chip')) {
      const { filter, value } = button.dataset;
      const set = filter === 'category' ? state.filters.categories
        : filter === 'state' ? state.filters.states
          : state.filters.kinds;
      button.setAttribute('aria-pressed', String(set.has(value)));
    }
    groupSelect.value = state.filters.group;
    favoriteButton.setAttribute('aria-pressed', String(state.favoriteOnly));
  }

  body.addEventListener('click', (event) => {
    const button = event.target.closest('.filter-chip');
    if (!button) return;
    const key = button.dataset.filter === 'category' ? 'categories'
      : button.dataset.filter === 'state' ? 'states'
        : 'kinds';
    state.filters[key] = toggleInSet(state.filters[key], button.dataset.value);
    syncChips();
    applyFilters();
  });

  groupSelect.addEventListener('change', () => {
    state.filters.group = groupSelect.value;
    applyFilters();
  });

  resetButton.addEventListener('click', () => {
    state.filters = createFilters();
    syncChips();
    applyFilters();
  });

  favoriteButton.addEventListener('click', () => {
    state.favoriteOnly = !state.favoriteOnly;
    favoriteButton.setAttribute('aria-pressed', String(state.favoriteOnly));
    applyFilters();
  });

  syncChips();
}

function setupCompare({ onChange }) {
  const tray = document.getElementById('compare-tray');
  const chips = document.getElementById('compare-chips');
  const openButton = document.getElementById('compare-open');
  const clearButton = document.getElementById('compare-clear');
  const dialog = document.getElementById('compare-dialog');
  const content = document.getElementById('compare-content');
  if (!tray || !chips || !openButton || !clearButton || !dialog || !content) {
    return { toggle() {}, has: () => false };
  }

  function render() {
    tray.hidden = state.compare.length === 0;
    chips.replaceChildren();

    for (const z of state.compare) {
      const element = ELEMENT_BY_NUMBER.get(z);
      const chip = make('span', 'compare-chip');
      chip.append(make('span', 'compare-chip__symbol', element.symbol), make('span', null, element.nameKo));

      const remove = make('button', 'compare-chip__remove', '×');
      remove.type = 'button';
      remove.dataset.remove = String(z);
      remove.setAttribute('aria-label', `${element.nameKo} 비교에서 빼기`);
      chip.append(remove);
      chips.append(chip);
    }

    openButton.disabled = state.compare.length !== 2;
  }

  function toggle(z) {
    if (state.compare.includes(z)) {
      state.compare = state.compare.filter((value) => value !== z);
    } else {
      if (state.compare.length >= 2) state.compare.shift();
      state.compare.push(z);
    }
    render();
    onChange?.();
  }

  chips.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove]');
    if (button) toggle(Number(button.dataset.remove));
  });

  clearButton.addEventListener('click', () => {
    state.compare = [];
    render();
    onChange?.();
  });

  openButton.addEventListener('click', () => {
    if (state.compare.length !== 2) return;
    const [a, b] = state.compare.map((z) => ELEMENT_BY_NUMBER.get(z));
    renderComparison(a, b, content);
    dialog.showModal();
    dialog.querySelector('button')?.focus();
  });

  render();

  return {
    toggle,
    has: (z) => state.compare.includes(z)
  };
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

  function optionLabel(question, value) {
    if (question.answerType === 'z') return ELEMENT_BY_NUMBER.get(Number(value)).nameKo;
    if (question.answerType === 'number') return `${value}개`;
    return String(value);
  }

  function renderOptions(question, session, answering) {
    const group = make('div', 'quiz-options');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-labelledby', 'quiz-question-title');

    question.options.forEach((value, index) => {
      const button = make('button', 'quiz-option');
      button.type = 'button';
      button.dataset.value = String(value);
      button.append(make('span', 'quiz-option__badge', String(index + 1)), make('span', null, optionLabel(question, value)));

      if (!answering) {
        button.disabled = true;
        const answer = session.answers.at(-1);
        if (isCorrectAnswer(question, value)) button.classList.add('is-correct');
        if (String(value) === String(answer.picked) && !answer.correct) button.classList.add('is-wrong');
      }
      group.append(button);
    });

    content.append(group);
  }

  function renderSkip() {
    const skip = make('button', 'btn btn--quiet', '건너뛰기');
    skip.type = 'button';
    skip.dataset.action = 'skip';
    content.append(skip);
  }

  function renderSymbolInput(question, session, answering) {
    content.append(make('p', 'quiz__name', question.nameKo));

    const form = document.createElement('form');
    form.className = 'quiz-symbol-form';
    form.dataset.mode = 'symbol';

    const label = make('label', 'sr-only', '원소 기호 입력');
    label.htmlFor = 'symbol-input';

    const input = document.createElement('input');
    input.id = 'symbol-input';
    input.className = 'quiz-symbol-input';
    input.type = 'text';
    input.maxLength = 2;
    input.autocomplete = 'off';
    input.autocapitalize = 'characters';
    input.spellcheck = false;

    const submit = make('button', 'btn', '제출');
    submit.type = 'submit';

    if (!answering) {
      const answer = session.answers.at(-1);
      input.value = answer.picked == null ? '' : String(answer.picked);
      input.disabled = true;
      submit.disabled = true;
    }

    form.append(label, input, submit);
    content.append(form);
  }

  function renderQuestion() {
    const session = state.quiz;
    const question = session.questions[session.index];
    const answering = session.status === 'answering';

    const heading = make('h2', 'quiz__question-title', question.prompt);
    heading.id = 'quiz-question-title';
    heading.tabIndex = -1;
    content.append(heading);

    if (question.mode === 'symbol-to-name') {
      content.append(make('p', 'quiz__symbol', question.symbol));
      renderOptions(question, session, answering);
      if (answering) renderSkip();
    } else if (question.mode === 'find-element') {
      const host = make('div', 'quiz-table');
      content.append(host);
      quizTable = mountTable(host, { onSelect: (z) => handleAnswer(z) });

      if (!answering) {
        const answer = session.answers.at(-1);
        quizTable.mark(question.z, 'correct');
        if (answer.picked != null && Number(answer.picked) !== question.z) quizTable.mark(Number(answer.picked), 'wrong');
      }
    } else if (question.mode === 'name-to-symbol') {
      renderSymbolInput(question, session, answering);
      if (answering) renderSkip();
    } else {
      renderOptions(question, session, answering);
      if (answering) renderSkip();
    }

    if (!answering) content.append(buildFeedback(question, session));
  }

  function buildFeedback(question, session) {
    const answer = session.answers.at(-1);
    const target = ELEMENT_BY_NUMBER.get(question.z);

    const box = make('div', `quiz-feedback quiz-feedback--${answer.correct ? 'correct' : 'wrong'}`);
    box.tabIndex = -1;

    const icon = make('span', 'quiz-feedback__icon', answer.correct ? '✓' : '✕');
    icon.setAttribute('aria-hidden', 'true');

    let message;
    if (answer.correct) message = `정답! +${answer.gained}점`;
    else {
      const prefix = answer.skipped ? '건너뛰었습니다. ' : '오답. ';
      if (question.mode === 'name-to-symbol') message = `${prefix}정답은 ${question.answer}입니다.`;
      else if (question.mode === 'shell-count') message = `${prefix}정답은 ${question.answer}개입니다.`;
      else message = `${prefix}정답은 ${target.nameKo}(${target.symbol})입니다.`;
    }

    const next = make('button', 'btn btn-pulse', session.index === session.questions.length - 1 ? '결과 보기' : '다음 문제');
    next.type = 'button';
    next.id = 'quiz-next';
    next.dataset.action = 'next';

    box.append(icon, make('p', 'quiz-feedback__text', message), next);
    return box;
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

      let pickedText = '응답 없음';
      if (answer?.picked != null) {
        if (question.mode === 'name-to-symbol') pickedText = String(answer.picked);
        else if (question.mode === 'shell-count') pickedText = `${answer.picked}개`;
        else pickedText = ELEMENT_BY_NUMBER.get(Number(answer.picked))?.nameKo ?? '응답 없음';
      }

      const item = make('li', 'quiz-result__item', `${index + 1}. ${element.symbol} ${element.nameKo} — ${status}`);
      if (!answer?.correct) item.append(make('span', 'quiz-result__picked', ` (내 답: ${pickedText})`));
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

  function handleAnswer(value) {
    if (!state.quiz || state.quiz.status !== 'answering') return;
    state.quiz = submitAnswer(state.quiz, value);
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
    if (option && !option.disabled) handleAnswer(option.dataset.value);
  });

  content.addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.target.closest('[data-mode="symbol"]');
    if (!form) return;
    const value = form.querySelector('#symbol-input').value.trim();
    if (value) handleAnswer(value);
  });

  document.addEventListener('keydown', (event) => {
    if (state.screen !== 'quiz' || !state.quiz || state.quiz.status !== 'answering') return;
    if (exitDialog.open) return;
    if (event.target.closest?.('input, textarea, [contenteditable]')) return;

    const question = state.quiz.questions[state.quiz.index];
    if (!question.options) return;

    const index = Number(event.key) - 1;
    if (question.options[index] !== undefined) handleAnswer(question.options[index]);
  });
}

function setupTheme({ store }) {
  const button = document.getElementById('theme-toggle');
  if (!button) return;

  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const labels = { system: '시스템', light: '라이트', dark: '다크' };
  const order = ['system', 'light', 'dark'];
  let theme = store.getState().settings.theme;

  const resolve = (value) => (value === 'system' ? (media.matches ? 'dark' : 'light') : value);

  function apply({ persist = false } = {}) {
    document.documentElement.dataset.theme = resolve(theme);
    button.textContent = `테마: ${labels[theme]}`;
    button.setAttribute('aria-label', `색상 테마 ${labels[theme]}. 누르면 다음 테마로 바뀝니다.`);
    if (persist) store.update({ settings: { theme } });
  }

  button.addEventListener('click', () => {
    theme = order[(order.indexOf(theme) + 1) % order.length];
    apply({ persist: true });
  });

  media.addEventListener('change', () => {
    if (theme === 'system') apply();
  });

  apply();
}

function setupReactions() {
  const button = document.getElementById('reactions-button');
  const dialog = document.getElementById('reactions-dialog');
  const selectA = document.getElementById('reaction-a');
  const selectB = document.getElementById('reaction-b');
  const showButton = document.getElementById('reaction-show');
  const result = document.getElementById('reaction-result');
  const examples = document.getElementById('reaction-examples');
  if (!button || !dialog || !selectA || !selectB || !showButton || !result || !examples) return;

  for (const select of [selectA, selectB]) {
    for (let period = 1; period <= 7; period += 1) {
      const group = document.createElement('optgroup');
      group.label = `${period}주기`;
      for (const element of ELEMENTS.filter((item) => item.period === period)) {
        const option = document.createElement('option');
        option.value = element.symbol;
        option.textContent = `${element.nameKo} (${element.symbol})`;
        group.append(option);
      }
      select.append(group);
    }
  }

  selectA.value = 'H';
  selectB.value = 'O';

  function reactionButton(reaction) {
    const item = make('button', 'reaction-example');
    item.type = 'button';
    item.dataset.a = reaction.elements[0];
    item.dataset.b = reaction.elements[1];
    item.append(
      make('span', 'reaction-example__equation', reaction.equation),
      make('span', 'reaction-example__product', reaction.productKo)
    );
    return item;
  }

  function render() {
    const a = selectA.value;
    const b = selectB.value;
    result.replaceChildren();

    if (a === b) {
      result.append(make('p', 'reactions__empty', '서로 다른 두 원소를 골라 주세요.'));
      return;
    }

    const reaction = findReaction(a, b);
    if (reaction) {
      const card = make('div', 'reaction-card');
      card.append(
        make('p', 'reaction-card__equation', reaction.equation),
        make('p', 'reaction-card__product', reaction.productKo),
        make('p', 'reaction-card__note', reaction.noteKo)
      );
      result.append(card);
      return;
    }

    const nameA = ELEMENT_BY_SYMBOL.get(a)?.nameKo ?? a;
    const nameB = ELEMENT_BY_SYMBOL.get(b)?.nameKo ?? b;
    result.append(make('p', 'reactions__empty', `${nameA} + ${nameB} 조합의 대표 반응은 아직 없습니다. 아래 예시에서 골라 보세요.`));

    const suggestions = [...suggestReactions(a, 3), ...suggestReactions(b, 3)]
      .filter((item, index, list) => list.findIndex((reaction) => reaction.equation === item.equation) === index)
      .slice(0, 3);

    if (suggestions.length > 0) {
      const tip = make('div', 'reactions__suggestions');
      for (const suggestion of suggestions) tip.append(reactionButton(suggestion));
      result.append(tip);
    }
  }

  for (const reaction of REACTIONS) examples.append(reactionButton(reaction));

  selectA.addEventListener('change', render);
  selectB.addEventListener('change', render);
  showButton.addEventListener('click', render);

  dialog.addEventListener('click', (event) => {
    const example = event.target.closest('.reaction-example');
    if (!example) return;
    selectA.value = example.dataset.a;
    selectB.value = example.dataset.b;
    render();
  });

  button.addEventListener('click', () => {
    render();
    dialog.showModal();
  });
}

function setupTimeline({ openDetail, focusCell, mobileQuery }) {
  const button = document.getElementById('timeline-button');
  const dialog = document.getElementById('timeline-dialog');
  const content = document.getElementById('timeline-content');
  if (!button || !dialog || !content) return;

  for (const group of groupByEra(getDiscoveryEntries())) {
    const section = make('section', 'timeline-era');
    section.append(make('h3', 'timeline-era__title', `${group.label} (${group.entries.length})`));

    const list = make('ol', 'timeline-era__list');
    for (const entry of group.entries) {
      const item = make('li');
      const entryButton = make('button', 'timeline-entry');
      entryButton.type = 'button';
      entryButton.dataset.z = String(entry.z);
      entryButton.append(
        make('span', 'timeline-entry__year', entry.year == null ? '고대' : String(entry.year)),
        make('span', 'timeline-entry__symbol', entry.symbol),
        make('span', 'timeline-entry__name', entry.nameKo)
      );
      item.append(entryButton);
      list.append(item);
    }

    section.append(list);
    content.append(section);
  }

  content.addEventListener('click', (event) => {
    const entry = event.target.closest('.timeline-entry');
    if (!entry) return;
    dialog.close();
    openDetail(Number(entry.dataset.z), { focus: true });
    if (!mobileQuery.matches) focusCell(Number(entry.dataset.z));
  });

  button.addEventListener('click', () => dialog.showModal());
}

function setupTeacher() {
  const button = document.getElementById('teacher-button');
  const dialog = document.getElementById('teacher-dialog');
  const preview = document.getElementById('teacher-preview');
  const printButton = document.getElementById('teacher-print');
  const closeButton = document.getElementById('teacher-close');
  const hideSymbol = document.getElementById('hide-symbol');
  const hideName = document.getElementById('hide-name');
  const hideNumber = document.getElementById('hide-number');
  const includeKey = document.getElementById('include-answer-key');
  const printArea = document.getElementById('print-area');
  if (!button || !dialog || !preview || !printButton || !closeButton || !printArea) return;

  const options = () => ({
    hideSymbol: hideSymbol.checked,
    hideName: hideName.checked,
    hideNumber: hideNumber.checked
  });

  function renderPreview() {
    const inner = make('div');
    renderWorksheet(inner, options());
    preview.replaceChildren(inner);
  }

  function renderPrint() {
    printArea.replaceChildren();
    printArea.append(
      make('h1', 'print-title', '주기율표 빈칸 학습지'),
      make('p', 'print-meta', '이름: ______________________   날짜: ______________')
    );

    const worksheet = make('div');
    renderWorksheet(worksheet, options());
    printArea.append(worksheet);

    if (includeKey.checked) {
      const key = make('div');
      renderAnswerKey(key);
      printArea.append(key);
    }
  }

  button.addEventListener('click', () => {
    renderPreview();
    dialog.showModal();
  });

  for (const input of [hideSymbol, hideName, hideNumber]) {
    input.addEventListener('change', renderPreview);
  }

  closeButton.addEventListener('click', () => dialog.close());

  printButton.addEventListener('click', () => {
    renderPrint();
    window.print();
  });
}

function setupServiceWorker() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch((error) => {
      console.warn('서비스 워커를 등록하지 못했습니다.', error);
    });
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

  const initialUrl = parseUrlState(window.location.search, {
    categoryKeys: CATEGORY_ORDER,
    stateKeys: Object.keys(STATE_LABELS),
    kindKeys: ['metal', 'metalloid', 'nonmetal']
  });

  state.filters = {
    categories: new Set(initialUrl.categories),
    states: new Set(initialUrl.states),
    kinds: new Set(initialUrl.kinds),
    group: initialUrl.group
  };
  state.favoriteOnly = initialUrl.favoriteOnly;
  state.animate = !reducedMotionQuery.matches && saved.settings.animation;

  setupTheme({ store });
  applyCategoryColors();
  renderLegend(document.getElementById('legend'));

  const progressEl = document.getElementById('explore-progress');
  const renderProgress = () => {
    const current = store.getState();
    const favoriteText = current.favorites.length > 0 ? ` · ★ ${current.favorites.length}` : '';
    progressEl.textContent = `탐구 ${current.explored.length} / 118${favoriteText}`;
  };
  renderProgress();

  const tooltip = document.getElementById('tooltip');
  const panel = document.getElementById('detail-panel');
  const sheet = document.getElementById('detail-sheet');
  const sheetContent = document.getElementById('detail-sheet-content');
  const sheetClose = document.getElementById('detail-sheet-close');

  let lastTrigger = null;
  let compare = { toggle() {}, has: () => false };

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

  function refreshFavorites() {
    const favorites = store.getState().favorites;
    table.setFavorites(favorites);
    cards.setFavorites(favorites);
    renderProgress();
  }

  function applyFilters() {
    const query = document.getElementById('search-input').value;
    const searchResults = normalizeQuery(query) ? searchElements(ELEMENTS, query, { limit: Infinity }) : null;
    const searchSet = searchResults ? new Set(searchResults.map((element) => element.atomicNumber)) : null;
    const favorites = new Set(store.getState().favorites);
    const active = Boolean(searchSet) || isFilterActive(state.filters) || state.favoriteOnly;

    let matched = null;
    if (active) {
      matched = new Set(ELEMENTS.filter((element) => (
        (!searchSet || searchSet.has(element.atomicNumber))
        && matchesFilters(element, state.filters)
        && (!state.favoriteOnly || favorites.has(element.atomicNumber))
      )).map((element) => element.atomicNumber));
    }

    table.setSearchMatches(matched);
    cards.setSearchMatches(matched);

    const count = document.getElementById('filter-count');
    if (count) count.textContent = active ? `표시 ${matched.size} / 118` : '';

    const empty = document.getElementById('filter-empty');
    if (empty) {
      if (state.favoriteOnly && favorites.size === 0) {
        empty.textContent = '즐겨찾기한 원소가 없습니다. 원소를 열고 ☆를 눌러 보세요.';
        empty.hidden = false;
      } else if (active && matched.size === 0) {
        empty.textContent = '조건에 맞는 원소가 없습니다. 필터를 초기화해 보세요.';
        empty.hidden = false;
      } else {
        empty.hidden = true;
      }
    }

    syncUrl();
  }

  function syncUrl() {
    if (!state.urlReady) return;

    const query = document.getElementById('search-input')?.value ?? '';
    const selected = state.selectedZ == null ? null : ELEMENT_BY_NUMBER.get(state.selectedZ)?.symbol ?? null;
    const search = buildUrlState({
      q: query,
      element: selected,
      categories: [...state.filters.categories],
      states: [...state.filters.states],
      kinds: [...state.filters.kinds],
      group: state.filters.group,
      favoriteOnly: state.favoriteOnly
    });

    try {
      history.replaceState(null, '', `${location.pathname}${search ? `?${search}` : ''}${location.hash}`);
    } catch {
      // file:// 등 히스토리 API를 쓸 수 없는 환경은 무시한다.
    }
  }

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

    const favorites = store.getState().favorites;
    const detailOptions = {
      animate: state.animate,
      favorite: favorites.includes(z),
      compare: compare.has(z)
    };

    if (mobileQuery.matches) {
      panel.hidden = true;
      lastTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      renderDetail(element, sheetContent, detailOptions);
      if (!sheet.open) sheet.showModal();
      if (focus) sheetClose.focus();
    } else {
      if (sheet.open) sheet.close();
      panel.hidden = false;
      renderDetail(element, panel, detailOptions);
    }

    syncUrl();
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

  function refreshOpenDetail() {
    if (state.selectedZ == null) return;
    if (mobileQuery.matches ? sheet.open : !panel.hidden) openDetail(state.selectedZ, { focus: false });
  }

  refreshFavorites();

  compare = setupCompare({ onChange: refreshOpenDetail });

  const onDetailAction = (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;

    if (target.dataset.action === 'toggle-animation') {
      state.animate = !state.animate;
      store.update({ settings: { animation: state.animate } });
      refreshOpenDetail();
      panel.querySelector('[data-action="toggle-animation"]')?.focus();
    }

    if (target.dataset.action === 'toggle-favorite') {
      const favorites = store.getState().favorites;
      const next = favorites.includes(state.selectedZ)
        ? favorites.filter((value) => value !== state.selectedZ)
        : [...favorites, state.selectedZ];
      store.update({ favorites: next });
      refreshFavorites();
      refreshOpenDetail();
      applyFilters();
      (mobileQuery.matches ? sheetContent : panel).querySelector('[data-action="toggle-favorite"]')?.focus();
    }

    if (target.dataset.action === 'toggle-compare') {
      compare.toggle(state.selectedZ);
      refreshOpenDetail();
      (mobileQuery.matches ? sheetContent : panel).querySelector('[data-action="toggle-compare"]')?.focus();
    }

    if (target.dataset.action === 'close-detail') closeDetail();

    if (target.dataset.action === 'copy-link') {
      copyText(location.href).then((ok) => {
        target.textContent = ok ? '링크 복사됨' : '복사 실패';
        setTimeout(() => { target.textContent = '링크 복사'; }, 2000);
      });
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
    refreshOpenDetail();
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

  setupFilters({ applyFilters });
  const searchApi = setupSearch({ table, mobileQuery, openDetail, applyFilters });

  if (initialUrl.q) searchApi?.setQuery(initialUrl.q, { openList: false });
  applyFilters();

  if (initialUrl.element) {
    const element = ELEMENT_BY_SYMBOL.get(initialUrl.element)
      ?? ELEMENTS.find((item) => item.symbol.toLowerCase() === initialUrl.element.toLowerCase());
    if (element) openDetail(element.atomicNumber, { focus: false });
  }

  state.urlReady = true;
  syncUrl();

  setupQuiz({ store, closeDetail });
  setupReactions();
  setupTimeline({
    openDetail,
    focusCell: (z) => table.focusCell(z),
    mobileQuery
  });
  setupTeacher();
  setupUpdates();
  setupServiceWorker();
}

if (typeof document !== 'undefined') {
  boot();
}
