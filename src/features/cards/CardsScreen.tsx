import { WIN_RULES, type WinRule } from '../../domain/card.ts';
import { newId } from '../../shared/newId.ts';
import { CardList } from './CardList.tsx';
import { CardReview } from './CardReview.tsx';
import styles from './CardsScreen.module.css';
import { type CardsAction, type CardsState, typedDraft } from './cardsState.ts';
import { PhotoButtons } from './PhotoButtons.tsx';
import { usePhotoReader } from './usePhotoReader.ts';

const RULE_NAMES: Record<WinRule, string> = {
  line: 'Linha ou coluna',
  diagonal: 'Linha, coluna ou diagonal',
  full: 'Cartela cheia',
};

interface Props {
  state: CardsState;
  drawn: readonly number[];
  isSaved: boolean;
  dispatch: (action: CardsAction) => void;
}

export function CardsScreen({ state, drawn, isSaved, dispatch }: Props) {
  const { cards, drafts, rule } = state;
  const { read, message, isReading } = usePhotoReader((found) => {
    dispatch({ type: 'queue', drafts: found });
  });

  if (drafts.length > 0) {
    return (
      <section className={styles.screen} aria-label="Cartelas">
        <CardReview key={drafts[0].id} draft={drafts[0]} waiting={drafts.length - 1} dispatch={dispatch} />
      </section>
    );
  }

  return (
    <section className={styles.screen} aria-label="Cartelas">
      <PhotoButtons
        disabled={isReading}
        onPhotos={(files) => {
          void read(files);
        }}
        onType={() => {
          dispatch({ type: 'queue', drafts: [typedDraft(newId())] });
        }}
      />
      <output>{message}</output>
      {!isSaved && <p role="alert">Este navegador não deixou salvar. As cartelas somem ao fechar a página.</p>}
      <label>
        Ganha quem completar
        <select
          value={rule}
          onChange={(event) => {
            const chosen = WIN_RULES.find((option) => option === event.target.value);
            if (chosen) dispatch({ type: 'setRule', rule: chosen });
          }}
        >
          {WIN_RULES.map((option) => (
            <option key={option} value={option}>
              {RULE_NAMES[option]}
            </option>
          ))}
        </select>
      </label>
      <CardList cards={cards} drawn={drawn} rule={rule} dispatch={dispatch} />
    </section>
  );
}
