const files = import.meta.glob<string>('./voices/*.mp3', { eager: true, import: 'default', query: '?inline' });

/** Gravação de cada bola, como data URL embutida na página. */
export const voices: ReadonlyMap<number, string> = new Map(
  Object.entries(files).map(([path, url]) => [Number.parseInt(path.split('/').at(-1) ?? '', 10), url]),
);
