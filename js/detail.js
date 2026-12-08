// detail.js: 원소 상세 패널과 Bohr 모델 SVG.

import { CATEGORIES, STATE_LABELS } from '../data/elements.js';

const SUPERSCRIPTS = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const SHELL_NAMES = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];
const SHELL_RADII = [20, 34, 48, 62, 76, 90, 104];

/** '[Ar] 3d6 4s2' → '[Ar] 3d⁶ 4s²' */
export function formatElectronConfig(config) {
  return String(config).replace(/([spdf])(\d+)/g, (_, orbital, digits) => (
    orbital + [...digits].map((digit) => SUPERSCRIPTS[digit]).join('')
  ));
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * Bohr 모델을 SVG 문자열로 만든다.
 * @param {{ atomicNumber: number, nameKo: string, shells: number[] }} element
 * @param {{ animate?: boolean }} options
 * @returns {string}
 */
export function createBohrSvg(element, { animate = true } = {}) {
  const center = 120;
  const parts = [];

  const shellDescriptions = element.shells.map((count, index) => `${SHELL_NAMES[index]}껍질 ${count}개`);
  const title = `${element.nameKo}의 전자 배치: ${shellDescriptions.join(', ')}`;

  parts.push(
    `<svg class="bohr" viewBox="0 0 240 240" role="img" aria-labelledby="bohr-title-${element.atomicNumber}" focusable="false">`,
    `<title id="bohr-title-${element.atomicNumber}">${escapeXml(title)}</title>`
  );

  element.shells.forEach((count, index) => {
    const radius = SHELL_RADII[index];
    const electronRadius = count > 24 ? 2.2 : count > 16 ? 2.6 : 3;
    const duration = 20 + index * 2;
    const direction = index % 2 === 1 ? 'reverse' : 'normal';
    const style = animate ? ` style="--spin-duration:${duration}s;--spin-direction:${direction}"` : '';
    const className = animate ? 'bohr-shell' : 'bohr-shell bohr-shell--static';

    parts.push(`<g class="${className}"${style}>`);
    parts.push(`<circle class="bohr-orbit" cx="${center}" cy="${center}" r="${radius}" />`);

    for (let i = 0; i < count; i += 1) {
      const angle = (2 * Math.PI * i) / count - Math.PI / 2;
      const x = (center + radius * Math.cos(angle)).toFixed(2);
      const y = (center + radius * Math.sin(angle)).toFixed(2);
      parts.push(`<circle class="bohr-electron" cx="${x}" cy="${y}" r="${electronRadius}" />`);
    }
    parts.push('</g>');
  });

  parts.push(
    `<circle class="bohr-nucleus" cx="${center}" cy="${center}" r="14" />`,
    `<text class="bohr-nucleus-label" x="${center}" y="${center}" text-anchor="middle" dominant-baseline="central">${element.atomicNumber}</text>`,
    '</svg>'
  );

  return parts.join('');
}

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function placeLabel(element) {
  if (element.category === 'lanthanide' || element.category === 'actinide') {
    return `${CATEGORIES[element.category].label} · ${element.period}주기`;
  }
  return `${element.group}족 · ${element.period}주기 · ${element.block}구역`;
}

/**
 * 상세 패널/시트 내용을 렌더링한다. 데스크톱 패널과 모바일 시트가 같은 함수를 쓴다.
 * @param {object} element
 * @param {HTMLElement} container
 * @param {{ animate?: boolean, favorite?: boolean, compare?: boolean }} options
 */
export function renderDetail(element, container, { animate = true, favorite = false, compare = false } = {}) {
  const category = CATEGORIES[element.category];

  const root = make('div', 'detail');

  // 상단: 기호·이름·닫기
  const top = make('div', 'detail__top');
  const identity = make('div', 'detail__identity');
  identity.append(make('span', 'detail__symbol', element.symbol));

  const nameBox = make('div');
  const name = make('h2', 'detail__name', element.nameKo);
  name.append(make('span', 'detail__name-en', element.name));
  nameBox.append(name);
  nameBox.append(make('p', 'detail__meta', `${element.atomicNumber}번 · 질량 ${element.mass}${element.massIsApprox ? '*' : ''}`));
  identity.append(nameBox);

  const closeButton = make('button', 'btn btn--quiet detail__close', '닫기');
  closeButton.type = 'button';
  closeButton.dataset.action = 'close-detail';
  closeButton.setAttribute('aria-label', '상세 닫기');

  top.append(identity, closeButton);

  // 배지
  const badges = make('div', 'detail__badges');
  const categoryBadge = make('span', 'badge', category.label);
  categoryBadge.style.setProperty('--badge-color', `var(--cat-${element.category})`);
  const stateBadge = make('span', 'badge badge--plain', `${STATE_LABELS[element.stateAtRoom]}${element.statePredicted ? ' (예측)' : ''}`);
  const placeBadge = make('span', 'badge badge--plain', placeLabel(element));
  badges.append(categoryBadge, stateBadge, placeBadge);

  // 본문: Bohr + 설명
  const body = make('div', 'detail__body');

  const bohrBox = make('div', 'detail__bohr');
  const bohr = make('div', 'detail__bohr-svg');
  bohr.innerHTML = createBohrSvg(element, { animate });
  const shellText = element.shells.map((count, index) => `${SHELL_NAMES[index]} ${count}`).join(' · ');
  bohrBox.append(bohr, make('p', 'detail__shells', shellText));

  const facts = make('div', 'detail__facts');
  const configLine = make('p', 'detail__fact');
  configLine.append(make('strong', null, '전자 배치 '), make('span', 'mono', formatElectronConfig(element.electronConfig)));
  facts.append(configLine);
  facts.append(make('p', 'detail__summary', element.summaryKo));

  const discoveredLine = make('p', 'detail__fact');
  discoveredLine.append(make('strong', null, '발견 '), document.createTextNode(element.discoveredBy));
  facts.append(discoveredLine);

  const uses = make('ul', 'chips');
  uses.setAttribute('aria-label', '주요 용도');
  for (const use of element.usesKo) {
    const chip = make('li', 'chip', use);
    uses.append(chip);
  }
  facts.append(uses);

  const actions = make('div', 'detail__actions');

  const favoriteButton = make('button', 'btn btn--quiet', favorite ? '★ 즐겨찾기' : '☆ 즐겨찾기');
  favoriteButton.type = 'button';
  favoriteButton.dataset.action = 'toggle-favorite';
  favoriteButton.setAttribute('aria-pressed', String(favorite));

  const compareButton = make('button', 'btn btn--quiet', compare ? '비교에서 빼기' : '비교에 추가');
  compareButton.type = 'button';
  compareButton.dataset.action = 'toggle-compare';
  compareButton.setAttribute('aria-pressed', String(compare));

  const copyButton = make('button', 'btn btn--quiet', '링크 복사');
  copyButton.type = 'button';
  copyButton.dataset.action = 'copy-link';

  actions.append(favoriteButton, compareButton, copyButton);
  facts.append(actions);

  const toggle = make('button', 'btn btn--quiet detail__toggle', '전자 껍질 회전');
  toggle.type = 'button';
  toggle.dataset.action = 'toggle-animation';
  toggle.setAttribute('aria-pressed', String(animate));
  facts.append(toggle);

  if (element.massIsApprox) {
    facts.append(make('p', 'detail__note', '* 표시된 질량은 대표 동위원소의 질량수입니다.'));
  }
  if (element.statePredicted) {
    facts.append(make('p', 'detail__note', '상온 상태는 예측값입니다.'));
  }

  body.append(bohrBox, facts);
  root.append(top, badges, body);
  container.replaceChildren(root);
}

/** 두 원소를 나란히 비교할 속성 행을 만든다. */
export function comparisonRows(a, b) {
  const mass = (element) => `${element.mass}${element.massIsApprox ? '*' : ''}`;
  const state = (element) => `${STATE_LABELS[element.stateAtRoom]}${element.statePredicted ? ' (예측)' : ''}`;
  const shells = (element) => element.shells.map((count, index) => `${SHELL_NAMES[index]} ${count}`).join(' · ');

  const rows = [
    ['원자번호', a.atomicNumber, b.atomicNumber],
    ['기호', a.symbol, b.symbol],
    ['한국어 이름', a.nameKo, b.nameKo],
    ['영문 이름', a.name, b.name],
    ['질량', mass(a), mass(b)],
    ['분류', CATEGORIES[a.category].label, CATEGORIES[b.category].label],
    ['족·주기', placeLabel(a), placeLabel(b)],
    ['상온 상태', state(a), state(b)],
    ['전자 껍질', shells(a), shells(b)],
    ['전자 배치', formatElectronConfig(a.electronConfig), formatElectronConfig(b.electronConfig)],
    ['발견', a.discoveredBy, b.discoveredBy],
    ['주요 용도', a.usesKo.join(', '), b.usesKo.join(', ')],
    ['한 줄 설명', a.summaryKo, b.summaryKo]
  ];

  return rows.map(([label, left, right]) => ({ label, a: String(left), b: String(right) }));
}

/** 비교 대화상자 내용을 렌더링한다. */
export function renderComparison(a, b, container) {
  const root = make('div', 'compare');

  const header = make('div', 'compare__header');
  for (const element of [a, b]) {
    const box = make('div', 'compare__element');
    box.append(make('span', 'compare__symbol', element.symbol));
    box.append(make('p', 'compare__name', `${element.nameKo} (${element.name})`));
    const bohr = make('div', 'compare__bohr');
    bohr.innerHTML = createBohrSvg(element, { animate: false });
    box.append(bohr);
    header.append(box);
  }

  const table = document.createElement('table');
  table.className = 'compare__table';

  const caption = document.createElement('caption');
  caption.className = 'sr-only';
  caption.textContent = `${a.nameKo}와 ${b.nameKo} 속성 비교`;
  table.append(caption);

  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const [text, scope] of [['속성', 'col'], [a.symbol, 'col'], [b.symbol, 'col']]) {
    const th = make('th', null, text);
    th.scope = scope;
    headRow.append(th);
  }
  thead.append(headRow);

  const tbody = document.createElement('tbody');
  for (const row of comparisonRows(a, b)) {
    const tr = document.createElement('tr');
    const th = make('th', null, row.label);
    th.scope = 'row';
    tr.append(th, make('td', null, row.a), make('td', null, row.b));
    tbody.append(tr);
  }

  table.append(thead, tbody);
  root.append(header, table);
  container.replaceChildren(root);
}
