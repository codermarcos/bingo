/**
 * Deixa o site instalável e disponível sem internet. O arquivo baixado já funciona
 * offline sozinho, e o navegador não aceita service worker fora de um servidor.
 */
export async function enableOffline(): Promise<void> {
  if (!location.protocol.startsWith('http') || !('serviceWorker' in navigator)) return;
  document.head.append(
    Object.assign(document.createElement('link'), { rel: 'manifest', href: 'manifest.webmanifest' }),
  );
  try {
    await navigator.serviceWorker.register('sw.js');
  } catch {
    // Navegação privada pode recusar. O app continua funcionando com internet.
  }
}
