import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { usePersistentReducer } from '../../../src/shared/usePersistentReducer.ts';

const OPTIONS = {
  key: 'contador',
  initial: 0,
  parse: (saved: unknown) => (typeof saved === 'number' ? saved : null),
};
const useCounter = () => usePersistentReducer((count: number, step: number) => count + step, OPTIONS);

describe('usePersistentReducer', () => {
  it('guarda cada mudança e volta de onde parou', () => {
    const first = renderHook(useCounter);
    act(() => {
      first.result.current[1](5);
    });
    first.unmount();
    expect(renderHook(useCounter).result.current[0]).toBe(5);
  });

  it.each(['{quebrado', '"texto"'])('começa do zero quando o salvo é %s', (saved) => {
    localStorage.setItem(OPTIONS.key, saved);
    expect(renderHook(useCounter).result.current[0]).toBe(0);
  });

  it('continua funcionando e avisa quando não consegue salvar', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('cheio', 'QuotaExceededError');
    });
    const { result } = renderHook(useCounter);
    expect(result.current[2]).toBe(false);
  });
});
