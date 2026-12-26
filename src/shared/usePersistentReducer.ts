import { type Dispatch, type Reducer, useEffect, useReducer, useState } from 'react';

interface Options<State> {
  key: string;
  initial: State;
  /** Valida o que estava salvo. `null` descarta e começa do estado inicial. */
  parse: (saved: unknown) => State | null;
}

function load<State>({ key, initial, parse }: Options<State>): State {
  try {
    const saved = localStorage.getItem(key);
    return (saved === null ? null : parse(JSON.parse(saved))) ?? initial;
  } catch {
    return initial;
  }
}

function save(key: string, state: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/** `useReducer` que sobrevive ao fechar a página. O terceiro valor diz se conseguiu salvar. */
export function usePersistentReducer<State, Action>(
  reducer: Reducer<State, Action>,
  options: Options<State>,
): [State, Dispatch<Action>, boolean] {
  const [state, dispatch] = useReducer(reducer, options, load);
  const [isSaved, setIsSaved] = useState(true);
  const { key } = options;
  useEffect(() => {
    // O localStorage é externo ao React: só dá para saber se gravou depois de tentar.
    // oxlint-disable-next-line react/set-state-in-effect, react/no-deriving-state-in-effects
    setIsSaved(save(key, state));
  }, [key, state]);
  return [state, dispatch, isSaved];
}
