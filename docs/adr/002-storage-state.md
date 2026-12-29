# ADR 002: sessão pronta com storageState

- **Situação:** aceita
- **Decisão tomada em:** 15/09/2026 ([`eeba167`](https://github.com/samuelmmjr/professional-playwright-framework/commit/eeba167)), ajustada em 21/09/2026 ([`77fd233`](https://github.com/samuelmmjr/professional-playwright-framework/commit/77fd233))
- **Registrada em:** 29/12/2026

## Contexto

Alguns testes de navegador partem de um usuário já autenticado. Fazer login pela tela em cada um deles repete passos que não são o objetivo do teste e faz uma falha no login derrubar testes de outras áreas.

A solução passou por três versões:

1. **Login pela tela** no projeto de setup, com a conta pública de demonstração da loja e espera por `networkidle` ([`eeba167`](https://github.com/samuelmmjr/professional-playwright-framework/commit/eeba167)).
2. **Login pela API** com um usuário novo a cada execução ([`c43136f`](https://github.com/samuelmmjr/professional-playwright-framework/commit/c43136f)).
3. **Separação dos projetos**: antes, todos os testes de navegador começavam autenticados, até o de login. Agora só recebe a sessão quem precisa dela ([`77fd233`](https://github.com/samuelmmjr/professional-playwright-framework/commit/77fd233)).

## Decisão

O projeto `setup` roda antes dos testes autenticados e:

1. cria um usuário e faz login pela API;
2. grava o token no `localStorage` da loja, na chave `auth-token`;
3. salva a sessão em `auth/user.json` com `storageState`.

O projeto `chromium-authenticated` depende do `setup` e carrega esse arquivo. O projeto `chromium-public` começa sem sessão e guarda os testes de login, cadastro e página inicial.

## Alternativas

| Alternativa                           | Vantagem                                  | Por que não                                                          |
| :------------------------------------ | :---------------------------------------- | :------------------------------------------------------------------- |
| Login pela tela em cada teste         | Reproduz o caminho do usuário             | Repete passos e espalha uma falha de login por toda a suíte          |
| Login pela tela uma vez, no setup     | Não depende de como a loja guarda o token | Foi a primeira versão; dependia da tela e de uma conta compartilhada |
| Um usuário autenticado novo por teste | Isolamento total                          | Custa um cadastro e um login por teste, sem necessidade hoje         |

## Consequências

**Positivas**

- Um teste autenticado novo já começa na tela que quer verificar.
- O login pela tela continua testado, em [`login.spec.ts`](../../tests/e2e/login.spec.ts), sem ser pré-requisito dos outros.
- Nenhuma senha de conta real é usada, e o arquivo de sessão fica fora do Git.

**Negativas**

- O setup conhece um detalhe interno da loja, a chave `auth-token`. Se ela mudar, os testes autenticados falham sem que o login esteja quebrado.
- Todos os testes autenticados dividem o mesmo usuário. Um teste que altere os dados da conta pode afetar outro.
- O ganho ainda é pequeno: só 1 teste usa a sessão hoje. A estrutura se paga conforme a área autenticada crescer.

## Quando rever

- Se algum teste autenticado alterar dados do usuário. Nesse caso, criar um usuário por worker ou por teste.
- Se a loja deixar de guardar o token no `localStorage`, por exemplo ao passar para cookie.
