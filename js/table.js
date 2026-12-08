// table.js: 주기율표 위치 계산(순수 함수)과 표·카드·범례 렌더링.

import { CATEGORIES, CATEGORY_ORDER, ELEMENTS, ELEMENT_BY_NUMBER } from '../data/elements.js';
import { categoryLabel, elementName, stateLabel, t } from './i18n.js';

const ROWS = 9;
const COLS = 18;

const SERIES = [
  { key: 'lanthanide', category: 'lanthanide', start: 57, end: 71, row: 8, placeholderRow: 6, label: '57-71' },
  { key: 'actinide', category: 'actinide', start: 89, end: 103, row: 9, placeholderRow: 7, label: '89-103' }
];

const key = (row, col) => `${row}:${col}`;

/**
 * 원소의 화면 좌표(9행 × 18열)를 계산한다.
 * f-block(57~71, 89~103)은 본 표 아래 별도 두 행에 배치한다.
 * @param {{ atomicNumber: number, group: number, period: number }} element
 * @returns {{ row: number, col: number }}
 */
export function getDisplayPosition(element) {
  const z = element.atomicNumber;
  if (z >= 57 && z <= 71) return { row: 8, col: 3 + (z - 57) };
  if (z >= 89 && z <= 103) return { row: 9, col: 3 + (z - 89) };
  return { row: element.period, col: element.group };
}

/** 전체 셀(원소 + 플레이스홀더)의 좌표 맵. 모듈 로드 시 한 번만 만든다. */
function buildLayout() {
  const map = new Map();

  for (const element of ELEMENTS) {
    const { row, col } = getDisplayPosition(element);
    map.set(key(row, col), { kind: 'element', z: element.atomicNumber, row, col });
  }

  for (const series of SERIES) {
    map.set(key(series.placeholderRow, 3), {
      kind: 'placeholder',
      series: series.key,
      category: series.category,
      label: series.label,
      row: series.placeholderRow,
      col: 3
    });
  }

  return map;
}

const LAYOUT = buildLayout();

function horizontalTarget(row, col, direction) {
  const candidates = [...LAYOUT.values()]
    .filter((cell) => cell.row === row && (direction > 0 ? cell.col > col : cell.col < col))
    .map((cell) => cell.col);

  if (candidates.length === 0) return null;
  const target = direction > 0 ? Math.min(...candidates) : Math.max(...candidates);
  return { row, col: target };
}

function nearestVertical(row, col, direction, minRow = 1, maxRow = ROWS) {
  const candidates = [...LAYOUT.values()]
    .filter((cell) => cell.col === col && cell.row >= minRow && cell.row <= maxRow
      && (direction > 0 ? cell.row > row : cell.row < row))
    .map((cell) => cell.row);

  if (candidates.length === 0) return null;
  const target = direction > 0 ? Math.min(...candidates) : Math.max(...candidates);
  return { row: target, col };
}

/**
 * 방향키·Home·End 입력에 대한 다음 셀 좌표를 계산한다.
 * f-block은 본 표와 분리되어 있으므로 명시적인 예외 규칙을 둔다.
 * @param {{ row: number, col: number }} position
 * @param {string} keyName 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight' | 'Home' | 'End'
 * @returns {{ row: number, col: number } | null} 이동할 셀이 없으면 null
 */
