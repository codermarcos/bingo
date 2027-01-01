import { useState } from 'react';
import styles from './App.module.css';
import { standingOf } from './domain/card.ts';
import { cardsReducer, initialCards, parseCards } from './features/cards/cardsState.ts';
import { CardsScreen } from './features/cards/CardsScreen.tsx';
import { DrawScreen } from './features/draw/DrawScreen.tsx';
import { useDraw } from './features/draw/useDraw.ts';
import { useSpeech } from './features/draw/useSpeech.ts';
import { ConfirmButton } from './shared/ConfirmButton.tsx';
import { usePersistentReducer } from './shared/usePersistentReducer.ts';

type Screen = 'draw' | 'cards';

const CARDS_STORAGE = { key: 'sorteador-de-bingo:cartelas', initial: initialCards, parse: parseCards };

export function App() {
  const [screen, setScreen] = useState<Screen>('draw');
  const [cards, dispatchCards, isSaved] = usePersistentReducer(cardsReducer, CARDS_STORAGE);
  const { drawn, draw, undo, reset } = useDraw();
  const speech = useSpeech();

  const openScreen = (next: Screen) => () => {
    setScreen(next);
  };
  const silently = (change: () => void) => () => {
    speech.stop();
    change();
  };

  return (
    <main className={styles.app}>
      <h1 className="visually-hidden">Sorteador de bingo</h1>
      <nav className={styles.header} aria-label="Principal">
        <button type="button" aria-current={screen === 'draw' ? 'page' : undefined} onClick={openScreen('draw')}>
          Sorteio
        </button>
        <button type="button" aria-current={screen === 'cards' ? 'page' : undefined} onClick={openScreen('cards')}>
          {cards.cards.length > 0 ? `Cartelas (${cards.cards.length})` : 'Cartelas'}
        </button>
        {screen === 'draw' && (
          <>
            <button
              type="button"
              data-muted={!speech.isOn}
              onClick={() => {
                speech.toggle(drawn.at(-1));
              }}
            >
              {speech.isOn ? 'Com som' : 'Sem som'}
            </button>
            <ConfirmButton
              label="Reiniciar"
              disabled={drawn.length === 0 && cards.cards.length === 0}
              onConfirm={silently(() => {
                reset();
                dispatchCards({ type: 'clear' });
              })}
            />
          </>
        )}
      </nav>
      {screen === 'draw' ? (
        <DrawScreen
          drawn={drawn}
          standing={standingOf(cards.cards, drawn, cards.rule)}
          message={speech.message}
          onDraw={() => {
            speech.announce(draw());
          }}
          onUndo={silently(undo)}
          onSpeak={speech.speak}
          onOpenCards={openScreen('cards')}
        />
      ) : (
        <CardsScreen state={cards} drawn={drawn} isSaved={isSaved} dispatch={dispatchCards} />
      )}
    </main>
  );
}
