# Lastro LGPD

**Conhecimento com fundamento.**

O **Lastro LGPD** é um assistente de pesquisa documental com inteligência artificial especializado em privacidade e proteção de dados pessoais. Em vez de exigir a leitura manual de leis e regulamentações, a aplicação permite fazer perguntas em linguagem natural e consultar passagens de documentos oficiais relacionadas à dúvida, com referências que podem ser conferidas na fonte.

O projeto combina RAG (Retrieval-Augmented Generation), um grafo de conhecimento normativo e workflows de ingestão documental. Foi desenvolvido como um MVP funcional de engenharia de IA aplicada à pesquisa regulatória.

> **Importante:** o Lastro LGPD é uma ferramenta de apoio à pesquisa. As respostas podem ser incompletas ou incorretas, mesmo quando apresentam citações fiéis. Não substitui a análise jurídica profissional nem garante conformidade com a legislação.

## Interface

![Lastro LGPD — interface de pesquisa em desktop](docs/web/desktop.png)

[Versão mobile](docs/web/celular.png) · [Tema escuro](docs/web/escuro.png) · [Exemplo de resposta com evidências](docs/web/resposta.png)

| Acesso ao Lastro LGPD | Tema claro | Tema escuro |
| --- | --- | --- |
| Desktop | [Ver login](docs/web/login-1440-light.png) | [Ver login](docs/web/login-1440-dark.png) |
| Celular | [Ver login](docs/web/login-390-light.png) | [Ver login](docs/web/login-390-dark.png) |

As capturas demonstram a interface com dados simulados. O frontend está hospedado no Coolify e integrado à arquitetura do backend Mastra Cloud. O Step T permite a entrada de qualquer conta Google pelo Supabase Auth após a configuração descrita abaixo.

## O que a aplicação faz

- Recebe perguntas sobre a LGPD e as resoluções da ANPD em português.
- Pesquisa um corpus de documentos normativos previamente publicados e relaciona informações entre dispositivos por meio de um grafo de conhecimento.
- Apresenta passagens literais, identificação do documento, artigo, localização do trecho e link para a fonte oficial.
- Sinaliza insuficiência de contexto ou parcialidade quando o motor identifica essas condições.
- Exibe a resposta por streaming, com opção de copiar ou interromper a leitura.
- Disponibiliza uma biblioteca dos documentos publicados, com interface responsiva e temas claro e escuro.
- Permite que o operador gerencie ingestões e construa o grafo por workflows autenticados no Mastra Studio.

**Exemplos de perguntas**

- Quais são os meus direitos sobre meus dados pessoais?
- Quando devo comunicar um incidente de segurança à ANPD?
- Minha empresa precisa ter um encarregado de proteção de dados?
- Quais normas tratam da atuação do encarregado e da comunicação de incidentes?

Cada consulta é independente. O histórico visual existe apenas durante a sessão da página e não é usado como memória pelo modelo.

## Base de conhecimento

O MVP utiliza versões congeladas, verificáveis e processadas dos seguintes documentos oficiais:

| Documento | Assunto | Chunks publicados |
| --- | --- | ---: |
| Lei nº 13.709/2018 — LGPD | Proteção de dados pessoais | 139 |
| Resolução CD/ANPD nº 15/2024 | Comunicação de incidentes de segurança | 40 |
| Resolução CD/ANPD nº 18/2024 | Atuação do encarregado pelo tratamento de dados pessoais | 25 |
| **Total** | **3 publicações vigentes** | **204** |

O grafo materializado possui **676 nós, 1.113 arestas e 713 vínculos entre nós e chunks**, incluindo relações de contenção, referências normativas e relações temáticas. Nem todas as remissões legais são resolvidas automaticamente.

A versão da LGPD tem como origem efetiva o texto atualizado da Câmara dos Deputados, mantendo o Planalto como referência canônica. Consulte a [procedência da LGPD](docs/rag/step-o-lgpd.md) e o [catálogo de fontes](docs/rag/sources-mvp.md). O corpus não corresponde a toda a legislação brasileira nem a uma base normativa com atualização automática.

## Arquitetura

A aplicação web e o motor de IA são serviços independentes.