export function getKeyboardTarget(position, keyName) {
  const { row, col } = position;
  const current = LAYOUT.get(key(row, col));

  if (keyName === 'ArrowLeft' || keyName === 'ArrowRight') {
    return horizontalTarget(row, col, keyName === 'ArrowRight' ? 1 : -1);
  }

  if (keyName === 'Home' || keyName === 'End') {
    const cols = [...LAYOUT.values()].filter((cell) => cell.row === row).map((cell) => cell.col);
    if (cols.length === 0) return null;
    return { row, col: keyName === 'Home' ? Math.min(...cols) : Math.max(...cols) };
  }

  const direction = keyName === 'ArrowDown' ? 1 : keyName === 'ArrowUp' ? -1 : 0;
  if (direction === 0) return null;

  // 3족 자리 플레이스홀더: 아래로는 해당 계열 첫 원소로 바로 이동한다.
  if (current?.kind === 'placeholder') {
    if (direction > 0) return { row: current.row === 6 ? 8 : 9, col: 3 };
    return nearestVertical(row, col, -1, 1, current.row - 1);
  }

  // f-block 행(8·9행)
  if (row === 8) {
    if (col === 3) return direction < 0 ? { row: 6, col: 3 } : null; // La
    return direction > 0 ? { row: 9, col } : null; // Ce~Lu ↔ Th~Lr
  }
  if (row === 9) {
    if (col === 3) return direction < 0 ? { row: 7, col: 3 } : null; // Ac
    return direction < 0 ? { row: 8, col } : null; // Th~Lr ↔ Ce~Lu
  }

  // 본 표(1~7행) 안에서만 세로 이동한다. f-block으로 새지 않는다.
  return nearestVertical(row, col, direction, 1, 7);
}

/** 분류 색상 CSS 변수를 문서 루트에 주입한다. */
export function applyCategoryColors(root = document.documentElement) {
  for (const [category, { color }] of Object.entries(CATEGORIES)) {
    root.style.setProperty(`--cat-${category}`, color);
  }
}

/** 분류 범례를 렌더링한다. 색과 라벨을 항상 함께 표시한다. */
export function renderLegend(container) {
  if (!container) return;
  container.replaceChildren();

  for (const category of CATEGORY_ORDER) {
    const item = document.createElement('span');
    item.className = 'legend__item';

    const swatch = document.createElement('span');
    swatch.className = 'legend__swatch';
    swatch.style.background = `var(--cat-${category})`;
    swatch.setAttribute('aria-hidden', 'true');

    item.append(swatch, categoryLabel(category));
    container.append(item);
  }
}

/**
 * 주기율표를 마운트한다.
 * @param {HTMLElement} container
 * @param {{
 *   onSelect?: (z: number) => void,
 *   onSeriesSelect?: (series: string) => void,
 *   tooltip?: HTMLElement | null
 * }} options
 */
