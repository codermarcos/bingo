import { dataUrlToBytes } from '../shared/dataUrl.ts';

type SpeechResult = 'played' | 'interrupted' | 'blocked';

export interface Speaker {
  speak: (ball: number) => Promise<SpeechResult>;
  stop: () => void;
}

const RESUME_TIMEOUT_MS = 500;

const timeout = (ms: number) =>
  new Promise<never>((_, reject) => {
    setTimeout(() => {
      reject(new Error('O áudio não iniciou a tempo.'));
    }, ms);
  });

const isInterruption = (error: unknown) => error instanceof DOMException && error.name === 'AbortError';

/**
 * Lê as bolas em voz alta. Usa o Web Audio e, se ele não rodar, o elemento de
 * áudio comum: alguns navegadores bloqueiam um dos dois em arquivos locais.
 */
export function createSpeaker(voices: ReadonlyMap<number, string>): Speaker {
  const decoded = new Map<number, AudioBuffer>();
  let context: AudioContext | undefined;
  let source: AudioBufferSourceNode | undefined;
  let element: HTMLAudioElement | undefined;
  let turn = 0;

  const startContext = async () => {
    context ??= new AudioContext();
    if (context.state !== 'running') await Promise.race([context.resume(), timeout(RESUME_TIMEOUT_MS)]);
    return context;
  };

  const decode = async (audio: AudioContext, ball: number, url: string) => {
    const buffer = decoded.get(ball) ?? (await audio.decodeAudioData(dataUrlToBytes(url).buffer));
    decoded.set(ball, buffer);
    return buffer;
  };

  const playWithWebAudio = async (ball: number, url: string, isCurrent: () => boolean) => {
    const audio = await startContext();
    const buffer = await decode(audio, ball, url);
    if (!isCurrent()) return;
    source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(audio.destination);
    source.start();
  };

  const playWithElement = async (url: string): Promise<SpeechResult> => {
    element ??= new Audio();
    element.src = url;
    try {
      await element.play();
      return 'played';
    } catch (error) {
      return isInterruption(error) ? 'interrupted' : 'blocked';
    }
  };

  const stop = () => {
    turn++;
    source?.stop();
    source = undefined;
    element?.pause();
  };

  const speak = async (ball: number): Promise<SpeechResult> => {
    stop();
    const mine = turn;
    const isCurrent = () => mine === turn;
    const url = voices.get(ball);
    if (!url) return 'blocked';
    try {
      await playWithWebAudio(ball, url, isCurrent);
      return isCurrent() ? 'played' : 'interrupted';
    } catch {
      return isCurrent() ? playWithElement(url) : 'interrupted';
    }
  };

  return { speak, stop };
}