```mermaid
flowchart TD
    U[Usuário] --> W[Next.js · Lastro LGPD]
    W --> B[API autenticada · Mastra Cloud]
    B --> M[OpenRouter · embeddings e geração]
    B -.-> O[OpenAI direta · alternativa configurável]
    B --> D[Supabase · PostgreSQL e pgvector]
    B --> T[Turso · armazenamento do runtime]
    S[Mastra Studio · operador] --> B
```

### Stack tecnológica

| Camada | Tecnologias |
| --- | --- |
| Frontend | Next.js (App Router), React, TypeScript, Tailwind CSS |
| Comunicação | Route Handlers (BFF), HTTP streaming, autenticação no servidor |
| Orquestração de IA | Mastra, TypeScript, agentes e workflows |
| Recuperação | RAG vetorial, GraphRAG, Mastra PgVector |
| Banco documental | Supabase, PostgreSQL 17, pgvector |
| Armazenamento do runtime | Turso / libSQL |
| Modelos | Nemotron 3 Ultra, `gpt-4.1-mini` e `text-embedding-3-small` |
| Testes e integração contínua | Node Test Runner, Playwright, GitHub Actions |
| Hospedagem | Coolify (frontend) e Mastra Cloud (backend) |

### Como funciona uma consulta

1. O usuário envia uma pergunta pela interface.
2. O servidor Next.js valida a sessão e encaminha somente a pergunta atual ao agente autenticado.
3. O backend calcula o embedding da consulta e recupera candidatos vetoriais no pgvector.
4. O GraphRAG combina a recuperação com relações do grafo normativo, complementando candidatos e explorando até dois saltos.
5. O modelo seleciona referências entre os candidatos; o servidor verifica e renderiza as passagens originais com suas citações.
6. O texto é encaminhado à interface, preservando os avisos emitidos pelo agente.

A configuração do MVP utiliza o perfil S512, embeddings de 1.536 dimensões, até 18 candidatos finais, oito passagens distintas por resposta e limite de 768 tokens de saída por tentativa. Cada consulta realiza no máximo um embedding e uma tentativa de geração por provedor, sem retries. O consumo de embeddings é controlado por reservas e tentativas registradas em ledger.

### Ingestão documental

A ingestão é separada das consultas. O workflow `document-ingestion` valida documentos e snapshots, apresenta uma prévia sem chamadas pagas e reutiliza o serviço de ingestão durável. A execução paga exige habilitação no servidor e confirmação do operador. A publicação dos vetores é atômica; uma versão já publicada pode retornar `no_op`.

O workflow `knowledge-graph-build` materializa o grafo a partir das publicações vigentes, com prévia, persistência transacional e verificação de idempotência.

A administração permanece no Mastra Studio; o frontend do Lastro LGPD não oferece ingestão nem edição do grafo.

## Estrutura do repositório

```text
apps/web/                 Frontend Next.js, BFF e testes Playwright
src/mastra/               Runtime, agente, workflows e serviços RAG
src/mastra/rag/           Contratos, processamento, embeddings,
                          recuperação, grafo e seleção de evidências
supabase/migrations/      Migrações do catálogo, ledger e grafo
scripts/                  Ferramentas locais, ingestão e verificações
eval/retrieval/           Conjuntos gold e relatórios de avaliação
docs/                     Arquitetura, operação e evidências
.github/workflows/        Integração contínua
```

## Desenvolvimento local

**Requisitos:** Node.js 22.13 ou superior, npm e Git. O frontend e o backend têm instalações e lockfiles separados.

```bash
git clone https://github.com/jlima004/mastra-rag.git
cd mastra-rag
```

### Frontend

```bash
cd apps/web
npm ci
cp -n .env.example .env.local
```

Configure `apps/web/.env.local` de forma privada:

| Variável | Descrição |
| --- | --- |
| `WEB_ORIGIN` | Origem HTTPS pública do Lastro, sem caminho. Localmente use `http://127.0.0.1:3000`. |
| `SUPABASE_URL` | URL do projeto Supabase existente, como `https://<ref>.supabase.co`. |
| `SUPABASE_PUBLISHABLE_KEY` | Chave publicável `sb_publishable_...` do mesmo projeto. |
| `MASTRA_ORIGIN` | Origem HTTPS do runtime Mastra, sem caminho ou credenciais. Para testes locais, a origem HTTP em 127.0.0.1 também é aceita. |
| `RAG_SERVER_API_TOKEN` | Token de servidor configurado no backend Mastra. |