export function mountTable(container, { onSelect, onSeriesSelect, tooltip = null } = {}) {
  const ac = new AbortController();
  const { signal } = ac;

  // 호출자가 클래스를 미리 넣지 않아도 18열 그리드가 되도록 보장한다.
  container.classList.add('periodic-table');
  container.setAttribute('role', 'grid');
  container.replaceChildren();

  const byPosition = new Map();

  for (let row = 1; row <= ROWS; row += 1) {
    const rowEl = document.createElement('div');
    rowEl.className = 'periodic-table__row';
    rowEl.setAttribute('role', 'row');
    rowEl.setAttribute('aria-rowindex', String(row));

    for (let col = 1; col <= COLS; col += 1) {
      const cell = LAYOUT.get(key(row, col));
      if (!cell) continue;

      const el = document.createElement('div');
      el.className = 'element-cell';
      el.setAttribute('role', 'gridcell');
      el.setAttribute('aria-rowindex', String(row));
      el.setAttribute('aria-colindex', String(col));
      el.setAttribute('aria-selected', 'false');
      el.dataset.pos = key(row, col);
      el.dataset.row = String(row);
      el.dataset.col = String(col);
      el.tabIndex = -1;

      if (cell.kind === 'placeholder') {
        el.classList.add('element-cell--placeholder');
        el.dataset.series = cell.series;
        el.setAttribute('aria-label', t('table.seriesPlaceholder', { name: categoryLabel(cell.category), range: cell.label }));
        el.textContent = cell.label;
      } else {
        const element = ELEMENT_BY_NUMBER.get(cell.z);
        el.dataset.z = String(cell.z);
        el.setAttribute('aria-label', elementLabel(element));
        el.style.background = `var(--cat-${element.category})`;

        const number = document.createElement('span');
        number.className = 'element-cell__number';
        number.textContent = String(cell.z);

        const symbol = document.createElement('span');
        symbol.className = 'element-cell__symbol';
        symbol.textContent = element.symbol;

        el.append(number, symbol);
      }

      byPosition.set(key(row, col), el);
      rowEl.append(el);
    }

    container.append(rowEl);
  }

  let activeCell = byPosition.get(key(1, 1)) ?? null;
  if (activeCell) activeCell.tabIndex = 0;

  function setActive(cell) {
    if (!cell || cell === activeCell) return;
    if (activeCell) activeCell.tabIndex = -1;
    activeCell = cell;
    activeCell.tabIndex = 0;
  }

  function findCell(position) {
    return position ? byPosition.get(key(position.row, position.col)) ?? null : null;
  }

  function showTooltip(cell) {
    if (!tooltip || !cell || cell.classList.contains('element-cell--placeholder')) return;
    const element = ELEMENT_BY_NUMBER.get(Number(cell.dataset.z));
    tooltip.textContent = `${elementName(element)} (${element.symbol}) · ${categoryLabel(element.category)}`;
    tooltip.hidden = false;

    const rect = cell.getBoundingClientRect();
    const tip = tooltip.getBoundingClientRect();
    const left = Math.max(8, Math.min(rect.left + rect.width / 2 - tip.width / 2, window.innerWidth - tip.width - 8));
    let top = rect.top - tip.height - 8;
    if (top < 8) top = rect.bottom + 8;

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  }

  function hideTooltip() {
    if (tooltip) tooltip.hidden = true;
  }

  const canHover = typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches;
  const cellFromEvent = (event) => event.target.closest?.('.element-cell') ?? null;

  container.addEventListener('click', (event) => {
    const cell = cellFromEvent(event);
    if (!cell) return;

    if (cell.dataset.series) {
      onSeriesSelect?.(cell.dataset.series);
      return;
    }
    if (cell.dataset.z) onSelect?.(Number(cell.dataset.z));
  }, { signal });

  container.addEventListener('keydown', (event) => {
    const cell = cellFromEvent(event);
    if (!cell) return;

    const position = { row: Number(cell.dataset.row), col: Number(cell.dataset.col) };

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (cell.dataset.series) onSeriesSelect?.(cell.dataset.series);
      else if (cell.dataset.z) onSelect?.(Number(cell.dataset.z));
      return;
    }

    const target = getKeyboardTarget(position, event.key);
    if (!target) return;

    event.preventDefault();
    const targetCell = findCell(target);
    if (targetCell) {
      setActive(targetCell);
      targetCell.focus();
    }
  }, { signal });

  container.addEventListener('focusin', (event) => {
    const cell = cellFromEvent(event);
    if (!cell) return;
    setActive(cell);
    showTooltip(cell);
  }, { signal });

  container.addEventListener('focusout', (event) => {
    const cell = cellFromEvent(event);
    if (cell && !cell.contains(event.relatedTarget)) hideTooltip();
  }, { signal });

  if (canHover) {
    container.addEventListener('pointerover', (event) => {
      const cell = cellFromEvent(event);
      if (cell && !cell.contains(event.relatedTarget)) showTooltip(cell);
    }, { signal });

    container.addEventListener('pointerout', (event) => {
      const cell = cellFromEvent(event);
      if (cell && !cell.contains(event.relatedTarget)) hideTooltip();
    }, { signal });
  }

  return {
    select(z) {
      for (const cell of container.querySelectorAll('.element-cell[data-z]')) {
        const selected = Number(cell.dataset.z) === z;
        cell.classList.toggle('is-selected', selected);
        cell.setAttribute('aria-selected', String(selected));
      }
    },
    focusCell(z) {
      const cell = container.querySelector(`.element-cell[data-z="${z}"]`);
      if (!cell) return;
      setActive(cell);
      cell.focus();
    },
    setSearchMatches(matches) {
      for (const cell of container.querySelectorAll('.element-cell[data-z]')) {
        const isMatch = matches ? matches.has(Number(cell.dataset.z)) : false;
        cell.classList.toggle('is-match', Boolean(matches) && isMatch);
        cell.classList.toggle('is-dimmed', Boolean(matches) && !isMatch);
      }
    },
    mark(z, status) {
      const cell = container.querySelector(`.element-cell[data-z="${z}"]`);
      if (!cell) return;
      cell.classList.toggle('is-correct', status === 'correct');
      cell.classList.toggle('is-wrong', status === 'wrong');
    },
    setFavorites(favorites) {
      const set = new Set(favorites);
      for (const cell of container.querySelectorAll('.element-cell[data-z]')) {
        cell.classList.toggle('is-favorite', set.has(Number(cell.dataset.z)));
      }
    },
    setTrend(trend) {
      for (const cell of container.querySelectorAll('.element-cell[data-z]')) {
        const element = ELEMENT_BY_NUMBER.get(Number(cell.dataset.z));
        const base = elementLabel(element);

        if (!trend) {
          cell.style.background = `var(--cat-${element.category})`;
          cell.setAttribute('aria-label', base);
          continue;
        }

        const value = trend.getValue(element);
        cell.style.background = trend.getColor(element);
        cell.setAttribute('aria-label', `${base}, ${trend.label} ${trend.format(value)}`);
      }
    },
    destroy() {
      ac.abort();
      hideTooltip();
      container.replaceChildren();
    }
  };
}

