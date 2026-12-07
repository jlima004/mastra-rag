# Retrieval MVP da Resolução CD/ANPD 18/2024

O conjunto inicial contém nove perguntas. As referências do campo `gold` apontam
para artigos do anexo e usam peso 2 para artigos principais e 1 para artigos de
apoio. As etiquetas foram conferidas contra a publicação no Diário Oficial da
União. [Publicação oficial](https://bibliotecadigital.mj.gov.br/bitstream/1/13151/2/RES_ANPD_2024_18.pdf#page=1)

Em uma sessão autorizada, envie cada pergunta a `POST /internal/rag/retrieve`
com o bearer token do operador, `topK: 5` e
`sourceIds: ["br-anpd-res-18-2024"]`. Compare `citation.articleIds` com
`gold`, contando cada artigo uma vez. Registre Recall@5 e a posição da primeira
ocorrência relevante para as perguntas com `gold`. Para a pergunta fora do
escopo, registre os resultados à parte. É possível que a busca retorne os
vizinhos mais próximos mesmo para uma pergunta sem artigo relevante.

## Operação da rota

A rota exige a migração `rag_query_embedding_jobs`, o espaço
`chunks_te3s_1536_v1` ativo, a credencial existente de PostgreSQL do
`rag_app` e o token de operador. Em uma operação paga autorizada, configure
`OPENAI_API_KEY` e `RAG_QUERY_EMBEDDINGS_ENABLED=true` no servidor. O corpo
JSON recebe `query` com até 1.000 caracteres, `topK` de 1 a 20 e,
opcionalmente, até 20 IDs em cada filtro `sourceIds` e `documentIds`.
O escopo do operador é `public`. Os offsets de `citation.locator`
referem-se ao texto normalizado e usam índices UTF-16 com fim exclusivo.

Cada embedding usa uma tentativa no ledger H11, de finalidade `query`.
Falhas ambíguas mantêm a exposição reservada. Se o processo cair antes de
registrar o desfecho, a tentativa permanece `started` com reserva aberta.
Após confirmar o encerramento da execução, o operador pode fechar a reserva
e usar a reconciliação do ledger com evidência autorizada de consumo.

## Diagnóstico por turno no Studio

Abra o trace de **RAG documental** em **Observability → Traces** e consulte
os metadados do evento **RAG evidence selection**. O trace do agente oculta
entrada e saída. O evento registra:

- `configuredTopK` com a profundidade do agente definida no ambiente do servidor,
  `5` por padrão ou `18` para o experimento.
- `retrieval` com os resultados retornados na profundidade configurada, na
  ordem original, com rank, score, IDs de chunk, fonte, documento, versão e
  artigos do chunk. `passageIds` associa o resultado aos trechos candidatos.
  Um resultado com citação inválida recebe `rejection: invalid_citation`.
- `passages` com IDs, chunks e offsets das passagens, além da indicação de
  seleção. `points` associa cada ponto numerado às passagens aceitas e indica
  pontos sem referência válida. `rejectedReferences` identifica associações
  descartadas por referência inválida ou pelo limite de passagens.
- `outcome` com o desfecho do turno e `generationUsage` com os totais
  reportados pelo provedor, quando disponíveis.

Para medir Recall@K, compare a união de `retrieval[].articleIds` nos primeiros K
resultados com os campos `gold` de [gold-v1](gold-v1.jsonl) e
[gold-v2](gold-v2.jsonl). Compare os
chunks das passagens selecionadas com os mesmos artigos para inspecionar a
seleção. Quando um chunk contém múltiplos artigos, confira os offsets da
passagem antes de contar uma citação de artigo. O mapeamento por ponto
reflete os pontos identificados pelo modelo e a validade das referências.
A revisão da relevância e da completude continua necessária. Os testes locais
simulam retrieval e geração com ambos os golds.

Consulte a [avaliação de seleção do Step I](step-i-report.md) e o
[benchmark de profundidade do Step J](step-j-report.md) para os resultados em produção.

O [gold-v3](gold-v3.jsonl) complementa os dois conjuntos com sete perguntas
sobre a LGPD, suas relações com as Resoluções ANPD 15 e 18 e um caso fora
do escopo. Os artigos esperados foram conferidos nos três snapshots e no
corpus S512 renderizado. O Step O preparou o conjunto para avaliação futura.
[Fonte e resultados locais do Step O](../../docs/rag/step-o-lgpd.md)
