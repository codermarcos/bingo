import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../../src/App.tsx';
import { readPhoto } from '../../../src/reader/photo.ts';
import { SAMPLE_NUMBERS } from '../../support/cards.ts';

const speaker = vi.hoisted(() => ({
  speak: vi.fn<(ball: number) => Promise<string>>(),
  stop: vi.fn<() => void>(),
}));
vi.mock('../../../src/audio/speaker.ts', () => ({ createSpeaker: () => speaker }));
vi.mock('../../../src/reader/photo.ts', () => ({ readPhoto: vi.fn<typeof readPhoto>() }));

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const card = { id: 'a', name: '421', numbers: SAMPLE_NUMBERS };

function saveGame(drawn: number[], cards: unknown[] = [], rule = 'line') {
  localStorage.setItem('sorteador-de-bingo:sorteio', JSON.stringify(drawn));
  localStorage.setItem('sorteador-de-bingo:cartelas', JSON.stringify({ cards, drafts: [], rule }));
}

/** Faz o sorteio sair em ordem: sempre a menor bola que ainda não saiu. */
function drawInOrder() {
  vi.spyOn(crypto, 'getRandomValues').mockImplementation((values) => values);
}

beforeEach(() => {
  speaker.speak.mockReset().mockResolvedValue('played');
  speaker.stop.mockReset();
});

describe('sorteio', () => {
  it('sorteia, marca no painel e lê a bola em voz alta', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(button('Sortear'));
    const [ball] = speaker.speak.mock.calls[0];
    expect(screen.getByText('1 sorteado, faltam 74')).toBeDefined();
    expect(button(new RegExp(` ${ball}, sorteado`))).toBeDefined();
  });

  it('lê qualquer número tocado, sem marcar', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(button('G 58, não sorteado'));
    expect(speaker.speak).toHaveBeenCalledWith(58);
    expect(screen.getByText('Inicie o sorteio')).toBeDefined();
  });

  it('desfaz a última e continua o jogo salvo', async () => {
    saveGame([7, 22]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(button('Repetir I 22'));
    expect(speaker.speak).toHaveBeenCalledWith(22);
    await user.click(button('Desfazer'));
    expect(button('Repetir B 7')).toBeDefined();
  });

  it('só reinicia depois de confirmar', async () => {
    saveGame([7]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(button('Reiniciar'));
    expect(button('Repetir B 7')).toBeDefined();
    await user.click(button('Confirmar?'));
    expect(screen.getByText('Inicie o sorteio')).toBeDefined();
  });

  it.each([
    ['com bolas sorteadas', [7]],
    ['antes da primeira bola', []],
  ])('reiniciar apaga as cartelas %s', async (_, drawn) => {
    saveGame(drawn, [card]);
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await user.click(button('Reiniciar'));
    expect(button('Cartelas (1)')).toBeDefined();
    await user.click(button('Confirmar?'));
    expect(button('Cartelas')).toBeDefined();
    expect(button('Reiniciar')).toHaveProperty('disabled', true);
    unmount();
    render(<App />);
    expect(button('Cartelas')).toBeDefined();
  });

  it('avisa quando sorteia sem som e repete a bola ao ligar', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(button('Com som'));
    await user.click(button('Sortear'));
    expect(speaker.speak).not.toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toContain('som está desligado');
    await user.click(button('Sem som'));
    expect(speaker.speak).toHaveBeenCalledOnce();
  });

  it('avisa quando o navegador bloqueia o som', async () => {
    speaker.speak.mockResolvedValue('blocked');
    const user = userEvent.setup();
    render(<App />);
    await user.click(button('Sortear'));
    expect(await screen.findByText(/bloqueou o som/)).toBeDefined();
  });

  it('para quando saem as 75 bolas', () => {
    saveGame(Array.from({ length: 75 }, (_, i) => i + 1));
    render(<App />);
    expect(screen.getByText('Todos os 75 saíram')).toBeDefined();
    expect(button('Sortear')).toHaveProperty('disabled', true);
  });
});

