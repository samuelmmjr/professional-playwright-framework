# Estratégia de testes

Este documento explica o que o framework testa, em qual camada, quando cada teste roda e o que fazer quando um deles fica instável. Ele descreve a suíte como ela está em dezembro de 2026 e separa o que já funciona do que ainda é plano.

**Aplicação testada:** [Practice Software Testing](https://practicesoftwaretesting.com), uma loja pública de ferramentas mantida por terceiros. Este repositório não controla o site publicado, por isso o CI roda contra uma cópia da loja em contêiner.

## Resumo

| Pergunta                         | Resposta                                                                                 |
| :------------------------------- | :--------------------------------------------------------------------------------------- |
| Quantos testes existem?          | 28 testes (23 de API e 5 de navegador), mais 1 setup de autenticação                     |
| O que bloqueia um pull request?  | Formatação, checagem de TypeScript e os 23 testes de API                                 |
| O que roda sem bloquear o PR?    | A suíte completa, toda noite, em 4 shards ([ADR 004](adr/004-loja-em-conteiner.md))      |
| Qual é a maior lacuna conhecida? | A compra só é testada pela API: nenhum teste de navegador passa por carrinho e pagamento |

## Riscos

A prioridade combina o impacto para quem usa a loja com a chance de o problema passar despercebido.

| Risco                                           | Prioridade | Como é coberto hoje                                                                                                                        | O que falta                                                      |
| :---------------------------------------------- | :--------- | :----------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------- |
| Cliente não consegue entrar na conta            | Alta       | API: login válido e inválido. Navegador: login válido, login inválido e acesso à conta                                                     | Bloquear o PR com os `@smoke` de navegador                       |
| Cliente não consegue finalizar a compra         | Alta       | API: criar fatura a partir do carrinho e consultar a fatura                                                                                | Jornada de compra no navegador; conferir o valor total da fatura |
| Dados de um usuário acessíveis sem autenticação | Alta       | API: perfil e criação de fatura sem token devem responder 401                                                                              | Testar se um usuário consegue ler a fatura de outro              |
| Carrinho com produto ou quantidade errada       | Alta       | API: adicionar, consultar, alterar quantidade e remover, com 4 cenários negativos                                                          | Carrinho com mais de um produto                                  |
| Cadastro aceita dados inválidos ou duplicados   | Média      | API: dados vazios (422) e usuário duplicado (409). Navegador: cadastro completo seguido de login                                           | Validar campo a campo, em vez de todos vazios de uma vez         |
| Catálogo fora do ar ou incompleto               | Média      | API: lista, detalhe e produto inexistente. Navegador: a página inicial abre                                                                | Busca, filtros e paginação                                       |
| Falha do ambiente externo parecer defeito       | Alta       | O CI roda contra uma loja própria, em contêiner ([ADR 004](adr/004-loja-em-conteiner.md)); erros de API mostram status e corpo da resposta | Acompanhar novas versões da loja                                 |
| Tela quebrada em Firefox ou Safari              | Baixa      | Não é coberto: os projetos de Firefox e WebKit estão desativados no `playwright.config.ts`                                                 | Reativar se compatibilidade virar requisito                      |

## Distribuição por camada

```text
          ┌───────────────┐
          │ Navegador: 5  │   jornadas em que a tela é o risco
      ┌───┴───────────────┴───┐
      │        API: 23        │   regras de negócio, erros e permissões
  ┌───┴───────────────────────┴───┐
  │  Unidade: fora deste escopo   │   o código da loja está em outro repositório
  └───────────────────────────────┘
```

| Domínio                 |    API | Navegador |
| :---------------------- | -----: | --------: |
| Autenticação            |      2 |         2 |
| Usuários e perfil       |      5 |         2 |
| Produtos                |      3 |         0 |
| Carrinho                |      8 |         0 |
| Fatura                  |      5 |         0 |
| Disponibilidade da loja |      0 |         1 |
| **Total**               | **23** |     **5** |

Para escolher a camada de um teste novo:

1. **A regra pode ser verificada pela API?** Teste pela API. É ali que ficam as variações e os casos negativos.
2. **O risco está na tela ou na ligação entre tela e API?** Teste no navegador, com um caminho feliz e, no máximo, o erro principal.
3. **O teste de navegador precisa de estado?** Prepare o estado pela API, com os mesmos services ([ADR 001](adr/001-service-layer.md)). Só use a tela para preparar dados quando a tela for o que está sendo testado.

## O que roda e quando

| Momento                         | O que roda                                                              | Bloqueia? | Situação            |
| :------------------------------ | :---------------------------------------------------------------------- | :-------- | :------------------ |
| Local, antes do commit          | `npm run format:check`, `npx tsc --noEmit` e os testes da área alterada | Não       | Prática recomendada |
| Local, antes de abrir o PR      | `npm test`, com a suíte completa                                        | Não       | Prática recomendada |
| Pull request para a `main`      | Formatação, TypeScript e 23 testes de API, contra a loja em contêiner   | Sim       | Ativo               |
| Push na `main`                  | O mesmo do pull request                                                 | Avisa     | Ativo               |
| Noturno, às 03:17 de Brasília   | Suíte completa em 4 shards, contra a loja em contêiner                  | Não       | Ativo               |
| PR que mexe no próprio pipeline | O mesmo do noturno                                                      | Não       | Ativo               |

"Bloqueia" quer dizer que o PR não deve entrar com o check vermelho. Hoje isso é um acordo: a `main` ainda não tem uma regra de proteção no GitHub que impeça o merge.

O workflow está em [`playwright.yml`](../.github/workflows/playwright.yml). Nas duas execuções de 19/12/2026, ainda contra o site público, os 23 testes de API levaram [22,9 s](https://github.com/samuelmmjr/professional-playwright-framework/actions/runs/50519440935) e [33,8 s](https://github.com/samuelmmjr/professional-playwright-framework/actions/runs/50522674617), com 1 worker.

A suíte completa está em [`e2e.yml`](../.github/workflows/e2e.yml). Os tempos com e sem sharding estão no [README](../README.md#-cicd).

O GitHub pode atrasar execuções agendadas e as desativa em repositórios públicos sem atividade por 60 dias. Se o noturno parar, é o primeiro lugar para olhar.

### Tags

| Tag              | Testes | Uso                                                              |
| :--------------- | -----: | :--------------------------------------------------------------- |
| `@smoke`         |     10 | Verificação rápida: 6 de API e 4 de navegador                    |
| `@negative`      |     13 | Erros esperados: 12 de API e 1 de navegador                      |
| `@authenticated` |      1 | Parte de uma sessão pronta ([ADR 002](adr/002-storage-state.md)) |
| `@regression`    |     28 | Hoje marca a suíte inteira, então ainda não seleciona nada       |

## Política para testes instáveis

Teste instável é o que passa e falha sem mudança no código. Ele é tratado como defeito: ou do teste, ou da aplicação, ou do ambiente.

**O que a configuração já faz**

- No CI, cada teste tem até 2 novas tentativas. Localmente não há nenhuma, para a instabilidade aparecer na hora.
- O trace é gravado na primeira nova tentativa. Screenshot e vídeo ficam guardados quando há falha.
- O relatório HTML marca como _flaky_ o teste que só passou em uma nova tentativa.

**Como a instabilidade aparece:** o job continua verde quando um teste só passa em uma nova tentativa, mas o resumo da execução no GitHub Actions lista cada um deles, com o arquivo, o número de tentativas e o primeiro erro. Quem publica a lista é o [`github-summary.reporter.ts`](../reporters/github-summary.reporter.ts), no PR e no noturno.

**Regras**

1. **Passou só na nova tentativa?** Abra uma issue com o link da execução e o trace. O PR pode seguir.
2. **Ache a causa antes de mexer no teste.** Classifique em teste (espera, seletor, dado compartilhado), aplicação ou ambiente externo.
3. **Não use espera fixa nem aumente o número de tentativas** para fazer o teste passar.
4. **Repetiu e está atrapalhando outros PRs?** Coloque em quarentena com `test.fixme()` e o link da issue, por no máximo 14 dias.
5. **Venceu o prazo?** Corrija ou apague o teste. Se apagar, registre o risco descoberto na tabela de riscos.

## Dados e ambiente

- Cada usuário é criado na hora, com e-mail único (`automation.<id>@example.com`). Assim, os testes não dependem de contas já existentes.
- Carrinhos e faturas nascem de fixtures, e não de dados fixos.
- Os testes não apagam os usuários e as faturas que criam. No contêiner, eles somem com a loja; no site público, ficam.
- No CI, os testes usam a loja em contêiner. Na máquina de quem desenvolve, podem usar o contêiner ou o site público: só mudam as variáveis abaixo.
- `BASE_URL` e `API_URL` são obrigatórias. Sem elas, a execução para logo no início com uma mensagem clara.

## O que esta suíte não garante

- **Contrato da API:** os tipos TypeScript valem só na compilação. Se a API mudar o formato de uma resposta, só falha o teste que usa o campo alterado.
- **Código exato de sucesso:** os services aceitam qualquer resposta 2xx. Os códigos exatos são conferidos apenas nos erros.
- **Performance, segurança e acessibilidade:** não há testes para esses temas neste repositório.

## Próximos passos

1. Juntar 10 execuções noturnas seguidas sem falha e sem nova tentativa, e então bloquear o PR com os `@smoke` de navegador ([ADR 003](adr/003-e2e-fora-do-ci.md#quando-rever)).
2. Criar a jornada de compra no navegador, que é a maior lacuna da tabela de riscos.

## Decisões relacionadas

- [ADR 001: Service Layer para os testes de API](adr/001-service-layer.md)
- [ADR 002: sessão pronta com storageState](adr/002-storage-state.md)
- [ADR 003: testes de navegador fora do CI por enquanto](adr/003-e2e-fora-do-ci.md)
- [ADR 004: loja em contêiner para rodar a suíte completa](adr/004-loja-em-conteiner.md)
