/** `crypto.randomUUID` não existe em páginas sem HTTPS, então o identificador é gerado aqui. */
export const newId = (): string => crypto.getRandomValues(new Uint32Array(2)).join('-');