describe('cartelas', () => {
  it('avisa quem fez quina e abre as cartelas', async () => {
    saveGame([36, 32, 42, 35], [card]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(button('421 fez uma quina!'));
    expect(within(screen.getByRole('article', { name: '421' })).getByText('Quina!')).toBeDefined();
  });

  it('o aviso da quina na diagonal some no sorteio seguinte', async () => {
    drawInOrder();
    saveGame([30, 54, 71, 1, 2, 3, 4], [{ ...card, name: 'Marcos' }]);
    const user = userEvent.setup();
    render(<App />);
    expect(button('Falta 1 para: Marcos')).toBeDefined();
    await user.click(button('Sortear'));
    expect(button('Repetir B 5')).toBeDefined();
    expect(button('Marcos fez uma quina!')).toBeDefined();
    await user.click(button('Sortear'));
    expect(button('Repetir B 6')).toBeDefined();
    expect(screen.queryByRole('button', { name: /Marcos/ })).toBeNull();
    await user.click(button('Desfazer'));
    expect(button('Marcos fez uma quina!')).toBeDefined();
  });

  it('o aviso da cartela cheia continua no sorteio seguinte', async () => {
    saveGame(
      SAMPLE_NUMBERS.filter((number) => number !== null),
      [card, { ...card, id: 'b', name: 'Ana' }],
      'full',
    );
    const user = userEvent.setup();
    render(<App />);
    await user.click(button('Sortear'));
    await user.click(button('421 e Ana fizeram cartela cheia!'));
    expect(screen.getAllByText('Cartela cheia!')).toHaveLength(2);
  });

  it('resume a lista quando muita gente empata', () => {
    const cards = Array.from({ length: 6 }, (_, i) => ({ ...card, id: `${i}`, name: `P${i}` }));
    saveGame([36], cards);
    render(<App />);
    expect(button('Faltam 3 para: P0, P1, P2, P3 e mais 2')).toBeDefined();
  });

  it('aceita uma cartela digitada e aponta o que falta', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(button('Cartelas'));
    await user.click(button('Digitar'));
    await user.click(button('Salvar cartela'));
    expect(screen.getByRole('alert').textContent).toContain('Corrija as 24 casas');
    const inputs = screen.getAllByRole('textbox', { name: /linha/ });
    const numbers = SAMPLE_NUMBERS.filter((number) => number !== null);
    for (const [i, input] of inputs.entries()) await user.type(input, String(numbers[i]));
    await user.type(screen.getByLabelText('Série ou nome de quem joga'), 'Ana');
    await user.click(button('Salvar cartela'));
    expect(screen.getByRole('article', { name: 'Ana' })).toBeDefined();
    expect(button('Cartelas (1)')).toBeDefined();
  });

  it('muda a regra, edita e exclui', async () => {
    saveGame([], [card]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(button('Cartelas (1)'));
    expect(screen.getByText('Faltam 4')).toBeDefined();
    await user.selectOptions(screen.getByRole('combobox'), 'Cartela cheia');
    expect(screen.getByText('Faltam 24')).toBeDefined();
    await user.click(button('Editar'));
    await user.click(button('Descartar'));
    await user.click(button('Excluir'));
    await user.click(button('Confirmar?'));
    expect(screen.queryByRole('article')).toBeNull();
  });
});

describe('foto da cartela', () => {
  const photo = () => new File(['x'], 'cartela.jpg', { type: 'image/jpeg' });

  beforeEach(() => {
    URL.createObjectURL = () => 'blob:foto';
    URL.revokeObjectURL = () => undefined;
    HTMLImageElement.prototype.decode = () => Promise.resolve();
  });

  it('mostra as casas duvidosas para conferir', async () => {
    const uncertain = SAMPLE_NUMBERS.map((_, cell) => cell === 3);
    vi.mocked(readPhoto).mockReturnValue([{ numbers: SAMPLE_NUMBERS, uncertain, series: '421', preview: 'data:,' }]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(button('Cartelas'));
    await user.upload(screen.getByTestId('galeria'), photo());
    expect(await screen.findByText(/confira a casa em amarelo/)).toBeDefined();
    expect(screen.getByLabelText('G, linha 1').getAttribute('aria-invalid')).toBe('true');
    await user.click(button('Salvar cartela'));
    expect(screen.getByRole('article', { name: '421' })).toBeDefined();
  });

  it('explica quando não acha a cartela', async () => {
    vi.mocked(readPhoto).mockReturnValue([]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(button('Cartelas'));
    await user.upload(screen.getByTestId('galeria'), [photo(), photo()]);
    expect(await screen.findByText(/Não achei a cartela em 2 fotos/)).toBeDefined();
  });
});
