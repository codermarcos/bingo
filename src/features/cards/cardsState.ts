import {
  type Card,
  type CardNumbers,
  CELL_COUNT,
  emptyNumbers,
  FREE_CELL,
  invalidCells,
  sameNumbers,
  WIN_RULES,
  type WinRule,
} from '../../domain/card.ts';
import { isBall } from '../../domain/bingo.ts';

/** Cartela lida ou digitada, esperando alguém conferir. */
export interface Draft {
  id: string;
  name: string;
  numbers: CardNumbers;
  /** Casas que o leitor não reconheceu com certeza. */
  uncertain: number[];
  preview?: string;
  isTyped?: boolean;
}

export interface CardsState {
  cards: Card[];
  drafts: Draft[];
  rule: WinRule;
}

export type CardsAction =
  | { type: 'queue'; drafts: Draft[] }
  | { type: 'edit'; id: string }
  | { type: 'setNumber'; cell: number; number: number | null }
  | { type: 'setName'; name: string }
  | { type: 'save' }
  | { type: 'discard' }
  | { type: 'remove'; id: string }
  | { type: 'clear' }
  | { type: 'setRule'; rule: WinRule };

export const initialCards: CardsState = { cards: [], drafts: [], rule: 'line' };

export const typedDraft = (id: string): Draft => ({
  id,
  name: '',
  numbers: emptyNumbers(),
  uncertain: [],
  isTyped: true,
});

const updateDraft = (state: CardsState, change: (draft: Draft) => Partial<Draft>): CardsState => ({
  ...state,
  drafts: state.drafts.map((draft, i) => (i === 0 ? { ...draft, ...change(draft) } : draft)),
});

function saveDraft(state: CardsState): CardsState {
  const [draft, ...drafts] = state.drafts;
  if (!draft || invalidCells(draft.numbers).length > 0) return state;
  const card = {
    id: draft.id,
    name: draft.name.trim() || `Cartela ${state.cards.length + 1}`,
    numbers: draft.numbers,
  };
  // Fotografar a mesma cartela de novo atualiza a que já existe, em vez de duplicar.
  const existing = state.cards.findIndex(({ id, numbers }) => id === card.id || sameNumbers(numbers, card.numbers));
  const cards = existing < 0 ? [...state.cards, card] : state.cards.with(existing, card);
  return { ...state, cards, drafts };
}

function editCard(state: CardsState, id: string): CardsState {
  const card = state.cards.find((candidate) => candidate.id === id);
  return card ? { ...state, drafts: [{ ...card, uncertain: [] }, ...state.drafts] } : state;
}

export function cardsReducer(state: CardsState, action: CardsAction): CardsState {
  switch (action.type) {
    case 'queue':
      return { ...state, drafts: [...state.drafts, ...action.drafts] };
    case 'edit':
      return editCard(state, action.id);
    case 'setNumber':
      return updateDraft(state, ({ numbers, uncertain }) => ({
        numbers: numbers.map((number, cell) => (cell === action.cell ? action.number : number)),
        uncertain: uncertain.filter((cell) => cell !== action.cell),
      }));
    case 'setName':
      return updateDraft(state, () => ({ name: action.name }));
    case 'save':
      return saveDraft(state);
    case 'discard':
      return { ...state, drafts: state.drafts.slice(1) };
    case 'remove':
      return { ...state, cards: state.cards.filter(({ id }) => id !== action.id) };
    case 'clear':
      return { ...state, cards: [], drafts: [] };
    case 'setRule':
      return { ...state, rule: action.rule };
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const isNamed = (value: unknown): value is Record<string, unknown> & { id: string; name: string } =>
  isRecord(value) && typeof value.id === 'string' && typeof value.name === 'string';

const isNumbers = (value: unknown): value is CardNumbers =>
  Array.isArray(value) &&
  value.length === CELL_COUNT &&
  value.every((number: unknown, cell) => number === null || (cell !== FREE_CELL && isBall(number)));

function parseCard(value: unknown): Card[] {
  if (!isNamed(value) || !isNumbers(value.numbers) || invalidCells(value.numbers).length > 0) return [];
  return [{ id: value.id, name: value.name, numbers: value.numbers }];
}

function parseDraft(value: unknown): Draft[] {
  if (!isNamed(value) || !isNumbers(value.numbers) || !Array.isArray(value.uncertain)) return [];
  const { id, name, numbers, preview } = value;
  const draft: Draft = { id, name, numbers, uncertain: value.uncertain.filter(Number.isInteger) };
  if (typeof preview === 'string') draft.preview = preview;
  if (value.isTyped === true) draft.isTyped = true;
  return [draft];
}

/** Recupera o que estava salvo, ignorando só os itens estragados. */
export function parseCards(saved: unknown): CardsState | null {
  if (!isRecord(saved) || !Array.isArray(saved.cards) || !Array.isArray(saved.drafts)) return null;
  return {
    cards: saved.cards.flatMap(parseCard),
    drafts: saved.drafts.flatMap(parseDraft),
    rule: WIN_RULES.find((rule) => rule === saved.rule) ?? initialCards.rule,
  };
}
