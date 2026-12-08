// reactions.js: 반응 데이터 조회(순수 함수).

import { REACTIONS } from '../data/reactions.js';
import { REACTIONS_EN } from '../data/reactions-en.js';
import { getLanguage } from './i18n.js';

const pairKey = (a, b) => [a, b].sort().join('-');

const BY_PAIR = new Map(
  REACTIONS
    .filter((reaction) => reaction.elements.length === 2)
    .map((reaction) => [pairKey(reaction.elements[0], reaction.elements[1]), reaction])
);

/**
 * 두 원소의 대표 반응을 찾는다. 순서는 상관없다.
 * @returns {object | null}
 */
export function findReaction(a, b) {
  if (!a || !b || a === b) return null;
  return BY_PAIR.get(pairKey(a, b)) ?? null;
}

/** 특정 원소가 들어간 반응을 최대 limit개 돌려준다. */
export function suggestReactions(symbol, limit = 3) {
  return REACTIONS.filter((reaction) => reaction.elements.includes(symbol)).slice(0, limit);
}

/** 현재 언어의 생성물 이름과 설명. */
export function reactionText(reaction) {
  if (getLanguage() === 'ko') return { product: reaction.productKo, note: reaction.noteKo };
  const english = REACTIONS_EN[reaction.equation];
  return { product: english?.product ?? reaction.productKo, note: english?.note ?? reaction.noteKo };
}