```bash
npm run dev
```

Acesse [http://127.0.0.1:3000](http://127.0.0.1:3000) e selecione **Continuar com o Google** após configurar o OAuth.

O servidor mantém o token do backend e as chaves de IA fora do navegador. Enviar uma pergunta ao backend real pode gerar cobrança; selecionar uma sugestão apenas preenche o campo. Cancelar interrompe a leitura no cliente, mas não garante a interrupção do processamento já iniciado no provedor.

### Step T — Google e Supabase Auth

O botão segue as [diretrizes de marca do Google](https://developers.google.com/identity/branding-guidelines). O ícone vem do SVG oficial para Android e Web, com a área de exibição limitada ao “G”. A página serve localmente o ícone e o subconjunto de Google Sans Medium usado no botão ([licença](apps/web/public/google/OFL.txt)). O clique abre `/auth/google`.

1. No Google Cloud, configure a tela de consentimento com público **Externo** e os escopos básicos `openid`, email e perfil. Crie um cliente OAuth do tipo **Aplicativo da Web**. Cadastre a origem pública do Lastro em origens JavaScript e copie a URI de retorno exibida pelo provedor Google no Supabase para as URIs de redirecionamento autorizadas (normalmente `https://<ref>.supabase.co/auth/v1/callback`). Publique o aplicativo para permitir contas além dos usuários de teste.
2. Em **Authentication → Providers** do projeto Supabase existente, habilite Google com o Client ID e o Client Secret. Guarde o segredo somente no Supabase. Permita novos cadastros e configure Google como único método de entrada do Lastro. Confira os demais usos do projeto antes de alterar provedores compartilhados.
3. Em **Authentication → URL Configuration**, configure Site URL com a origem pública e autorize exatamente `https://<domínio-do-lastro>/auth/callback`. Para desenvolvimento, inclua apenas se necessário `http://127.0.0.1:3000/auth/callback`. Não use curingas. O servidor deriva o retorno de `WEB_ORIGIN` e ignora destinos enviados pelo navegador.
4. No Coolify, configure as cinco variáveis acima no runtime do frontend. Mantenha as duas variáveis do Mastra. Não use prefixos `NEXT_PUBLIC_`, chaves secretas ou `service_role` do Supabase. Desative cache compartilhado das páginas e rotas de autenticação. Após migrar, remova `WEB_ACCESS_KEY` do Coolify e dos ambientes locais. O cookie `rag-session` perdeu efeito e todos devem entrar de novo.
5. Para validar sem consultar modelos, entre com Google, confira o e-mail e o catálogo, recarregue a página e saia. Confirme que `/api/documents` devolve 401 após sair. Qualquer conta Google aceita pode usar o orçamento compartilhado de consultas.

Referências oficiais de [Google no Supabase](https://supabase.com/docs/guides/auth/social-login/auth-google) e [SSR com Next.js](https://supabase.com/docs/guides/auth/server-side/nextjs).

### Backend

A partir da raiz do repositório:

```bash
npm ci
cp -n .env.example .env
npm run dev
```

Configure o arquivo `.env` antes de utilizar os recursos autenticados ou o banco. Use o [exemplo de ambiente do backend](.env.example) como referência. O Mastra Studio local fica disponível em [http://localhost:4111](http://localhost:4111).

A configuração inicial mantém os recursos pagos desabilitados. A conexão ao Supabase usa uma role dedicada, o pooler de sessão e TLS com verificação do servidor. Não use credenciais administrativas no runtime. Para preparar e operar o corpus, consulte o [runbook de ingestão](docs/rag/h11-ops-runbook.md) e a [documentação do GraphRAG](docs/rag/step-p-graphrag.md).

### Provedores de IA

Configure estas variáveis **somente no backend Mastra**. Mantenha as chaves fora do frontend e do Git.

| Variável | Uso |
| --- | --- |
| `OPENROUTER_API_KEY` | Credencial do OpenRouter para geração e embeddings. |
| `RAG_GENERATION_ENABLED` | Somente `true` habilita a geração. O padrão é `false`. |
| `RAG_GENERATION_MODEL` | Padrão `nvidia/nemotron-3-ultra-550b-a55b:free`. Aceita `provedor/modelo:free` ou `openrouter/free`. |
| `RAG_GENERATION_FREE_FALLBACK_ENABLED` | Habilita a segunda tentativa gratuita. O padrão é `true`. |
| `RAG_GENERATION_FREE_FALLBACK_MODEL` | Padrão `openrouter/free`. Aceita os mesmos formatos do principal. |
| `RAG_GENERATION_FALLBACK_ENABLED` | Somente `true` autoriza uma tentativa direta com `gpt-4.1-mini` em caso de falha técnica. O padrão é `false`. |
| `OPENAI_API_KEY` | Necessária para o fallback de geração ou para embeddings diretos da OpenAI. |
| `RAG_EMBEDDING_PROVIDER` | Aceita `openrouter` (padrão) ou `openai` para consultas e ingestão. |
| `RAG_QUERY_EMBEDDINGS_ENABLED` | Habilita o embedding de consultas com `true`. O padrão é `false`. |

A geração tenta o modelo principal, depois o fallback gratuito e, por último, a OpenAI direta se autorizada. Se o principal já for `openrouter/free` ou os IDs forem iguais, o segundo estágio é omitido. Sem credencial válida do OpenRouter, apenas a OpenAI direta pode ser usada, com autorização e chave válidas.

Um ID inválido ou pago em um estágio ativo do OpenRouter bloqueia a geração antes da recuperação. Se ainda usa `openai/gpt-4.1-mini` como principal, substitua-o por um ID gratuito. Cada envio exige suporte aos parâmetros (`provider.require_parameters=true`), desativa o fallback interno (`allow_fallbacks=false`) e fixa [`provider.max_price`](https://openrouter.ai/docs/guides/routing/provider-selection#max-price) em zero para entrada, saída, requisição e imagem. A indisponibilidade de uma variante gratuita nunca remove o sufixo `:free`.

A geração envia a pergunta e as passagens a `https://openrouter.ai/api/v1/chat/completions`. O servidor lê os argumentos de uma única [chamada de função](https://openrouter.ai/docs/guides/features/tool-calling) declarativa, sem executar a função ou enviar uma segunda mensagem. A OpenAI direta usa Structured Outputs. Ambos os caminhos validam o mesmo esquema e os IDs antes de exibir trechos literais e fontes oficiais.

Cada estágio faz uma única tentativa de até 25 segundos, dentro do limite compartilhado de 120 segundos do chat, inclusive a recuperação. Falhas técnicas, como limite de requisições, modelo indisponível, erro de autenticação ou timeout da tentativa, e saídas estruturalmente inválidas ou truncadas permitem avançar com as mesmas passagens. Uma resposta válida, inclusive parcial, uma abstenção, o cancelamento ou o fim do prazo total encerram a sequência.

O evento `RAG evidence selection` registra em `generationAttempts` o provedor, o modelo informado na resposta (ou o solicitado quando indisponível), `requestedModel` quando diferente, uso informado, falha e motivo de cada fallback. Perguntas, trechos e erros brutos ficam fora do evento.

**A OpenAI direta pode gerar cobrança.** O limite de preço da geração no OpenRouter não se aplica aos embeddings nem à OpenAI direta.

O [transporte de embeddings do OpenRouter](https://openrouter.ai/docs/api/api-reference/embeddings/submit-an-embedding-request) usa `https://openrouter.ai/api/v1/embeddings` com `openai/text-embedding-3-small`. O transporte direto usa `text-embedding-3-small`. Ambos mantêm 1.536 dimensões e o espaço `chunks_te3s_1536_v1`. A escolha ocorre antes do envio. Falhas de embedding não acionam outro provedor e o ledger H11 mantém a reserva para consumo ambíguo. O fallback de geração não resolve falhas na recuperação.

**Validação pendente.** Antes de usar o OpenRouter com o corpus existente, uma execução autorizada deverá comparar os embeddings de consultas de controle, a similaridade e os resultados recuperados com a referência OpenAI, além de conferir o consumo no ledger. Os testes simulados verificam o contrato e não comprovam equivalência vetorial. Essa validação dispensa reingestão e reconstrução do grafo.

## Testes

Os testes padrão usam provedores simulados e dispensam credenciais de IA.

**Backend — na raiz:**

```bash
npm ci
npm test
npm run typecheck
npm run build
```

**Frontend — em `apps/web`:**

```bash
npm ci
npm run typecheck
npm run build
npx playwright install --with-deps --only-shell chromium
npm test
```

O Playwright inicia o frontend de produção local com Supabase Auth e Mastra simulados. Os cenários verificam autenticação, catálogo, streaming, citações, interrupções, ausência de retries e navegação responsiva. O CI também inclui integrações com PostgreSQL 17 e pgvector em ambiente descartável.

## Avaliação do motor de recuperação

O projeto mantém três conjuntos de perguntas de referência e relatórios versionados, incluindo experimentos com RAG vetorial, GraphRAG e diversificação por fonte.

| Métrica (Gold v3, 7 perguntas) | RAG vetorial (O.4) | GraphRAG (P.4) | GraphRAG refinado (Q.3) |
| --- | ---: | ---: | ---: |
| Recall@18 médio | 88,89% | 88,89% | 88,89% |
| MRR | 0,75 | 0,75 | 0,79 |
| Pontos essenciais integralmente sustentados | 4/13 | 7/13 | 6/13 |
| Respostas pertinentes completas | 0/6 | 2/6 | 2/6 |
| Respostas multidocumentais completas | 0/3 | 0/3 | 0/3 |
| Citações fiéis aos snapshots | 47/47 | 46/46 | 40/40 |
| Abstenção esperada | 1/1 | 1/1 | 1/1 |
| Latência mediana no cliente | 17,08 s | 14,92 s | 17,15 s |

Esses resultados são de uma amostra experimental pequena; **fidelidade literal das citações não equivale à correção ou completude da resposta**. O baseline do MVP mantém a estratégia GraphRAG refinada do Step Q.3. Consultas que exigem vários atos normativos e a sinalização de lacunas ainda precisam de revisão humana.

[Gold v1](eval/retrieval/gold-v1.jsonl) · [Gold v2](eval/retrieval/gold-v2.jsonl) · [Gold v3](eval/retrieval/gold-v3.jsonl) · [Relatório O.4](eval/retrieval/step-o-report.md) · [Relatório P.4](eval/retrieval/step-p-report.md) · [Relatório Q.3](eval/retrieval/step-q-hosted-report.md)

## Implantação

O frontend Next.js está hospedado em um projeto independente no Coolify, com o diretório base `/apps/web` e porta interna `3000`. A implantação utiliza a branch `master`, build Railpack e HTTPS. O backend Mastra Cloud continua associado à raiz do mesmo repositório.

Para um ambiente de hospedagem equivalente, execute a instalação e o build em `apps/web`, iniciando o servidor em uma interface alcançável pelo proxy com `npx next start --hostname 0.0.0.0 --port 3000`. Configure as cinco variáveis do frontend somente no runtime. Os scripts de execução local usam loopback.

O servidor usa OAuth com PKCE e cookies HttpOnly, SameSite Lax e Secure em HTTPS. O proxy da página, o chat e o catálogo validam a identidade com `getUser()` do Supabase Auth. Sair encerra a sessão local do Lastro. O backend mantém autenticação própria. O endpoint público de saúde e a readiness autenticada permitem verificar disponibilidade sem disparar consultas pagas.

## Documentação técnica

- [Especificação da ingestão](docs/specs/SPEC-rag-ingestion.md)
- [Decisões de arquitetura](docs/architecture/ADR-rag-ingestion.md)
- [Runbook de operação e gestão documental](docs/rag/h11-ops-runbook.md)
- [Corpus e procedência da LGPD](docs/rag/step-o-lgpd.md)
- [Arquitetura do grafo normativo](docs/rag/step-p-graphrag.md)
- [Avaliação final do ciclo de RAG vetorial](eval/retrieval/step-l-report.md)
- [Avaliação hospedada do GraphRAG refinado](eval/retrieval/step-q-hosted-report.md)

## Sobre o projeto

O Lastro LGPD é um projeto de portfólio voltado à engenharia de sistemas de IA fundamentados em documentos. Seu objetivo é tornar o conhecimento sobre proteção de dados mais acessível, rastreável e verificável.

O MVP é experimental e sem perfis próprios ou histórico persistente de conversas. Antes de uma disponibilização pública do produto, o acesso, a proteção de credenciais e as limitações da qualidade documental precisam ser reavaliados.
