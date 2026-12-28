/** Ficam fora do HTML porque o arquivo baixado não pode apontar para outros arquivos. */
const SITE_LINKS = [
  { rel: 'manifest', href: 'manifest.webmanifest' },
  { rel: 'icon', type: 'image/png', href: 'icone-192.png' },
  { rel: 'apple-touch-icon', href: 'icone-192.png' },
];

/**
 * Deixa o site instalável e disponível sem internet. O arquivo baixado já funciona
 * offline sozinho, e o navegador não aceita service worker fora de um servidor.
 */
export async function enableOffline(): Promise<void> {
  if (!location.protocol.startsWith('http') || !('serviceWorker' in navigator)) return;
  document.head.append(...SITE_LINKS.map((attributes) => Object.assign(document.createElement('link'), attributes)));
  try {
    await navigator.serviceWorker.register('sw.js');
  } catch {
    // Navegação privada pode recusar. O app continua funcionando com internet.
  }
}
