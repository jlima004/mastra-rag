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
