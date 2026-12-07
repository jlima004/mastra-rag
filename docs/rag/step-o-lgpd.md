# Step O — LGPD no corpus experimental

O Step O adiciona `br-planalto-lei-13709-2018` ao catálogo e ao workflow
`document-ingestion` sobre o baseline `6916c802e35b7456d51e82243347389917cdd916`
(PR #51). A admissão experimental usa o pipeline de ingestão E2/H11 já
registrado no Mastra.

## Procedência e processamento

As requisições HTTPS diretas ao compilado do Planalto expiraram. Em 7 de
dezembro de 2026 às 18:26:39.454 em São Paulo, a aquisição do texto
atualizado da Câmara dos Deputados retornou HTTP 200 e 223.813 bytes de
HTML UTF-8. O Planalto segue como referência canônica e a Câmara consta
como origem efetiva no recibo, no catálogo, no preview e nas citações
derivadas da versão. [Referência canônica do Planalto](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm) · [Texto atualizado da Câmara](https://www2.camara.leg.br/legin/fed/lei/2018/lei-13709-14-agosto-2018-787077-normaatualizada-pl.html)

O HTML original e o recibo ficam na quarentena privada H9C. O
[manifesto experimental](../../src/mastra/rag/processing/mvp-corpus.ts)
fixa a data UTC, os hashes do HTML, do recibo, do texto normalizado, dos
blocos extraídos e dos locadores. O ID de versão selecionado é
`5455e83203b23c836e6d4bf6fbf73dba1cef50e4c11f6e876c4771bd96ad6479`.

O extrator `camara-lgpd-html@1` usa o parser e normalizador existentes.
Ele exclui o conteúdo binário do brasão da análise e conserva as alterações
citadas pelo art. 60 sob esse artigo. A normalização identifica parágrafos
e incisos com sufixo. O snapshot tem 530 blocos com offsets UTF-16
verificados e 458 locadores explícitos distintos, incluindo 81 artigos,
127 parágrafos, 225 incisos e 25 alíneas.

## Plano medido S512

| Lote | Chunks | Tokens medidos |
| --- | ---: | ---: |
| 1 | 128 | 26.719 |
| 2 | 11 | 2.257 |
| Total | 139 | 28.976 |

A reserva conservadora H11 é de **109.133 tokens**. Uma futura ingestão
hospedada a partir de uma projeção vazia requer **duas chamadas** de
`text-embedding-3-small` e admite uma tentativa por lote. Cada resolução
ANPD conserva seu limite de uma chamada. A comparação do catálogo S512
renderizado com o baseline produziu os mesmos hashes para ambas as resoluções.

## Evidência local

- PostgreSQL 17.12 descartável, pgvector 0.8.7 e provedor simulado.
- O catálogo mostrou a LGPD disponível e sem publicação. O preview
  conferiu a procedência, a versão e o plano com zero chamadas e zero
  registros novos no catálogo e no ledger. A API local autenticada
  listou os três documentos e retornou o mesmo plano pelo workflow.
- Entre os dois lotes havia 128 vetores da LGPD na projeção física e
  zero visíveis como publicação no catálogo. Após o segundo lote, o
  catálogo expôs 139 chunks e 139 vetores sob a versão congelada. As duas
  tentativas concluíram com `attempt_number=1` e 28.976 tokens reportados
  ao todo pelo simulador.
- A reexecução retornou `no_op`, com o mesmo chunk set e zero chamadas
  adicionais. Um cenário separado de 429 no primeiro lote registrou uma
  tentativa `unknown`, preservou a ausência de publicação e bloqueou
  a reexecução por reconciliação pendente.
- O [Gold v3](../../eval/retrieval/gold-v3.jsonl) contém sete perguntas,
  incluindo relações entre os três documentos e um caso fora do escopo.
  Os artigos esperados foram verificados no corpus normalizado e no
  S512 renderizado.

A execução deste passo foi local. A admissão experimental e a estimativa
de chamadas constam no [runbook H11](h11-ops-runbook.md).
