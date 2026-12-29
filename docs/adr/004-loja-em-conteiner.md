# ADR 004: loja em contêiner para rodar a suíte completa

- **Situação:** aceita
- **Decisão tomada em:** 29/12/2026
- **Muda:** a parte da [ADR 003](003-e2e-fora-do-ci.md) que deixava os testes de navegador fora do CI

## Contexto

A ADR 003 deixou uma pergunta aberta: por que a suíte completa falhou no CI em setembro? Em 29/12/2026 ela voltou a rodar no GitHub Actions contra o site público, já com as correções da [ADR 002](002-storage-state.md):

| Execução                                                                                              | Resultado                                                    |
| :---------------------------------------------------------------------------------------------------- | :----------------------------------------------------------- |
| [`fb138b0`](https://github.com/samuelmmjr/professional-playwright-framework/actions/runs/52545538783) | 27 passaram; login e cadastro falharam nas 3 tentativas      |
| [`2d9c424`](https://github.com/samuelmmjr/professional-playwright-framework/actions/runs/52546262520) | O mesmo resultado, agora com o conteúdo da página registrado |

No momento da falha, a página não era a da loja. Era a verificação da Cloudflare: _"This website uses a security service to protect against malicious bots"_. O teste não estava instável e a loja não estava quebrada: o site estava barrando um navegador automatizado, que é o trabalho dessa proteção.

No mesmo dia, o check de API do PR também falhou por causa do site público: na [execução `01444b9`](https://github.com/samuelmmjr/professional-playwright-framework/actions/runs/52548369916), um teste estourou 30 s nas 3 tentativas e outro recebeu erro 500. O commit só mudava documentação, e os mesmos testes tinham passado minutos antes.

Os logs de setembro expiraram, então não dá para provar que a causa era a mesma.

## Decisão

Todos os testes do CI, os de API no PR e a suíte completa no noturno, rodam contra uma cópia da loja que existe só durante a execução. O [`docker-compose.yml`](../../docker-compose.yml) usa as imagens publicadas pelo [projeto original](https://github.com/testsmith-io/practice-software-testing), com a versão fixada, e o banco é recriado a cada vez.

No PR sobem só a API e o banco, porque esses testes não abrem navegador. Nenhum teste foi alterado: só mudam `BASE_URL` e `API_URL`.

## Alternativas

| Alternativa                                | Vantagem                   | Por que não                                                                   |
| :----------------------------------------- | :------------------------- | :---------------------------------------------------------------------------- |
| Disfarçar o navegador para passar no check | Mantém o site público      | Burla uma proteção que o dono do site escolheu ter, e quebra quando ela mudar |
| Aumentar tentativas ou tempo de espera     | Nenhuma mudança estrutural | Não resolve: falhou em todas as 6 tentativas de cada teste                    |
| Pedir liberação ao mantenedor do site      | Testa o ambiente publicado | Depende de terceiros, e o CI ainda mandaria carga para um site gratuito       |
| Rodar os E2E só localmente                 | Nenhum custo de CI         | Uma tela quebrada só aparece se alguém lembrar de rodar                       |

## Consequências

**Positivas**

- Os 29 testes passam no CI, com dados conhecidos e sem depender do site público.
- Cada shard tem a própria loja e o próprio banco, então os shards não disputam dados nem sobrecarregam ninguém.
- A mesma loja sobe na máquina de quem desenvolve, com `npm run app:up`.

**Negativas**

- Subir a loja é a etapa mais longa do job e se repete em cada shard.
- O CI não verifica mais o site publicado. Se ele cair ou mudar, a suíte continua verde.
- A versão 2.5 das imagens pode ficar diferente do site publicado. Atualizar passa a ser tarefa deste repositório.
- A imagem do servidor web do projeto original só existe para ARM. Por isso o compose usa o nginx oficial, com um arquivo de configuração próprio.
- A [licença da loja](https://github.com/testsmith-io/practice-software-testing/blob/main/LICENSE) permite rodar o software para fins privados, internos e não comerciais. Hospedar, redistribuir ou usar em serviço pago exige autorização. Este repositório não copia o código nem as imagens.

## Quando rever

- Se as imagens deixarem de ser publicadas ou a licença mudar.