/** 모바일 카드 목록을 마운트한다. */
export function mountCards(container, { onSelect } = {}) {
  const ac = new AbortController();
  const { signal } = ac;
  container.replaceChildren();

  const fragment = document.createDocumentFragment();

  for (const element of ELEMENTS) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'element-card';
    card.dataset.z = String(element.atomicNumber);
    card.setAttribute('aria-label', elementLabel(element));
    card.style.setProperty('--card-color', `var(--cat-${element.category})`);

    const number = document.createElement('span');
    number.className = 'element-card__number';
    number.textContent = String(element.atomicNumber);

    const symbol = document.createElement('span');
    symbol.className = 'element-card__symbol';
    symbol.textContent = element.symbol;

    const name = document.createElement('span');
    name.className = 'element-card__name';
    name.textContent = elementName(element);

    const meta = document.createElement('span');
    meta.className = 'element-card__meta';
    meta.textContent = `${categoryLabel(element.category)} · ${stateLabel(element.stateAtRoom)}`;

    const trend = document.createElement('span');
    trend.className = 'element-card__trend';
    trend.hidden = true;

    card.append(number, symbol, name, meta, trend);
    fragment.append(card);
  }

  container.append(fragment);

  container.addEventListener('click', (event) => {
    const card = event.target.closest?.('.element-card');
    if (card && container.contains(card)) onSelect?.(Number(card.dataset.z));
  }, { signal });

  return {
    select(z) {
      for (const card of container.querySelectorAll('.element-card')) {
        card.classList.toggle('is-selected', Number(card.dataset.z) === z);
      }
    },
    setSearchMatches(matches) {
      for (const card of container.querySelectorAll('.element-card')) {
        card.hidden = Boolean(matches) && !matches.has(Number(card.dataset.z));
      }
    },
    setFavorites(favorites) {
      const set = new Set(favorites);
      for (const card of container.querySelectorAll('.element-card')) {
        card.classList.toggle('is-favorite', set.has(Number(card.dataset.z)));
      }
    },
    setTrend(trend) {
      for (const card of container.querySelectorAll('.element-card')) {
        const element = ELEMENT_BY_NUMBER.get(Number(card.dataset.z));
        const base = elementLabel(element);
        const badge = card.querySelector('.element-card__trend');

        if (!trend) {
          card.style.setProperty('--card-color', `var(--cat-${element.category})`);
          card.setAttribute('aria-label', base);
          badge.hidden = true;
          continue;
        }

        const value = trend.getValue(element);
        card.style.setProperty('--card-color', trend.getColor(element));
        card.setAttribute('aria-label', `${base}, ${trend.label} ${trend.format(value)}`);
        badge.hidden = false;
        badge.textContent = `${trend.label} ${trend.format(value)}`;
      }
    },
    destroy() {
      ac.abort();
      container.replaceChildren();
    }
  };
}

