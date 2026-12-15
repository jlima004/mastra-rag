# H11-OPS — Ingestão vetorial controlada

A CLI usa o catálogo E2, o perfil S512 e `text-embedding-3-small` com 1536 dimensões e até 128 entradas. O limite para uma nova ingestão é de uma chamada por resolução ANPD e duas para a LGPD, com uma tentativa por lote e zero retries automáticos. O responsável deve aprovar separadamente a credencial, a ativação e a execução.

## Transporte de embeddings

Defina `RAG_EMBEDDING_PROVIDER` na sessão do operador antes do preflight e confira o provedor, modelo e endpoint retornados. Mantenha a mesma configuração até o postflight. A CLI recusa confirmação de outro provedor. Não há fallback de embeddings.

| Transporte | Credencial privada | Confirmação paga |
| --- | --- | --- |
| `openrouter` (padrão) | `OPENROUTER_API_KEY` | `--confirm-paid-openrouter` |
| `openai` | `OPENAI_API_KEY` | `--confirm-paid-openai` |

Os exemplos de execução e os controles de projeto abaixo exigem `RAG_EMBEDDING_PROVIDER=openai`. Para usar o OpenRouter, valide primeiro a compatibilidade com o corpus em uma operação autorizada, confira preço e limites na conta correspondente e faça a reconciliação nesse provedor. As estimativas H11 continuam usando a referência histórica da OpenAI.

## Projeto OpenAI e credencial

