# Arquitetura

O app é uma página estática. As regras e o leitor não conhecem o React, então dá para testá-los sem tela e trocar a interface sem mexer neles.

```mermaid
flowchart TB
  subgraph telas["features · telas"]
    sorteio["draw<br/>sorteio"]
    cartelas["cards<br/>cartelas"]
  end
  subgraph nucleo["núcleo sem React"]
    dominio["domain<br/>regras do bingo"]
    leitor["reader<br/>foto para números"]
    voz["audio<br/>vozes"]
  end
  salvo[("localStorage")]

  sorteio --> dominio
  sorteio --> voz
  cartelas --> dominio
  cartelas --> leitor
  leitor --> dominio
  telas <--> salvo
```

As setas mostram quem importa quem. O lint reprova importação circular.

## Partes

| Pasta             | Responsabilidade                                                | Comece por                                                         |
| ----------------- | --------------------------------------------------------------- | ------------------------------------------------------------------ |
| `domain/`         | Bolas, colunas, sorteio justo, cartela válida e quem ganhou     | [`card.ts`](../src/domain/card.ts)                                 |
| `reader/`         | Achar a grade, corrigir a perspectiva e reconhecer os dígitos   | [`readCards.ts`](../src/reader/readCards.ts)                       |
| `audio/`          | Tocar a gravação de cada bola, com uma segunda saída de reserva | [`speaker.ts`](../src/audio/speaker.ts)                            |
| `features/draw/`  | Painel, bola atual e aviso de quem está perto                   | [`DrawScreen.tsx`](../src/features/draw/DrawScreen.tsx)            |
| `features/cards/` | Fotografar, conferir, editar e listar cartelas                  | [`cardsState.ts`](../src/features/cards/cardsState.ts)             |
| `shared/`         | Estado que sobrevive ao fechar a página e botão com confirmação | [`usePersistentReducer.ts`](../src/shared/usePersistentReducer.ts) |

## O caminho de uma cartela

```mermaid
sequenceDiagram
  actor Pessoa
  participant Tela as Aba Cartelas
  participant Leitor as reader
  participant Estado as cardsReducer
  Pessoa->>Tela: escolhe a foto
  Tela->>Leitor: readPhoto(foto)
  Leitor-->>Tela: números, dúvidas, série e foto alinhada
  Tela->>Estado: queue (entra na fila de conferência)
  Pessoa->>Estado: corrige as casas em amarelo
  Pessoa->>Estado: save
  Estado->>Estado: recusa casa vazia, repetida ou de outra coluna
  Estado-->>Tela: cartela pronta para o jogo
```

Uma leitura **nunca entra direto no jogo**. Ela passa pela fila, onde alguém confere e salva.

## Estado

São dois estados, cada um com o seu reducer, ambos gravados no `localStorage`:

| Chave                         | Conteúdo                                     |
| ----------------------------- | -------------------------------------------- |
| `sorteador-de-bingo:sorteio`  | Bolas sorteadas, em ordem                    |
| `sorteador-de-bingo:cartelas` | Cartelas salvas, fila de conferência e regra |

Quem ganhou não fica guardado: é calculado a partir desses dois. Por isso desfazer uma bola também desfaz o bingo. Reiniciar apaga o sorteio, as cartelas e a fila de conferência, e mantém a regra.

Ao abrir, o conteúdo salvo é validado. Um item estragado é ignorado sem derrubar o resto.

## Som

O navegador pode bloquear o áudio de um arquivo local. O [`speaker.ts`](../src/audio/speaker.ts) tenta duas saídas:

```mermaid
flowchart LR
  toque["Sortear"] --> web{"Web Audio<br/>inicia em 0,5 s?"}
  web -- sim --> ok["Toca"]
  web -- não --> elemento{"Elemento de áudio<br/>aceita tocar?"}
  elemento -- sim --> ok
  elemento -- não --> aviso["Avisa na tela"]
```

## Publicação

O site fica em **[bingo.codermarcos.link](https://bingo.codermarcos.link)**, no GitHub Pages.

```mermaid
flowchart LR
  push["Push na main"] --> check["npm run check"]
  check -- passou --> pages["GitHub Pages"]
  check -- falhou --> para["Nada é publicado"]
  pages --> sw["Service worker<br/>guarda no aparelho"]
```

Na primeira visita, o [service worker](../public/sw.js) guarda o app. Depois disso ele abre sempre a cópia guardada e busca a versão nova em segundo plano. Por isso uma atualização só aparece **na segunda vez** que a pessoa abre o app depois dela.

O domínio é definido em Settings > Pages, porque o GitHub ignora o arquivo `CNAME` quando a publicação vem de uma esteira. No DNS, `bingo` é um `CNAME` para `codermarcos.github.io`. Ao desligar o Pages, remova também esse registro, para ninguém publicar no seu endereço.

## Build

O Vite junta código, estilos, 75 vozes em MP3 e os pesos da rede em um só `dist/index.html`. As vozes e os pesos continuam como arquivos comuns no repositório e só viram texto embutido no build.
