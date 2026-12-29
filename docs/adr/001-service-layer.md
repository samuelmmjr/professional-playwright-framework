# ADR 001: Service Layer para os testes de API

- **Situação:** aceita
- **Decisão tomada em:** 15/09/2026 ([`489c84e`](https://github.com/samuelmmjr/professional-playwright-framework/commit/489c84e))
- **Registrada em:** 29/12/2026

## Contexto

Os testes de API cobrem usuários, autenticação, produtos, carrinho e fatura. Os testes de navegador também precisam da API, para criar usuários antes de abrir a tela.

Com chamadas HTTP escritas dentro de cada teste, endereço, cabeçalho de autenticação e tratamento de erro ficariam repetidos nos dois grupos. Uma mudança em um endpoint exigiria alterar vários arquivos.

## Decisão

Separar o acesso à API em duas camadas:

- [`ApiClient`](../../services/api.client.ts) cuida do HTTP: endereço base, token, leitura da resposta e erro.
- Um **service por domínio** ([`services/`](../../services)) expõe operações com nome de negócio, como `register` e `createInvoice`.

Os testes e as fixtures chamam os services e nunca montam uma requisição diretamente. Quando a API responde com erro, o `ApiClient` lança um `ApiError` com o status e o corpo, e os testes negativos verificam o status com `expectApiError`.

## Alternativas

| Alternativa                                      | Vantagem                                 | Por que não                                                                                          |
| :----------------------------------------------- | :--------------------------------------- | :--------------------------------------------------------------------------------------------------- |
| Usar `request` do Playwright direto nos testes   | Menos código e resposta HTTP à vista     | Repete endereço, token e tratamento de erro em cada teste                                            |
| Só funções auxiliares, sem separar por domínio   | Simples para poucos endpoints            | Mistura domínios em um arquivo que cresce sem limite claro                                           |
| Gerar o cliente a partir da especificação da API | Tipos sempre iguais aos da especificação | Inclui uma etapa de geração e código que ninguém usa, para uma API que o projeto só consome em parte |

## Consequências

**Positivas**

- Os mesmos services atendem os testes de API, as fixtures e a preparação dos testes de navegador.
- O teste mostra a intenção, e a mudança de um endpoint fica em um só lugar.
- Uma falha inesperada já mostra o status e o corpo da resposta ([`bbb9f08`](https://github.com/samuelmmjr/professional-playwright-framework/commit/bbb9f08)).

**Negativas**

- Há mais uma camada para ler antes de chegar à requisição.
- O service devolve só o corpo. O teste não vê cabeçalhos nem o código exato de sucesso: trocar 201 por 200 passaria despercebido.
- Os tipos de resposta não são conferidos em tempo de execução. Uma mudança de contrato pode passar se nenhum teste usar o campo.

**Regra que mantém a camada pequena:** um método só entra quando algum teste ou fixture precisa dele. `patch` e `options`, que ninguém usava, já saíram do `ApiClient` ([`237a9b5`](https://github.com/samuelmmjr/professional-playwright-framework/commit/237a9b5)).

## Quando rever

- Se for preciso validar contrato, com JSON Schema ou Pact.
- Se os testes precisarem verificar cabeçalhos ou códigos de sucesso.