Na organização correta, abra o projeto **Rag-Mastra → Limits**. Confirme **USD 2/mês** com **Limit enforced**, alertas de **50%, 80%, 95%** e permissão apenas para **text-embedding-3-small**. Confirme **Pay as you go** e **Auto-reload OFF** em Billing. A configuração foi evidenciada pelo proprietário em 23/11/2026. Alertas notificam. O limite aplicado pode retornar 429 após atingir o gasto contabilizado, com atraso de propagação que permite pequeno excesso. Confirme também preço e limites atuais antes da chamada. As referências consultadas em 27/11/2026 indicam USD 0,02 por milhão de tokens e limites de 8.192 por entrada, 2.048 entradas e 300.000 tokens por requisição. [Modelo](https://developers.openai.com/api/docs/models/text-embedding-3-small) · [Embeddings](https://developers.openai.com/api/reference/resources/embeddings/methods/create) · [Limites](https://developers.openai.com/api/docs/guides/spend-limits).

Após aprovação, crie uma chave no projeto **Rag-Mastra**, preferencialmente de uma conta de serviço do projeto, com permissão **Restricted**, escrita somente para Embeddings e demais permissões em **None**. Confira o projeto escolhido na tela de criação. Guarde em cofre aprovado. Injete `OPENAI_API_KEY` exclusivamente no ambiente do processo operador. Use uma sessão privada e desabilite tracing de shell. Evite chat, argumentos, histórico, arquivos versionados, CI, logs e bundle. O preflight informa apenas se a credencial está presente. A identidade vem da custódia do projeto e a atribuição de uso será conferida depois da chamada. [Chaves e permissões de projeto](https://help.openai.com/en/articles/9186755-managing-your-work-in-platform-with-projects).

## Preflight e dry-run

Use o checkout revisado, Node **22.13+** ou **24**, e dependências do lockfile. Na sessão privada, disponibilize `POSTGRES_CONNECTION_STRING` com o [session pooler TLS da role rag_app](e1-runtime-dsn-readonly.md) e `SUPABASE_CA_CERT_BASE64` do projeto. Use verificação TLS e ambiente sem proxy nativo habilitado no Node. Confirme o project ref em Supabase → **Rag-Mastra → Connect** e exporte `H11_SUPABASE_PROJECT_REF` com esse valor. Defina `H11_SNAPSHOT_DIR` com o diretório privado que contém os três pares congelados de HTML e recibo.

```sh
npm run rag:h11:ops -- preflight
npm run rag:h11:ops -- dry-run "$H11_SNAPSHOT_DIR"
```

Cada invocação de `preflight` ou `dry-run` abre um cliente PostgreSQL dedicado no session pooler com a CA do projeto e valida o hostname. A primeira instrução SQL é `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;`. A CLI exige confirmação de `current_user` e `session_user` como `rag_app`, modo read-only e isolamento repeatable read. A sonda de runtime e as consultas de catálogo, ledger e preview usam esse cliente na mesma transação. A CLI confirma ou reverte a transação e encerra a conexão antes de reportar sucesso.

O proprietário e o Product Manager substituíram a exigência anterior de proteção no startup pela fronteira transacional explícita anterior à primeira consulta operacional. Essa fronteira protege os modos de leitura contra escrita acidental. A role `rag_app` conserva os privilégios de escrita delimitados pelo catálogo, grants e RLS do E2. Código com acesso à credencial pode abrir outra transação conforme esses privilégios. O comando `execute` continua a usar PgVector e as transações próprias do E2.

A verificação local em ambiente descartável tem escopo próprio. P2 hospedado e os gates G4 e G6 do H11-OPS-A dependem de uma verificação futura autorizada com a identidade `rag_app` no session pooler hospedado. Nessa sessão, registre somente a confirmação da fronteira, os resultados sanitizados do catálogo e ledger e as contagens do dry-run. A decisão de ativação e a autorização da primeira chamada paga são gates separados.

O dry-run valida recibos, hashes, identidades e contexto renderizado, consulta a projeção e estima reserva e custo com a posição atual do ledger. Em um banco vazio, confira os valores da tabela de execução. `building` e chave ausente são pendências operacionais. Investigue orçamento indisponível, tentativa ambígua, overage, job bloqueado e divergência do catálogo antes de continuar.

## Ativação administrativa

Após aprovação específica, confirme em **Connect → Direct connection** o projeto `mastra-rag`, o host `db.lmocjhpajhxegzobydau.supabase.co`, o banco `postgres` e a porta 5432. Obtenha a CA desse projeto, confira o histórico aplicado (incluindo `20261127135647`) e use um host operador com acesso à conexão direta. A sessão administrativa usa a CA local indicada por `H11_SUPABASE_CA_FILE` e prompt privado de senha.

```sh
env -u PGHOSTADDR PGSSLMODE=verify-full PGSSLROOTCERT="$H11_SUPABASE_CA_FILE" \
  psql -X -W -h db.lmocjhpajhxegzobydau.supabase.co -p 5432 -U postgres -d postgres \
  -f db/operator/h11_activate_embedding_space_candidate.sql
```

O SQL confirma a conexão, a migração, as políticas, a projeção e a ausência de outro espaço ativo. O único resultado do postflight deve ser `chunks_te3s_1536_v1`, OpenAI, `text-embedding-3-small`, versão 1, 1536, `cosine`, `vector`, `active`. Em seguida rode novamente o preflight e o dry-run como `rag_app`.

## Execução paga

Após autorização humana específica, confirme espaço `active`, credencial presente, orçamento disponível, ausência de tentativas ambíguas e admissão `eligible_for_confirmation` no dry-run. Para um documento novo, confira os valores do plano aprovado.

| Source ID | Chunks ausentes | Tokens medidos | Tokens de reserva | Lotes |
| --- | ---: | ---: | ---: | ---: |
| `br-anpd-res-18-2024` | 25 | 5.034 | 20.136 | 1 |
| `br-anpd-res-15-2024` | 40 | 9.863 | 39.452 | 1 |
| `br-planalto-lei-13709-2018` | 139 | 28.976 | 109.133 | 2 |

```sh
npm run rag:h11:ops -- execute br-anpd-res-15-2024 "$H11_SNAPSHOT_DIR" \
  --confirm-paid-openai --max-provider-calls=1
```

Para a LGPD, use o Source ID da tabela e `--max-provider-calls=2`. A CLI refaz o preflight para o documento selecionado. Uma projeção parcial ou um plano divergente gera `H11_PLAN_MISMATCH`. Quando a publicação vigente corresponde ao snapshot e sua projeção está completa, a reexecução retorna `no_op` sem chamada à OpenAI. Em uma nova ingestão, o E2 registra a reserva e cada tentativa antes do dispatch. A reserva conserva a margem H11. Uma falha interrompe a ingestão, inclusive em caso de 429 ou 5xx. Inspecione o ledger antes de nova ação.

## Postflight e reconciliação

- Confirme `published` no resultado e o mesmo `documentId`, `chunkSetId` e `jobId` no catálogo. Verifique `rag.ingestion_job` em `succeeded`, `rag.index_build` em `published` com `embedded_count` igual ao número aprovado de chunks e um apontador vigente em `rag.document_publication` para o chunk set.
- Confirme uma tentativa `succeeded` por lote em `rag.embedding_attempt`, com `attempt_number=1`, modelo por meio de `rag.embedding_reservation.model_id`, usage reportado e `reported_tokens <= reserved_tokens` da tentativa. A reserva deve estar fechada e manter o consumo contabilizado em `exposure_tokens` e `held_tokens`. Confira a contagem de `vector_id` distintos da tabela, todos em `public` e com `extensions.vector_dims(embedding)=1536`.
- Correlacione a janela UTC, projeto **Rag-Mastra**, chave provisionada, modelo e uso no painel de Usage da OpenAI quando seus registros estiverem atualizados. Se a atribuição permanecer incerta, suspenda o segundo documento. A confirmação exige evidência do provedor. [Painel de Usage](https://help.openai.com/en/articles/10478918-api-usage-dashboard).
- Para timeout, abort, erro de persistência, resultado ambíguo ou overage, preserve o job e a tentativa. Não reenvie a primeira chamada. Compare usage e exposição preservada e encaminhe ao operador administrativo, que pode encerrar um claim expirado e reconciliar pelo E2 quando houver evidência de consumo confirmado. Dados do upstream, chave e arquivos privados ficam no ambiente operador. [Contrato E2](../specs/SPEC-rag-ingestion.md#116-e2-mvp-local-execution).

## Workflow document-ingestion no Studio

1. Configure o token de operador `RAG_SERVER_API_TOKEN` e inicie o servidor com `npm run dev`. No Studio local, abra `http://localhost:4111/workflows?auth_header=Bearer%20<TOKEN>` com o token privado e selecione **document-ingestion**.
2. No painel **Run**, envie `{"sourceId":"br-planalto-lei-13709-2018","mode":"preview"}` no modo JSON. Acompanhe a validação da fonte e do snapshot, o plano S512 e o estado da publicação. Para as resoluções, use os respectivos Source IDs da tabela.
3. Em caso de autorização específica de execução, configure `RAG_DOCUMENT_INGESTION_PAID_ENABLED=true` no servidor e envie `{"sourceId":"br-anpd-res-15-2024","mode":"execute","confirmation":"confirm-document-ingestion"}` com o Source ID autorizado. O workflow refaz as verificações H11 antes de passar o documento ao E2 e aplica o limite de chamadas da fonte. A confirmação vale para o run iniciado e o fornecedor continua sujeito ao ledger H11. Uma publicação completa correspondente ao snapshot retorna `no_op` na reexecução. Em caso de falha, siga o procedimento de reconciliação acima.

Defina `RAG_DOCUMENT_SNAPSHOT_DIR` com o caminho absoluto da quarentena privada no ambiente do servidor. Use o diretório e os pares congelados de HTML e recibo com as permissões de custódia exigidas pelo H9C. A validação confere hashes, identidade e estrutura a cada execução. Sem o par, a etapa de snapshot retorna `SNAPSHOT_UNAVAILABLE`. O workflow guarda os dados da fonte apenas em memória durante o run e evita persistir snapshots de execução do Mastra. Um replay do Mastra não recupera a autorização para executar a etapa paga.

Consulte `GET /internal/rag/documents` com o mesmo token de operador. A rota lista as três fontes admitidas e consulta o catálogo E2 para obter versão publicada, data, contagens da publicação e status do último job de ingestão, com código de falha sanitizado quando aplicável. `snapshotAvailable` indica a presença dos arquivos no servidor. Para a LGPD, `officialSource` é a referência canônica no Planalto e `snapshotSource` identifica o texto atualizado da Câmara usado na ingestão. O catálogo continua consultável quando o host não dispõe dos arquivos.

### Studio com provedor simulado

Use o PostgreSQL 17 descartável com pgvector e o marcador do [harness E2](../../scripts/test-e2-local.sh). O teste do workflow exige um catálogo descartável vazio. Use uma instância separada dos demais testes E2 ou limpe os dados sintéticos da prova E1 nessa instância descartável antes de rodá-lo. Configure `RAG_DOCUMENT_SNAPSHOT_DIR` no shell com o diretório privado dos três pares.

```sh
node --experimental-strip-types --test scripts/test-document-ingestion-local.ts
npm run dev -- --dir scripts/step-n-studio --env /caminho/privado/step-n.env
```

No arquivo de ambiente privado, configure `RAG_DOCUMENT_SNAPSHOT_DIR` e `RAG_SERVER_API_TOKEN`. A opção `STEP_N_SIMULATED_EXECUTION=true` habilita **execute** apenas no servidor de demonstração. Use a mesma confirmação do exemplo. O servidor de demonstração se conecta exclusivamente à base descartável verificada pelo harness E2 e usa o provedor simulado. Confira as publicações com 40, 25 e 139 vetores e o `no_op` ao repetir cada operação. [Resultado do Step O](step-o-lgpd.md)
