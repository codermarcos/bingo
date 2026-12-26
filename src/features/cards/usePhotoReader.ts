import { useState } from 'react';
import { readPhoto } from '../../reader/photo.ts';
import { newId } from '../../shared/newId.ts';
import type { Draft } from './cardsState.ts';

const nextPaint = () => new Promise((resolve) => setTimeout(resolve, 50));

async function readFile(file: File): Promise<Draft[]> {
  const url = URL.createObjectURL(file);
  try {
    const photo = new Image();
    photo.src = url;
    await photo.decode();
    return readPhoto(photo).map(({ numbers, uncertain, series, preview }) => ({
      id: newId(),
      name: series,
      numbers,
      uncertain: uncertain.flatMap((isUncertain, cell) => (isUncertain ? [cell] : [])),
      preview,
    }));
  } catch {
    return []; // Arquivo corrompido ou formato que o navegador não abre.
  } finally {
    URL.revokeObjectURL(url);
  }
}

const progress = (index: number, total: number) =>
  total > 1 ? `Lendo foto ${index + 1} de ${total}...` : 'Lendo a cartela...';

const failure = (count: number) =>
  `Não achei a cartela em ${count > 1 ? `${count} fotos` : 'uma foto'}. ` +
  'Tente de frente, com boa luz e a grade 5 por 5 inteira.';

/** Lê as fotos uma a uma e entrega todas as cartelas encontradas. */
export function usePhotoReader(onRead: (drafts: Draft[]) => void) {
  const [message, setMessage] = useState('');
  const [isReading, setIsReading] = useState(false);

  const read = async (files: readonly File[]) => {
    setIsReading(true);
    const results: Draft[][] = [];
    for (const [index, file] of files.entries()) {
      setMessage(progress(index, files.length));
      // Uma por vez, de propósito: a leitura ocupa a tela, e cada foto grande gasta muita memória.
      // oxlint-disable-next-line no-await-in-loop
      await nextPaint();
      // oxlint-disable-next-line no-await-in-loop
      results.push(await readFile(file));
    }
    const failures = results.filter((drafts) => drafts.length === 0).length;
    setMessage(failures > 0 ? failure(failures) : '');
    setIsReading(false);
    onRead(results.flat());
  };

  return { read, message, isReading };
}
