<p align="center">
  <img src="docs/imagens/capa.svg" alt="Sorteador de bingo: sorteia, fala o número e lê a cartela de papel, sem internet" width="100%">
</p>

# Sorteador de bingo

Sorteador de bingo de 75 bolas para usar no celular. Ele lê cada número em voz alta, reconhece as cartelas de papel por foto e avisa quem fez bingo. Tudo roda no navegador, em **um único arquivo HTML de 1,2 MB**, sem servidor e sem internet.

|                  Sorteio                  |            Leitura da cartela             |                Aviso de bingo                 |
| :---------------------------------------: | :---------------------------------------: | :-------------------------------------------: |
| ![Painel](docs/imagens/sorteio-light.png) | ![Conferência](docs/imagens/conferir.png) | ![Tema escuro](docs/imagens/sorteio-dark.png) |

## O que ele faz

- **Sorteia sem repetir**, com chance igual para todas as bolas, e mostra as 75 de uma vez.
- **Fala a letra e o número** com vozes gravadas em português. Tocar em qualquer número repete a leitura.
- **Lê cartelas por foto**, mesmo inclinadas, com sombra ou várias na mesma imagem.
- **Pede conferência quando tem dúvida**: a casa incerta aparece em amarelo, ao lado da foto alinhada.
- **Avisa quem está perto de ganhar** por linha ou coluna, com diagonal ou por cartela cheia.
- **Guarda o jogo no aparelho.** Nenhuma foto sai do celular.

## Começar

Precisa do Node 22.22.2 ou mais novo.

```bash
npm install
npm run dev
```

Para gerar o arquivo que funciona sem internet:

```bash
npm run build   # cria dist/index.html
```

Copie `dist/index.html` para o celular e abra no Chrome. O arquivo pronto também fica anexado a cada execução da esteira **Qualidade**, na aba Actions.

## Comandos

| Comando                       | O que faz                                                       |
| ----------------------------- | --------------------------------------------------------------- |
| `npm run check`               | Roda todas as checagens abaixo, na ordem da esteira             |
| `npm run lint`                | Erros, complexidade ciclomática, hooks do React, acessibilidade |
| `npm run duplicates`          | Código duplicado ou quase igual                                 |
| `npm run unused`              | Código morto, arquivos soltos e pacotes sem uso                 |
| `npm run typecheck`           | Tipos                                                           |
| `npm run test:unit`           | Testes unitários com cobertura                                  |
| `npm run test:e2e`            | Uso real no navegador (precisa do build)                        |
| `npm run test:non-functional` | Tamanho, velocidade, precisão, privacidade e acessibilidade     |
| `npm run docs:screenshots`    | Refaz as imagens desta documentação                             |

Na primeira vez, instale o navegador dos testes com `npx playwright install chromium`.

## Como está organizado

```text
src/
├── domain/      Regras do bingo, sem React e sem navegador
├── reader/      Leitor de cartelas: da foto aos 24 números
├── audio/       Vozes gravadas e a saída de som
├── features/    Telas de sorteio e de cartelas
└── shared/      Peças usadas por mais de uma tela
tests/
├── unit/            Regras, leitor e telas
├── e2e/             Fluxos completos sobre o arquivo final
└── non-functional/  Limites de tamanho, tempo, precisão e privacidade
tools/           Treino da rede, gravação das vozes e imagens da documentação
```

## Documentação

| Página                             | Para quem quer                                          |
| ---------------------------------- | ------------------------------------------------------- |
| [Arquitetura](docs/arquitetura.md) | Entender as partes e por onde o dado passa              |
| [Leitor](docs/leitor.md)           | Saber como a foto vira números, ou treinar a rede       |
| [Qualidade](docs/qualidade.md)     | Ver o que cada checagem cobre e quais são os limites    |
| [Decisões](docs/decisoes.md)       | Conhecer o motivo de cada escolha e o que ficou de fora |

## Limites conhecidos

- O leitor só entende cartelas 5x5 de 75 bolas com a casa do meio livre.
- Fotografe a cartela **antes de riscar**. Caneta por cima do número costuma deixar a casa em branco, para preencher à mão.
- Alguns navegadores não guardam dados de um arquivo local. Quando a gravação falha, a aba Cartelas avisa.
