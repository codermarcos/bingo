import { afterEach, describe, expect, it, vi } from 'vitest';
import { enableOffline } from '../../src/offline.ts';

const register = vi.fn<(path: string) => Promise<void>>();
const manifest = () => document.querySelector('link[rel="manifest"]');

afterEach(() => {
  for (const link of document.querySelectorAll('link')) link.remove();
  register.mockReset();
  vi.unstubAllGlobals();
});

function openAt(protocol: string) {
  vi.stubGlobal('location', { protocol });
  vi.stubGlobal('navigator', { serviceWorker: { register } });
}

describe('enableOffline', () => {
  it('prepara o site publicado', async () => {
    openAt('https:');
    await enableOffline();
    expect(register).toHaveBeenCalledWith('sw.js');
    expect(manifest()?.getAttribute('href')).toBe('manifest.webmanifest');
    expect(document.querySelector('link[rel="icon"]')?.getAttribute('href')).toBe('icone-192.png');
  });

  it('não faz nada no arquivo aberto do disco', async () => {
    openAt('file:');
    await enableOffline();
    expect(register).not.toHaveBeenCalled();
    expect(manifest()).toBeNull();
  });

  it('segue em frente quando o navegador recusa', async () => {
    openAt('https:');
    register.mockRejectedValue(new DOMException('recusado', 'SecurityError'));
    await expect(enableOffline()).resolves.toBeUndefined();
  });
});
