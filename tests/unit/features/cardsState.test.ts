import { describe, expect, it } from 'vitest';
import {
  cardsReducer,
  type CardsState,
  type Draft,
  initialCards,
  parseCards,
  typedDraft,
} from '../../../src/features/cards/cardsState.ts';
import { SAMPLE_NUMBERS } from '../../support/cards.ts';

const draft: Draft = { id: 'a', name: '421', numbers: SAMPLE_NUMBERS, uncertain: [3] };
const queued: CardsState = { ...initialCards, drafts: [draft] };
const saved = cardsReducer(queued, { type: 'save' });

describe('cardsReducer', () => {
  it('salva a cartela conferida e tira da fila', () => {
    expect(saved.cards).toEqual([{ id: 'a', name: '421', numbers: SAMPLE_NUMBERS }]);
    expect(saved.drafts).toEqual([]);
  });

  it('não salva cartela com casa inválida', () => {
    const broken = cardsReducer(queued, { type: 'setNumber', cell: 0, number: null });
    expect(cardsReducer(broken, { type: 'save' })).toBe(broken);
  });

  it('dá um nome quando ninguém preencheu', () => {
    const unnamed = cardsReducer(queued, { type: 'setName', name: '  ' });
    expect(cardsReducer(unnamed, { type: 'save' }).cards[0].name).toBe('Cartela 1');
  });

  it('tira a dúvida da casa corrigida', () => {
    const fixed = cardsReducer(queued, { type: 'setNumber', cell: 3, number: 56 });
    expect(fixed.drafts[0].numbers[3]).toBe(56);
    expect(fixed.drafts[0].uncertain).toEqual([]);
  });

  it('atualiza em vez de duplicar a mesma cartela', () => {
    const again = cardsReducer(saved, { type: 'queue', drafts: [{ ...draft, id: 'b', name: 'Ana' }] });
    expect(cardsReducer(again, { type: 'save' }).cards.map(({ name }) => name)).toEqual(['Ana']);
  });

  it('edita, descarta e exclui', () => {
    const editing = cardsReducer(saved, { type: 'edit', id: 'a' });
    expect(editing.drafts[0].name).toBe('421');
    expect(cardsReducer(editing, { type: 'discard' })).toEqual(saved);
    expect(cardsReducer(saved, { type: 'edit', id: 'não existe' })).toBe(saved);
    expect(cardsReducer(saved, { type: 'remove', id: 'a' }).cards).toEqual([]);
  });

  it('apaga as cartelas e a fila, mas mantém a regra', () => {
    const playing: CardsState = { ...saved, drafts: [draft], rule: 'full' };
    expect(cardsReducer(playing, { type: 'clear' })).toEqual({ cards: [], drafts: [], rule: 'full' });
  });

  it('troca a regra', () => {
    expect(cardsReducer(initialCards, { type: 'setRule', rule: 'full' }).rule).toBe('full');
  });
});

describe('parseCards', () => {
  it('recupera exatamente o que foi salvo', () => {
    const state = { ...saved, drafts: [{ ...draft, preview: 'data:,' }, typedDraft('t')], rule: 'full' as const };
    expect(parseCards(JSON.parse(JSON.stringify(state)))).toEqual(state);
  });

  it('ignora só os itens estragados', () => {
    const state = { cards: [saved.cards[0], { id: 1 }, null], drafts: ['x', { ...draft, numbers: [1] }], rule: 'nada' };
    expect(parseCards(state)).toEqual({ ...saved, rule: 'line' });
  });

  it('troca a antiga regra da diagonal pela quina, que já inclui as diagonais', () => {
    expect(parseCards({ ...saved, rule: 'diagonal' })).toEqual({ ...saved, rule: 'line' });
  });

  it.each([null, 'texto', {}, { cards: [] }])('descarta %j', (value) => {
    expect(parseCards(value)).toBeNull();
  });
});
