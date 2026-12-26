import { useMemo, useState } from 'react';
import { createSpeaker } from '../../audio/speaker.ts';
import { voices } from '../../audio/voices.ts';

const BLOCKED = 'O navegador bloqueou o som aqui. Abra o arquivo direto no Chrome.';
const MUTED = 'O som está desligado. Toque em "Sem som" para ligar.';

export function useSpeech() {
  const speaker = useMemo(() => createSpeaker(voices), []);
  const [isOn, setIsOn] = useState(true);
  const [message, setMessage] = useState('');

  const play = async (ball: number) => {
    const result = await speaker.speak(ball);
    if (result !== 'interrupted') setMessage(result === 'blocked' ? BLOCKED : '');
  };
  const speak = (ball: number) => {
    void play(ball);
  };

  /** Lê a bola sorteada, ou avisa que o som está desligado. */
  const announce = (ball: number) => {
    if (isOn) speak(ball);
    else setMessage(MUTED);
  };

  /** Ao ligar, repete a última bola: serve também de teste de som. */
  const toggle = (lastBall: number | undefined) => {
    setIsOn(!isOn);
    setMessage('');
    if (isOn) speaker.stop();
    else if (lastBall !== undefined) speak(lastBall);
  };

  return { isOn, message, speak, announce, toggle, stop: speaker.stop };
}
