# Qualidade

Um comando roda tudo, na mesma ordem da esteira:

```bash
npm run check
```

```mermaid
flowchart LR
  tipos --> lint --> formato --> duplicado["código duplicado"] --> morto["código morto"] --> unit["unitários"] --> build --> e2e --> nf["não funcionais"]
```

## Análise estática

| Checagem                 | Ferramenta | Limite                                           |
| ------------------------ | ---------- | ------------------------------------------------ |
| Tipos                    | TypeScript | Modo `strict`                                    |
| Complexidade ciclomática | Oxlint     | 10 por função                                    |
| Tamanho                  | Oxlint     | 80 linhas por função e 250 por arquivo           |
| Aninhamento              | Oxlint     | 4 níveis, 3 callbacks e 5 parâmetros             |
| Importação circular      | Oxlint     | Nenhuma                                          |
| React e acessibilidade   | Oxlint     | Regras de hooks e do JSX                         |
| Código duplicado         | jscpd      | Nenhum trecho de 50 tokens, nem função 90% igual |
| Código morto             | Knip       | Nenhum arquivo, exportação ou pacote sem uso     |
| Formatação               | Prettier   | Tudo formatado                                   |

Qualquer aviso reprova. Uma exceção no código precisa dizer o motivo no comentário, e o lint acusa exceção que deixou de ser necessária.

## Testes

| Tipo          | O que cobre                                                          | Onde                                              |
| ------------- | -------------------------------------------------------------------- | ------------------------------------------------- |
| Unitário      | Regras, reducers, geometria, rede, voz e telas                       | [`tests/unit`](../tests/unit)                     |
| Ponta a ponta | Sorteio completo, som, foto até o bingo, jogo salvo, site offline    | [`tests/e2e`](../tests/e2e)                       |
| Não funcional | Tamanho, tempo, memória, precisão, privacidade, acessibilidade e SEO | [`tests/non-functional`](../tests/non-functional) |

A cobertura mínima dos unitários é de 90% das linhas e 85% dos desvios.

Os testes de navegador abrem o `dist/index.html` direto do disco, com a rede desligada e em tamanho de celular. É o mesmo jeito de quem baixa o app. O site publicado tem um teste à parte: abre uma vez, o servidor é desligado e o jogo precisa continuar.

Nenhuma foto real fica no repositório. As fotos de teste são cartelas desenhadas na hora, com inclinação, sombra e desfoque: veja [`cardPhoto.ts`](../tests/support/cardPhoto.ts).

## Limites não funcionais

Ficam em [`budgets.ts`](../tests/non-functional/budgets.ts). Os tempos usam a CPU 4 vezes mais lenta, para imitar um celular intermediário.

| Medida                                |  Limite | Medido na criação |
| ------------------------------------- | ------: | ----------------: |
| Arquivo final                         | 1300 KB |           1170 KB |
| Arquivo final com gzip                |  800 KB |            711 KB |
| Só código, sem vozes e rede, com gzip |   85 KB |             79 KB |
| Primeira pintura                      |   1,5 s |             0,3 s |
| Pronto para sortear                   |     2 s |             0,4 s |
| Pulo de layout                        |    0,05 |                 0 |
| Sorteio mais lento em 75              |  200 ms |             39 ms |
| Leitura de uma foto                   |     8 s |             2,5 s |
| Memória depois de 75 bolas            |   60 MB |              3 MB |
| Casas lidas certo, em 40 cartelas     |     99% |              100% |
| Erros sem aviso                       |       0 |                 0 |
| Séries lidas certo                    |     80% |             97,5% |
| Pedidos de rede                       |       0 |                 0 |
| Falhas de acessibilidade (axe)        |       0 |                 0 |

Os valores medidos vieram de um computador, não de um celular. As cartelas simuladas são mais limpas que fotos reais, então espere um acerto menor no uso. Aumentar um limite deve ser discutido na revisão.
