# ADR 003: testes de navegador fora do CI por enquanto

- **Situação:** substituída em parte pela [ADR 004](004-loja-em-conteiner.md). Continua valendo a regra de volta ao PR, em [Quando rever](#quando-rever)
- **Decisão tomada em:** 21/09/2026 ([`c8c7f5e`](https://github.com/samuelmmjr/professional-playwright-framework/commit/c8c7f5e))
- **Registrada em:** 29/12/2026

## Contexto

Os testes rodam contra um site público que este projeto não controla. Um check obrigatório precisa ser confiável: se falhar por motivos alheios ao PR, as pessoas passam a ignorá-lo.

Em 21/09/2026, o pipeline passou a rodar a suíte completa a cada push na `main`. O que aconteceu:

| Execução                                                                                              | O que rodou                      | Resultado                  |
| :---------------------------------------------------------------------------------------------------- | :------------------------------- | :------------------------- |
| [`1949945`](https://github.com/samuelmmjr/professional-playwright-framework/actions/runs/35643372653) | Suíte completa (API e navegador) | Falhou na etapa de testes  |
| [`fdfa314`](https://github.com/samuelmmjr/professional-playwright-framework/actions/runs/35643678281) | Suíte completa (API e navegador) | Falhou na etapa de testes  |
| [`c8c7f5e`](https://github.com/samuelmmjr/professional-playwright-framework/actions/runs/35644698709) | Só API, com esta decisão         | Parou antes, na formatação |
| [`c05e8a3`](https://github.com/samuelmmjr/professional-playwright-framework/actions/runs/35646170212) | Só API                           | Passou                     |

A suíte completa rodou duas vezes no CI e falhou nas duas. Só com a API, os testes passaram em todas as execuções que chegaram a essa etapa desde então, até 19/12/2026.

**O que não sabemos:** os logs daquelas duas falhas já expiraram, então não dá para afirmar quais testes falharam nem por quê. Há duas hipóteses:

- **Ambiente externo:** lentidão, indisponibilidade ou bloqueio do acesso vindo do CI.
- **O próprio framework:** naquele momento, o teste de login começava com uma sessão já autenticada. Isso só foi corrigido depois, no mesmo dia ([ADR 002](002-storage-state.md)).

Os testes de navegador ainda não tinham rodado no CI depois dessa correção quando esta ADR foi registrada. O que apareceu quando rodaram está na [ADR 004](004-loja-em-conteiner.md).

## Decisão

O CI roda formatação, TypeScript e testes de API. Os testes de navegador rodam localmente, com `npm test`, até haver evidência de que são estáveis no CI.

## Alternativas

| Alternativa                            | Vantagem                      | Por que não agora                                          |
| :------------------------------------- | :---------------------------- | :--------------------------------------------------------- |
| Manter no PR como check obrigatório    | Cobertura completa a cada PR  | Falhou nas duas tentativas e travaria mudanças sem relação |
| Manter com mais tentativas             | Mais execuções verdes         | Esconde a instabilidade em vez de explicá-la               |
| Rodar em job separado, sem bloquear    | Gera histórico sem travar PRs | É o próximo passo, com execução noturna                    |
| Subir a loja em contêiner dentro do CI | Elimina a dependência externa | Resolve a causa, mas exige montar e manter o ambiente      |

## Consequências

**Positivas**

- O check do PR é rápido: de 22,9 s a 33,8 s de testes nas execuções de 19/12/2026.
- Um check vermelho tem mais chance de indicar um problema real.

**Negativas**

- Uma quebra na tela de login ou de cadastro só aparece se alguém rodar a suíte localmente.
- Um PR pode quebrar um Page Object e ficar verde. O TypeScript pega erro de tipo, mas não seletor errado.
- Os testes de API dependem do mesmo ambiente externo. O risco diminuiu, mas não acabou.
- O CI ainda instala o Chromium, que os testes de API não usam. A etapa pode sair até os testes de navegador voltarem.

## Quando rever

Os testes de navegador voltam em etapas:

1. **Noturno, sem bloquear (ativo desde a [ADR 004](004-loja-em-conteiner.md)):** job próprio com a suíte completa, guardando relatório e trace.
2. **Bloqueando o PR:** só os `@smoke` de navegador, depois de 10 execuções noturnas seguidas sem falha e sem nova tentativa.

Se o noturno mostrar que o problema é o site público, a decisão passa a ser subir a loja em contêiner. Foi o que aconteceu.
