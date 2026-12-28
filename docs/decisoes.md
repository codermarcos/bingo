# Decisões

O motivo de cada escolha importante e o que ela custa.

## Um único arquivo HTML

**Por quê:** o app precisa funcionar sem internet, e um arquivo se passa por mensagem ou cabo e abre com um toque.

**Custo:** as vozes e os pesos viram texto, cerca de um terço maior que o arquivo original. O mesmo arquivo é publicado como site, com um service worker pequeno, para quem prefere abrir por link.

## Texto para buscadores fora do React

**Por quê:** o jogo quase não tem texto, e nem todo buscador roda JavaScript. A explicação fica no [`index.html`](../index.html), abaixo do jogo, e o build põe o código no fim do arquivo para o texto vir primeiro.

**Custo:** a página ganha rolagem. No app instalado o texto não aparece. O endereço do site se repete no `index.html`, no `robots.txt` e no `sitemap.xml`, e um teste confere se todos combinam.

## Leitor próprio, sem Tesseract

**Por quê:** a cartela tem formato fixo, e só importam dez dígitos. Uma rede de 56 KB com as regras do bingo resolve, enquanto um OCR geral pesa vários megabytes e não conhece as colunas.

**Custo:** ele só lê cartelas 5x5 de 75 bolas, e o treino é nosso para manter.

## Conferência obrigatória

**Por quê:** um número errado muda quem ganha. A leitura sempre passa por uma pessoa, com a foto alinhada ao lado.

**Custo:** um toque a mais por cartela.

## Vozes gravadas

**Por quê:** a síntese de voz do navegador falta em alguns aparelhos e varia entre eles. A gravação soa igual em todos.

**Custo:** cerca de 850 KB do arquivo final.

## Oxlint no lugar do ESLint

**Por quê:** o projeto usa o TypeScript 7, e o `typescript-eslint` disponível na criação só aceitava versões anteriores à 6.1. O Oxlint entende os tipos do compilador novo e já traz as regras de complexidade, React e acessibilidade.

**Custo:** o conjunto de plugins é menor. A duplicação fica com o jscpd, e o código morto com o Knip.

## Leitura na thread principal

**Por quê:** a leitura leva poucos segundos, e um Web Worker em página aberta do disco é mais um ponto que o navegador pode bloquear.

**Custo:** a tela não responde durante a leitura. Se isso incomodar com fotos maiores, `readCards` já não depende do DOM e pode ir para um worker.