/**
 * 인쇄용 빈칸 주기율표를 렌더링한다. 상호작용 없는 정적 표다.
 * @param {HTMLElement} container
 * @param {{ hideSymbol?: boolean, hideName?: boolean, hideNumber?: boolean, hints?: boolean }} options
 */
export function renderWorksheet(container, { hideSymbol = false, hideName = false, hideNumber = false, hints = false } = {}) {
  if (!container) return;

  container.replaceChildren();
  container.className = [
    'worksheet',
    hideSymbol ? 'worksheet--hide-symbol' : '',
    hideName ? 'worksheet--hide-name' : '',
    hideNumber ? 'worksheet--hide-number' : '',
    hints ? 'worksheet--hints' : ''
  ].filter(Boolean).join(' ');

  const cells = new Map();
  for (const element of ELEMENTS) {
    const { row, col } = getDisplayPosition(element);
    cells.set(key(row, col), { kind: 'element', element });
  }
  for (const series of SERIES) {
    cells.set(key(series.placeholderRow, 3), { kind: 'placeholder', series });
  }

  const table = document.createElement('div');
  table.className = 'periodic-table worksheet__table';
  table.setAttribute('role', 'img');
  table.setAttribute('aria-label', t('teacher.worksheetLabel'));

  for (let row = 1; row <= ROWS; row += 1) {
    const rowEl = document.createElement('div');
    rowEl.className = 'periodic-table__row';

    for (let col = 1; col <= COLS; col += 1) {
      const cell = cells.get(key(row, col));
      if (!cell) continue;

      const el = document.createElement('div');
      el.className = 'element-cell worksheet-cell';

      if (cell.kind === 'placeholder') {
        el.classList.add('element-cell--placeholder');
        el.textContent = cell.series.label;
      } else {
        const { element } = cell;
        el.dataset.z = String(element.atomicNumber);
        if (hints) el.style.setProperty('--hint-color', `var(--cat-${element.category})`);

        const number = document.createElement('span');
        number.className = 'element-cell__number';
        number.textContent = String(element.atomicNumber);

        const symbol = document.createElement('span');
        symbol.className = 'element-cell__symbol';
        symbol.textContent = element.symbol;

        const name = document.createElement('span');
        name.className = 'worksheet__name';
        name.textContent = elementName(element);

        el.append(number, symbol, name);
      }

      rowEl.append(el);
    }
    table.append(rowEl);
  }

  container.append(table);
}

/** 인쇄용 정답 목록(원자번호·기호·한국어 이름)을 렌더링한다. */
export function renderAnswerKey(container) {
  if (!container) return;
  container.replaceChildren();
  container.className = 'answer-key';

  const title = document.createElement('h2');
  title.className = 'answer-key__title';
  title.textContent = t('teacher.answerKey');

  const list = document.createElement('ol');
  list.className = 'answer-key__list';
  for (const element of ELEMENTS) {
    const place = element.category === 'lanthanide' || element.category === 'actinide'
      ? t('table.answerSeries', { series: categoryLabel(element.category), period: element.period })
      : t('table.answerPlace', { group: element.group, period: element.period });
    const item = document.createElement('li');
    item.textContent = `${element.atomicNumber} ${element.symbol} ${elementName(element)} · ${place}`;
    list.append(item);
  }

  container.append(title, list);
}

/** 셀·카드의 공통 접근성 라벨. */
export function elementLabel(element) {
  const category = categoryLabel(element.category);
  const place = element.category === 'lanthanide' || element.category === 'actinide'
    ? t('table.cellLabelSeries', { category, period: element.period })
    : t('table.cellLabel', { category, group: element.group, period: element.period });
  return t('table.cellAria', {
    name: elementName(element),
    symbol: element.symbol,
    z: element.atomicNumber,
    place
  });
}
