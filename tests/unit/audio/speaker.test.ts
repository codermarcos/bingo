import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSpeaker } from '../../../src/audio/speaker.ts';
import { voices } from '../../../src/audio/voices.ts';

const start = vi.fn<() => void>();
const stop = vi.fn<() => void>();
const play = vi.fn<() => Promise<void>>();

function stubAudio(state: AudioContextState, resume: () => Promise<void> = () => Promise.resolve()) {
  const source = { buffer: null, connect: () => undefined, start, stop };
  class FakeAudioContext {
    state = state;
    destination = {};
    resume = resume;
    decodeAudioData = () => Promise.resolve({});
    createBufferSource = () => source;
  }
  vi.stubGlobal('AudioContext', FakeAudioContext);
}

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue();
  play.mockReset().mockResolvedValue();
  start.mockReset();
  stop.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('vozes', () => {
  it('tem uma gravação para cada bola', () => {
    expect([...voices.keys()].toSorted((a, b) => a - b)).toEqual(Array.from({ length: 75 }, (_, i) => i + 1));
  });
});

describe('createSpeaker', () => {
  it('toca pelo Web Audio quando ele funciona', async () => {
    stubAudio('running');
    await expect(createSpeaker(voices).speak(7)).resolves.toBe('played');
    expect(start).toHaveBeenCalledOnce();
    expect(play).not.toHaveBeenCalled();
  });

  it('usa o elemento de áudio quando o Web Audio não inicia', async () => {
    vi.useFakeTimers();
    stubAudio('suspended', () => Promise.withResolvers<void>().promise);
    const result = createSpeaker(voices).speak(7);
    await vi.advanceTimersByTimeAsync(600);
    await expect(result).resolves.toBe('played');
    expect(play).toHaveBeenCalledOnce();
  });

  it('avisa quando os dois caminhos estão bloqueados', async () => {
    vi.stubGlobal('AudioContext', undefined);
    play.mockRejectedValue(new DOMException('bloqueado', 'NotAllowedError'));
    await expect(createSpeaker(voices).speak(7)).resolves.toBe('blocked');
  });

  it('uma bola nova interrompe a anterior', async () => {
    stubAudio('running');
    const speaker = createSpeaker(voices);
    const first = speaker.speak(7);
    const second = speaker.speak(8);
    await expect(first).resolves.toBe('interrupted');
    await expect(second).resolves.toBe('played');
    expect(start).toHaveBeenCalledOnce();
    speaker.stop();
    expect(stop).toHaveBeenCalledOnce();
  });

  it('não toca uma bola sem gravação', async () => {
    await expect(createSpeaker(new Map()).speak(7)).resolves.toBe('blocked');
  });
});
