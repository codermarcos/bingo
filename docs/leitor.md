# Leitor de cartelas

O leitor recebe uma foto e devolve os 24 números, as casas em que ficou em dúvida e a série impressa. São cerca de mil linhas de TypeScript, sem biblioteca de visão nem de IA.

|                Foto                 |             Depois de alinhar             |
| :---------------------------------: | :---------------------------------------: |
| ![Foto inclinada](imagens/foto.png) | ![Cartela alinhada](imagens/alinhada.png) |

## Passo a passo

```mermaid
flowchart TB
  foto["Foto"] --> cinza["1 · Tons de cinza<br/>photo.ts"]
  cinza --> casas["2 · Achar as casas<br/>cells.ts"]
  casas --> grade["3 · Montar a grade<br/>lattice.ts"]
  grade --> reta["4 · Corrigir a perspectiva<br/>geometry.ts"]
  reta --> tinta["5 · Separar tinta e papel<br/>ink.ts"]
  tinta --> digitos["6 · Recortar os dígitos<br/>digits.ts"]
  digitos --> rede["7 · Reconhecer<br/>network.ts"]
  rede --> regras["8 · Aplicar as regras do bingo<br/>cellReader.ts"]
  regras --> fim["24 números + dúvidas"]
```

1. **Tons de cinza.** Usa o canal mais claro de cada pixel e clareia cores vivas. Assim, marca-texto e lápis de cor somem, e a tinta preta fica.
2. **Casas.** Cada casa é uma área clara cercada por linha escura. O contraste é comparado com a vizinhança, para aguentar sombra.
3. **Grade.** A partir de uma casa, procura as vizinhas onde elas deveriam estar. Quinze casas já bastam para deduzir as outras.
4. **Perspectiva.** Cada casa é recortada e endireitada pelos próprios cantos. Se um dedo ou uma dobra a deformou, valem os cantos da grade inteira.
5. **Tinta.** Desconta a claridade do papel em volta. Uma casa metade na sombra fica igual às outras.
6. **Dígitos.** Descarta sobras da moldura, junta traços partidos e separa dígitos encostados.
7. **Rede.** Dá uma probabilidade para cada dígito de 0 a 9.
8. **Regras.** Cada coluna só aceita 15 números e nenhum se repete. A coluna é decidida em conjunto, pela combinação mais provável.

A leitura testa as quatro orientações da foto e fica com a melhor.

## Quando ele fica em dúvida

A casa aparece em amarelo se acontecer qualquer um destes casos:

- a rede leu um número e as regras do bingo levaram a outro;
- a probabilidade da melhor opção é baixa;
- a segunda opção chegou perto da primeira.

Se nada for legível, a casa fica vazia. Um erro **sem aviso** é o único que engana quem joga, por isso o limite dele nos testes é zero.

## A rede

| Camada            | Saída   |
| ----------------- | ------- |
| Entrada           | 24x24   |
| Convolução 5x5    | 8x20x20 |
| Max pool          | 8x10x10 |
| Convolução 3x3    | 16x8x8  |
| Max pool          | 16x4x4  |
| Densa             | 48      |
| Saída com softmax | 10      |

São 14.202 pesos, em um arquivo de 56 KB. No treino, ela acertou 99,7% dos dígitos em cinco famílias de fonte que nunca tinha visto.

## Treinar de novo

As amostras são sintéticas: números desenhados em fontes variadas, com inclinação, sombra, desfoque e ruído. O preparo da imagem é **o mesmo código do app**, então treino e uso não se separam.

```bash
npm install --prefix tools/training/fonts   # fontes, só para o treino
npx playwright install chromium
npm run train:samples                       # 56 mil dígitos em tools/training/data
npm run train                               # grava src/reader/weights.bin
npm run build && npm run test:non-functional
```

O gerador também usa a TeX Gyre Pagella, um clone livre da Palatino, comum em cartelas brasileiras. No Debian e no Ubuntu ela vem no pacote `fonts-texgyre`. Sem ela, o navegador usa outra fonte no lugar.

Para testar sem trocar os pesos atuais: `npm run train -- 2 /tmp/pesos.bin`.

## As vozes

As 75 gravações foram geradas uma vez com o [Piper](https://github.com/OHF-Voice/piper1-gpl), na voz `pt_BR-faber-medium`, treinada com dados em domínio público (CC0). O roteiro está em [`tools/voices/generate.py`](../tools/voices/generate.py). É o único trecho em Python, e ele não faz parte do app.
