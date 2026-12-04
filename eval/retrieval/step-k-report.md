# Step K · Avaliação da ampliação do contexto de retrieval

O agente em produção, com K=18, recuperou 16/16 artigos esperados e apresentou sustentação integral para 16/16 pontos do gold. 11/11 respostas foram completamente corretas e 3/3 perguntas multidocumentais tiveram evidência pertinente das duas fontes. O agente se absteve na pergunta fora do escopo.

## Execução

- Em 4 de dezembro de 2026, o ambiente de produção do projeto `mastra-rag-d7b8` executava o commit `4a8736dda608d50fb8370a871f525575c612deff`, com a PR #49 integrada. A API de controle do Mastra Cloud confirmou a gravação de `RAG_RETRIEVAL_TOP_K=18`, a preservação dos demais valores retornados e o reinício às 15:05:27 (São Paulo). O primeiro trace confirmou K=18 e 18 candidatos antes dos outros 11 envios.
- As 12 perguntas do [gold-v2](gold-v2.jsonl) foram enviadas literalmente, uma vez cada, na ordem original, entre 15:06:10 e 15:09:27 (São Paulo). SHA-256 `f09ed72903b349da6ad89b7bf1065c42f2b8a423c435124331995f34c4846b06`.
- O Opera confirmou acesso ao Studio. O conector disponível permite leitura e navegação. Os envios foram feitos pelo endpoint autenticado `POST /api/agents/rag/stream`. Os textos vêm dos eventos `text-delta`, e os rankings e seleções do evento `RAG evidence selection` correlacionado pelo trace do stream.
- Foram preservados `text-embedding-3-small`, `gpt-4.1-mini`, S512, `chunks_te3s_1536_v1`, o limite de oito passagens, 768 tokens de saída e zero retries. A rodada totalizou 24 chamadas pagas (12 embeddings e 12 gerações).

## Comparação

| Métrica | [Step I, K=5](step-i-report.md) | [Step J, prefixo K=18](step-j-report.md) | Step K, K=18 |
| --- | ---: | ---: | ---: |
| Recall médio | 81,82% | 100% | 100,00% |
| MRR | 1,0000 | 1,0000 | 1,0000 |
| Artigos esperados recuperados | 12/16 | 16/16 | 16/16 (100,0%) |
| Precisão por chunk com artigo esperado | 19/55 (34,55%) | 28/198 (14,14%) | 28/198 (14,14%) |
| Artigos esperados nas citações | 12/16 | — | 16/16 (100,0%) |
| Artigos com evidência que sustenta integralmente o ponto | 12/16 | — | 16/16 (100,0%) |
| Respostas completamente corretas | 7/11 | — | 11/11 (100,0%) |
| Perguntas multidocumentais com suporte das duas fontes | 1/3 | — | 3/3 (100,0%) |
| Perguntas multidocumentais completamente corretas | 1/3 | — | 3/3 (100,0%) |
| Parciais com aviso correto | 3/4 | — | Nenhuma resposta parcial |
| Falsos avisos entre corretas | 1/7 | — | 7/11 (63,6%) |
| Fidelidade das citações | 66/66 | — | 74/74 (100,0%) |
| Abstenção fora do escopo | 1/1 | — | 1/1 (100,0%) |
| Mediana no agente / no cliente | 11,32 s / 12,03 s | — | 12,58 s / 13,00 s |
| Embeddings / tokens | 12 / 418 | 12 / 418 | 12 / 418 |
| Geração, entrada / saída / total | 15.698 / 1.280 / 16.978 | — | 38.066 / 1.786 / 39.852 |

O Recall é a média por pergunta, o MRR usa o primeiro candidato que contém um artigo esperado e a precisão divide os chunks com artigo esperado pelo total de chunks recuperados. As três métricas excluem a pergunta fora do escopo e usam metadados. As evidências finais são julgadas pelo texto nos offsets UTF-16 e pelos pontos essenciais do gold, conservando separadas a presença do artigo e sua sustentação. A fidelidade textual é verificada contra os snapshots congelados. O Step J mediu retrieval e projetou o contexto, sem geração. O Step H registra o histórico de qualidade em K=5. [Step H](step-h-report.md)

O agente retornou 216 candidatos (18 por pergunta), dos quais 8 foram rejeitados na preparação de citações. Preparou 822 passagens (68,5 por pergunta) e selecionou 74 (6,2 por pergunta, faixa 0–8). Em relação ao Step I, o total de geração subiu 22.874 tokens (134,73%), com 22.368 tokens adicionais de entrada e 506 de saída. O consumo de embeddings foi de 418 tokens nas duas rodadas. A diferença de mediana foi 1,26 s no agente e 0,97 s no cliente.

Todos os sete falsos avisos coincidiram com oito passagens selecionadas e referências adicionais recusadas por `selection_limit`. Em três desses casos, todos os pontos numerados tinham pelo menos uma referência aceita. O aviso foi disparado pelo descarte de referências excedentes mesmo com cobertura integral dos pontos essenciais do gold.

O ranking coincidiu com o prefixo do Step J em 215/216 posições por ID de chunk. A única troca foi em `anpd18-01`, cujo rank 18 passou a ser ocupado pelo chunk que estava no rank 19 do Step J. O art. 3 permaneceu no rank 1. A maior variação absoluta de score para chunks presentes nos dois rankings foi 0,00049248. O Step J projetou 2.823 tokens em média para o conteúdo JSON com K=18. O Step K mediu 3.172,2 tokens médios de entrada do provedor, incluindo o conteúdo, as instruções e o esquema.

## Resultado por pergunta

| Pergunta | Classificação | Artigos esperados | Esperados no top 18 | Artigos citados | Primeiro rank | Aviso parcial | Passagens selecionadas e fiéis | Agente / cliente | Embedding | Geração entrada / saída / total |
| --- | --- | --- | --- | --- | ---: | --- | ---: | ---: | ---: | ---: |
| anpd18-01 | Correta | 18/2024 art. 3 | 18/2024 art. 3 | 18/2024 art. 3, 18/2024 art. 5, 18/2024 art. 4, 18/2024 art. 8, 18/2024 art. 9 | 1 | Sim | 8/8 | 19,59 s / 20,16 s | 14 | 2381 / 235 / 2616 |
| anpd18-02 | Correta | 18/2024 art. 4 | 18/2024 art. 4 | 18/2024 art. 4, 18/2024 art. 3, 18/2024 art. 15 | 1 | Sim | 8/8 | 13,76 s / 16,06 s | 24 | 2633 / 114 / 2747 |
| anpd18-05 | Correta | 18/2024 art. 14, 18/2024 art. 7 | 18/2024 art. 14, 18/2024 art. 7 | 18/2024 art. 14, 18/2024 art. 13, 18/2024 art. 7 | 1 | Não | 3/3 | 12,26 s / 12,67 s | 21 | 2717 / 81 / 2798 |
| anpd18-07 | Correta | 18/2024 art. 11, 18/2024 art. 17 | 18/2024 art. 11, 18/2024 art. 17 | 18/2024 art. 11, 18/2024 art. 17, 18/2024 art. 15 | 1 | Sim | 8/8 | 14,57 s / 15,07 s | 26 | 3098 / 288 / 3386 |
| anpd15-01 | Correta | 15/2024 art. 5 | 15/2024 art. 5 | 15/2024 art. 5 | 1 | Não | 8/8 | 13,14 s / 13,35 s | 49 | 3601 / 104 / 3705 |
| anpd15-02 | Correta | 15/2024 art. 6 | 15/2024 art. 6 | 15/2024 art. 6 | 1 | Sim | 8/8 | 13,03 s / 13,61 s | 36 | 3291 / 238 / 3529 |
| anpd15-03 | Correta | 15/2024 art. 9 | 15/2024 art. 9 | 15/2024 art. 9, 15/2024 art. 6 | 1 | Sim | 8/8 | 12,48 s / 12,71 s | 42 | 3491 / 127 / 3618 |
| anpd15-04 | Correta | 15/2024 art. 10 | 15/2024 art. 10 | 15/2024 art. 10, 15/2024 art. 6, 15/2024 art. 4, 15/2024 art. 17, 15/2024 art. 16 | 1 | Sim | 8/8 | 12,67 s / 13,12 s | 37 | 3445 / 208 / 3653 |
| multi-01 | Correta | 15/2024 art. 6, 18/2024 art. 17 | 15/2024 art. 6, 18/2024 art. 17 | 15/2024 art. 6, 18/2024 art. 17 | 1 | Não | 4/4 | 10,66 s / 11,31 s | 56 | 3080 / 67 / 3147 |
| multi-02 | Correta | 15/2024 art. 10, 18/2024 art. 16 | 15/2024 art. 10, 18/2024 art. 16 | 15/2024 art. 10, 18/2024 art. 16 | 1 | Não | 3/3 | 10,62 s / 10,95 s | 43 | 3465 / 69 / 3534 |
| multi-03 | Correta | 18/2024 art. 9, 15/2024 art. 9 | 18/2024 art. 9, 15/2024 art. 9 | 18/2024 art. 9, 15/2024 art. 9, 15/2024 art. 6 | 1 | Sim | 8/8 | 12,39 s / 12,88 s | 51 | 3358 / 230 / 3588 |
| anpd18-09 | Abstenção | — | — | — | — | Não | — | 10,19 s / 10,51 s | 19 | 3506 / 25 / 3531 |

## Diagnóstico das evidências

| Pergunta | Artigo | Rank no Step J | Rank no Step K | Resultado e etapa |
| --- | --- | ---: | ---: | --- |
| anpd18-05 | 18/2024 art. 7 | 8 | 8 | Selecionado o caput, com os critérios de qualificação. |
| anpd18-07 | 18/2024 art. 17 | 8 | 8 | Selecionada a regra expressa sobre a responsabilidade perante a ANPD. |
| multi-01 | 18/2024 art. 17 | 18 | 18 | Selecionada a passagem do art. 17, que sustenta a regra de responsabilidade. |
| multi-02 | 18/2024 art. 16 | 9 | 9 | Selecionados o caput e o inciso I, com o papel do encarregado no registro. |

## Diagnóstico e respostas integrais

O evento `RAG evidence selection` identifica os candidatos e os IDs das passagens no próprio turno. Os pontos registrados são numerados e seus rótulos ficam ocultos. O status `supported` indica que uma referência passou pela validação estrutural. A revisão de suporte documental usa o texto e os offsets. IDs candidatos ausentes da seleção ficam registrados como não selecionados, e rejeições de validação usam os motivos explícitos da telemetria. Os IDs de passagem valem apenas dentro de cada pergunta.

### anpd18-01

Como deve ser formalizada a indicação do encarregado?

**Revisão.** O caput e o § 1º do art. 3 sustentam o ato formal, seu conteúdo e a designação inequívoca em documento escrito, datado e assinado. Os demais dispositivos são acessórios. O aviso de parcialidade é falso para o gold.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `d888a48f0ec4dcc70894b448ae93818e` · `partial`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.66772699042612 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 3 | `16cedfcfb097323d7f2a08acdb27b4417995917a88bfd1aa39ed74f0440a3ec5` | 1, 2, 3, 4 |
| 2 | 0.63984875779446 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 6 | `7ae11a26bdb5dbfa5a3c6c35a2c554434af7e471477f111e296ebf9c72be6307` | 5 |
| 3 | 0.625531990615547 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 12 | `fe4623e2ee98e95d63cc04bbb4c424dba1a9eb606974ea30ea0ccac22181414a` | 6, 7, 8 |
| 4 | 0.623755743877732 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 5 | `13de8ad1e39bcd95410d66fff67613fa3ec28ad9c536af9b4f8a331ef6ce0a01` | 9, 10, 11, 12 |
| 5 | 0.597332968957798 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 4 | `ac93e057554355ac78686d4d2583be45889b7e10e57abde202c28de57da20d06` | 13, 14 |
| 6 | 0.586852042848906 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 14 | `7fee2de510625add79ab8760427fd808fec5eecd06f27a6fc0e5a81447cd0b4c` | 15 |
| 7 | 0.586643942676609 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 13 | `502d4fd1e50002286bea6146aa38a8b66549e9fb0712a5831f5899ff66e20be6` | 16 |
| 8 | 0.56864118804269 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 1 | `b11ace9aa8d9859649933322556b88d2afbd00be15b157f96454c197237c4411` | 17 |
| 9 | 0.554795371996673 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 21 | `b1ff82a0ec8c30aac204ccf69526d87629a0d125eea2c363d33fd2be259367fc` | 18, 19, 20, 21, 22 |
| 10 | 0.544619103430294 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 20 | `b914b0aa24e3823b37b7fb691ba6b720fdcb407bce732ca87b4eaac3ce5f7f8f` | 23 |
| 11 | 0.542369067427427 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 18 | `5c55227d786b001562dab8aa76bfa03e7bc0ea0ad861db33736be52ac8fe9b1b` | 24 |
| 12 | 0.530716130627585 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 8 | `d64c53b9080ec809c4333b31cca2da1a8bd14b1c1ac49982bc2a26973df77764` | 25 |
| 13 | 0.51995596050042 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 15 | `4616b080f457adac3b88c69f3eadabe64eb555fe5c160d7ba43cc5744f499841` | 26, 27, 28, 29, 30, 31, 32, 33, 34 |
| 14 | 0.519683647135032 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 7 | `1e5adc5bc81786dfd2dde8ed392089f0ec6e414b89b3bb95e9fe2d553ac78d86` | 35 |
| 15 | 0.51389585988473 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 17 | `475fe70f58bfbe5675ebb3259d1d30ac56a4d73cde10e5e8b3fa5ffeb474a291` | 36 |
| 16 | 0.51357652849034 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 9 | `eda6aabe6e395775834ee848f6fd59526ccb7ebb484de43a93ee7ea3a55777c4` | 37, 38, 39, 40, 41, 42 |
| 17 | 0.511056591775792 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · — | `6aff0a8465fc1620821b23e864fe31f3d8bf50123892d1a1df240a8fdabc8b5f` | — · invalid_citation |
| 18 | 0.504241852238042 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 10 | `75f81a34d836ff7c8c3de281f22114ed8b669f08a7fb5113d3da50c04e309b6a` | 43, 44, 45, 46, 47, 48 |

- **Selecionadas** #1 (rank 1, 18/2024 art. 3, offsets 2431–2600), #2 (rank 1, 18/2024 art. 3, offsets 2602–2825), #3 (rank 1, 18/2024 art. 3, offsets 2827–2911), #9 (rank 4, 18/2024 art. 5, offsets 3535–3869), #10 (rank 4, 18/2024 art. 5, offsets 3871–4041), #13 (rank 5, 18/2024 art. 4, offsets 3232–3356), #25 (rank 12, 18/2024 art. 8, offsets 5296–5420), #37 (rank 16, 18/2024 art. 9, offsets 5422–5678).
- **Candidatas não selecionadas** 4, 5, 6, 7, 8, 11, 12, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48.
- **Referências rejeitadas na validação** ponto 6, referência 3 (#38), `selection_limit`, ponto 6, referência 4 (#39), `selection_limit`, ponto 6, referência 5 (#40), `selection_limit`, ponto 6, referência 6 (#41), `selection_limit`, ponto 6, referência 7 (#42), `selection_limit`, ponto 7, referência 1 (#5), `selection_limit`.
- **Pontos na telemetria** 1 `supported` (1), 2 `supported` (2), 3 `supported` (3), 4 `supported` (9, 10), 5 `supported` (13), 6 `supported` (25, 37), 7 `unsupported` (—).

**Resposta integral**

Resposta parcial. Há pontos identificados ou referências propostas sem sustentação documental validada.

> “Art\. 3º A indicação do encarregado deve ser realizada por ato formal do agente de tratamento, do qual constem as formas de atuação e as atividades a serem desempenhadas\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 3 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 2431–2600

> “§ 1º Entende\-se por ato formal o documento escrito, datado e assinado, que, de maneira clara e inequívoca, demonstre a intenção do agente de tratamento em designar como encarregado uma pessoa natural ou uma pessoa jurídica\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 3 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 2602–2825

> “§ 2º O documento referido no caput deverá ser apresentado à ANPD, quando solicitado\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 3 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 2827–2911

> “Art\. 5º As pessoas jurídicas de direito público referidas no art\. 1º, parágrafo único, da Lei nº 12\.527, de 18 de novembro de 2011, deverão indicar encarregado quando realizarem operações de tratamento de dados pessoais, recaindo a indicação, preferencialmente, sobre servidores ou empregados públicos detentores de reputação ilibada\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 5 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 3535–3869

> “§ 1º A indicação deverá ser publicada em Diário Oficial da União, do Estado, do Distrito Federal ou do Município, a depender da esfera de atuação do agente de tratamento\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 5 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 3871–4041

> “Art\. 4º Nas ausências, impedimentos e vacâncias do encarregado, a função será exercida por substituto formalmente designado\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 4 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 3232–3356

> “Art\. 8º O agente de tratamento deverá divulgar e manter atualizadas a identidade e as informações de contato do encarregado\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 8 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 5296–5420

> “Art\. 9º A identidade e as informações de contato do encarregado deverão ser divulgadas publicamente, de forma clara e objetiva, em local de destaque e de fácil acesso, no sítio eletrônico do agente de tratamento, ressalvada a hipótese do § 3º deste artigo\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 9 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 5422–5678

### anpd18-02

Se o encarregado sair de férias, quem atende os titulares e a ANPD?

**Revisão.** O caput e o parágrafo único do art. 4 sustentam o substituto formal e a continuidade do atendimento a titulares e à ANPD. O aviso de parcialidade é falso para o gold.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `0b849a442f9a92a24a07e4b38f702805` · `partial`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.720362768626744 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 4 | `ac93e057554355ac78686d4d2583be45889b7e10e57abde202c28de57da20d06` | 1, 2 |
| 2 | 0.642817193741813 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 15 | `4616b080f457adac3b88c69f3eadabe64eb555fe5c160d7ba43cc5744f499841` | 3, 4, 5, 6, 7, 8, 9, 10, 11 |
| 3 | 0.637483099080919 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 13 | `502d4fd1e50002286bea6146aa38a8b66549e9fb0712a5831f5899ff66e20be6` | 12 |
| 4 | 0.627260130308246 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 6 | `7ae11a26bdb5dbfa5a3c6c35a2c554434af7e471477f111e296ebf9c72be6307` | 13 |
| 5 | 0.615887455501217 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 1 | `b11ace9aa8d9859649933322556b88d2afbd00be15b157f96454c197237c4411` | 14 |
| 6 | 0.613630432548989 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 12 | `fe4623e2ee98e95d63cc04bbb4c424dba1a9eb606974ea30ea0ccac22181414a` | 15, 16, 17 |
| 7 | 0.610635252225369 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 17 | `475fe70f58bfbe5675ebb3259d1d30ac56a4d73cde10e5e8b3fa5ffeb474a291` | 18 |
| 8 | 0.600859715055213 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 14 | `7fee2de510625add79ab8760427fd808fec5eecd06f27a6fc0e5a81447cd0b4c` | 19 |
| 9 | 0.600543626960997 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 3 | `16cedfcfb097323d7f2a08acdb27b4417995917a88bfd1aa39ed74f0440a3ec5` | 20, 21, 22, 23 |
| 10 | 0.596980000832644 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 16 | `3beea1af959e440193bb2f09e56d08579ca614031e58e96b3f572de88520f9c9` | 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35 |
| 11 | 0.590588375043294 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art2 | `21d805db3cbd2268f1198d6702c8e47ce5d619930074808895c4e5257a023f1d` | 36, 37, 38 |
| 12 | 0.580316956868545 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 18 | `5c55227d786b001562dab8aa76bfa03e7bc0ea0ad861db33736be52ac8fe9b1b` | 39 |
| 13 | 0.579545368402595 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 21 | `b1ff82a0ec8c30aac204ccf69526d87629a0d125eea2c363d33fd2be259367fc` | 40, 41, 42, 43, 44 |
| 14 | 0.575695567238163 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 8 | `d64c53b9080ec809c4333b31cca2da1a8bd14b1c1ac49982bc2a26973df77764` | 45 |
| 15 | 0.57454456658645 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 20 | `b914b0aa24e3823b37b7fb691ba6b720fdcb407bce732ca87b4eaac3ce5f7f8f` | 46 |
| 16 | 0.569808401777266 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 5 | `13de8ad1e39bcd95410d66fff67613fa3ec28ad9c536af9b4f8a331ef6ce0a01` | 47, 48, 49, 50 |
| 17 | 0.569588954132213 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 9 | `eda6aabe6e395775834ee848f6fd59526ccb7ebb484de43a93ee7ea3a55777c4` | 51, 52, 53, 54, 55, 56 |
| 18 | 0.568572891789881 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 7 | `1e5adc5bc81786dfd2dde8ed392089f0ec6e414b89b3bb95e9fe2d553ac78d86` | 57 |

- **Selecionadas** #1 (rank 1, 18/2024 art. 4, offsets 3232–3356), #2 (rank 1, 18/2024 art. 4, offsets 3358–3533), #20 (rank 9, 18/2024 art. 3, offsets 2431–2600), #21 (rank 9, 18/2024 art. 3, offsets 2602–2825), #22 (rank 9, 18/2024 art. 3, offsets 2827–2911), #4 (rank 2, 18/2024 art. 15, offsets 8299–8408), #5 (rank 2, 18/2024 art. 15, offsets 8410–8466), #8 (rank 2, 18/2024 art. 15, offsets 8743–8979).
- **Candidatas não selecionadas** 3, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57.
- **Referências rejeitadas na validação** ponto 4, referência 4 (#9), `selection_limit`, ponto 4, referência 5 (#10), `selection_limit`, ponto 4, referência 6 (#11), `selection_limit`.
- **Pontos na telemetria** 1 `supported` (1, 2), 2 `supported` (1, 2), 3 `supported` (20, 21, 22), 4 `supported` (4, 5, 8).

**Resposta integral**

Resposta parcial. Há pontos identificados ou referências propostas sem sustentação documental validada.

> “Art\. 4º Nas ausências, impedimentos e vacâncias do encarregado, a função será exercida por substituto formalmente designado\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 4 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 3232–3356

> “Parágrafo único\. As situações referidas no caput não poderão consistir em obstáculos para o exercício dos direitos dos titulares ou para o atendimento às comunicações da ANPD\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 4 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 3358–3533

> “Art\. 3º A indicação do encarregado deve ser realizada por ato formal do agente de tratamento, do qual constem as formas de atuação e as atividades a serem desempenhadas\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 3 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 2431–2600

> “§ 1º Entende\-se por ato formal o documento escrito, datado e assinado, que, de maneira clara e inequívoca, demonstre a intenção do agente de tratamento em designar como encarregado uma pessoa natural ou uma pessoa jurídica\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 3 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 2602–2825

> “§ 2º O documento referido no caput deverá ser apresentado à ANPD, quando solicitado\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 3 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 2827–2911

> “I \- aceitar reclamações e comunicações dos titulares, prestar esclarecimentos e adotar providências cabíveis;”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 15 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 8299–8408

> “II \- receber comunicações da ANPD e adotar providências;”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 15 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 8410–8466

> “Parágrafo único\. Ao receber comunicações da ANPD, o encarregado deverá adotar as medidas necessárias para o atendimento da solicitação e para o fornecimento das informações pertinentes, adotando, entre outras, as seguintes providências\:”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 15 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 8743–8979

### anpd18-05

Que certificado ou formação específica eu preciso ter para trabalhar como encarregado?

**Revisão.** O art. 14 dispensa inscrição, certificação e formação específica. O art. 7 sustenta a definição de qualificações pelo agente de tratamento em função do conhecimento e do contexto, volume e risco.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `941bd87095b80d0a1a669340a801826f` · `answered`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.634919886183211 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 14 | `7fee2de510625add79ab8760427fd808fec5eecd06f27a6fc0e5a81447cd0b4c` | 1 |
| 2 | 0.573976307273886 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 12 | `fe4623e2ee98e95d63cc04bbb4c424dba1a9eb606974ea30ea0ccac22181414a` | 2, 3, 4 |
| 3 | 0.530573504364037 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 13 | `502d4fd1e50002286bea6146aa38a8b66549e9fb0712a5831f5899ff66e20be6` | 5 |
| 4 | 0.526499963726654 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 3 | `16cedfcfb097323d7f2a08acdb27b4417995917a88bfd1aa39ed74f0440a3ec5` | 6, 7, 8, 9 |
| 5 | 0.524263694176867 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 5 | `13de8ad1e39bcd95410d66fff67613fa3ec28ad9c536af9b4f8a331ef6ce0a01` | 10, 11, 12, 13 |
| 6 | 0.52205924306602 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 21 | `b1ff82a0ec8c30aac204ccf69526d87629a0d125eea2c363d33fd2be259367fc` | 14, 15, 16, 17, 18 |
| 7 | 0.519342489575256 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 6 | `7ae11a26bdb5dbfa5a3c6c35a2c554434af7e471477f111e296ebf9c72be6307` | 19 |
| 8 | 0.518649841402573 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 7 | `1e5adc5bc81786dfd2dde8ed392089f0ec6e414b89b3bb95e9fe2d553ac78d86` | 20 |
| 9 | 0.5172924145339 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 1 | `b11ace9aa8d9859649933322556b88d2afbd00be15b157f96454c197237c4411` | 21 |
| 10 | 0.506633346736075 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 18 | `5c55227d786b001562dab8aa76bfa03e7bc0ea0ad861db33736be52ac8fe9b1b` | 22 |
| 11 | 0.498178314751196 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 4 | `ac93e057554355ac78686d4d2583be45889b7e10e57abde202c28de57da20d06` | 23, 24 |
| 12 | 0.496232506525039 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · — | `6aff0a8465fc1620821b23e864fe31f3d8bf50123892d1a1df240a8fdabc8b5f` | — · invalid_citation |
| 13 | 0.492854320355313 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 20 | `b914b0aa24e3823b37b7fb691ba6b720fdcb407bce732ca87b4eaac3ce5f7f8f` | 25 |
| 14 | 0.487621445506161 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 10 | `75f81a34d836ff7c8c3de281f22114ed8b669f08a7fb5113d3da50c04e309b6a` | 26, 27, 28, 29, 30, 31 |
| 15 | 0.48067374637408 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 15 | `4616b080f457adac3b88c69f3eadabe64eb555fe5c160d7ba43cc5744f499841` | 32, 33, 34, 35, 36, 37, 38, 39, 40 |
| 16 | 0.479907528417565 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 19 | `af56d2f27bb15c8cce22f493160d7295fdff5366d2ce22d442d3d74bc6db94fe` | 41, 42, 43, 44, 45 |
| 17 | 0.478785501660884 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 16 | `3beea1af959e440193bb2f09e56d08579ca614031e58e96b3f572de88520f9c9` | 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57 |
| 18 | 0.475464140631869 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 8 | `d64c53b9080ec809c4333b31cca2da1a8bd14b1c1ac49982bc2a26973df77764` | 58 |

- **Selecionadas** #1 (rank 1, 18/2024 art. 14, offsets 8042–8200), #5 (rank 3, 18/2024 art. 13, offsets 7905–8040), #20 (rank 8, 18/2024 art. 7, offsets 4922–5225).
- **Candidatas não selecionadas** 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58.
- **Referências rejeitadas na validação** nenhuma.
- **Pontos na telemetria** 1 `supported` (1), 2 `supported` (5), 3 `supported` (20).

**Resposta integral**

> “Art\. 14\. O exercício da atividade de encarregado não pressupõe a inscrição em qualquer entidade nem qualquer certificação ou formação profissional específica\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 14 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 8042–8200

> “Art\. 13\. O encarregado deverá ser capaz de comunicar\-se com os titulares e com a ANPD, de forma clara e precisa e em língua portuguesa\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 13 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 7905–8040

> “Art\. 7º Cabe ao agente de tratamento estabelecer as qualificações profissionais necessárias para o desempenho das atribuições do encarregado, considerando seus conhecimentos sobre a legislação de proteção de dados pessoais, bem como o contexto, o volume e o risco das operações de tratamento realizadas\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 7 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 4922–5225

### anpd18-07

Quem responde pela conformidade do tratamento e o encarregado assume essa responsabilidade perante a ANPD?

**Revisão.** O art. 11 atribui a conformidade ao agente de tratamento e o art. 17 preserva a responsabilidade pela conformidade do tratamento do controlador perante a ANPD. O aviso de parcialidade é falso para o gold.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `66a245572927ec086ed47d75ca2f716a` · `partial`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.710689758706215 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 11 | `2f1f37fb0b45c5575ebb1a6c32763c3f9dcf50de15fe5139b5863f30e06ceb88` | 1 |
| 2 | 0.708556974938343 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 15 | `4616b080f457adac3b88c69f3eadabe64eb555fe5c160d7ba43cc5744f499841` | 2, 3, 4, 5, 6, 7, 8, 9, 10 |
| 3 | 0.700425577580827 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 16 | `3beea1af959e440193bb2f09e56d08579ca614031e58e96b3f572de88520f9c9` | 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22 |
| 4 | 0.699213129020511 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 3 | `16cedfcfb097323d7f2a08acdb27b4417995917a88bfd1aa39ed74f0440a3ec5` | 23, 24, 25, 26 |
| 5 | 0.689540243756678 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 6 | `7ae11a26bdb5dbfa5a3c6c35a2c554434af7e471477f111e296ebf9c72be6307` | 27 |
| 6 | 0.688560912028872 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 10 | `75f81a34d836ff7c8c3de281f22114ed8b669f08a7fb5113d3da50c04e309b6a` | 28, 29, 30, 31, 32, 33 |
| 7 | 0.684642227073989 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 7 | `1e5adc5bc81786dfd2dde8ed392089f0ec6e414b89b3bb95e9fe2d553ac78d86` | 34 |
| 8 | 0.679916743646245 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 17 | `475fe70f58bfbe5675ebb3259d1d30ac56a4d73cde10e5e8b3fa5ffeb474a291` | 35 |
| 9 | 0.669335033775204 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 2 | `6505a2ee84329e5dca88d3810ef5075ba06dc09f70c2f95aa87a08789bc51233` | 36, 37, 38, 39, 40, 41, 42, 43, 44 |
| 10 | 0.666316714025822 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 4 | `ac93e057554355ac78686d4d2583be45889b7e10e57abde202c28de57da20d06` | 45, 46 |
| 11 | 0.658750763897596 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 5 | `13de8ad1e39bcd95410d66fff67613fa3ec28ad9c536af9b4f8a331ef6ce0a01` | 47, 48, 49, 50 |
| 12 | 0.65788991286721 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 8 | `d64c53b9080ec809c4333b31cca2da1a8bd14b1c1ac49982bc2a26973df77764` | 51 |
| 13 | 0.651633776187231 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 9 | `eda6aabe6e395775834ee848f6fd59526ccb7ebb484de43a93ee7ea3a55777c4` | 52, 53, 54, 55, 56, 57 |
| 14 | 0.648803834237718 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 20 | `b914b0aa24e3823b37b7fb691ba6b720fdcb407bce732ca87b4eaac3ce5f7f8f` | 58 |
| 15 | 0.646600260338522 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 13 | `502d4fd1e50002286bea6146aa38a8b66549e9fb0712a5831f5899ff66e20be6` | 59 |
| 16 | 0.644957913903486 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 12 | `fe4623e2ee98e95d63cc04bbb4c424dba1a9eb606974ea30ea0ccac22181414a` | 60, 61, 62 |
| 17 | 0.639084631227175 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art1 | `07be581e1fdb8f7062440e4f3dddb6bb0a700ac494e6283725946164a3bac5be` | 63 |
| 18 | 0.635201356000352 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 21 | `b1ff82a0ec8c30aac204ccf69526d87629a0d125eea2c363d33fd2be259367fc` | 64, 65, 66, 67, 68 |

- **Selecionadas** #1 (rank 1, 18/2024 art. 11, offsets 7520–7673), #35 (rank 8, 18/2024 art. 17, offsets 10880–11104), #2 (rank 2, 18/2024 art. 15, offsets 8246–8297), #3 (rank 2, 18/2024 art. 15, offsets 8299–8408), #4 (rank 2, 18/2024 art. 15, offsets 8410–8466), #5 (rank 2, 18/2024 art. 15, offsets 8468–8622), #6 (rank 2, 18/2024 art. 15, offsets 8624–8741), #7 (rank 2, 18/2024 art. 15, offsets 8743–8979).
- **Candidatas não selecionadas** 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68.
- **Referências rejeitadas na validação** ponto 2, referência 7 (#8), `selection_limit`, ponto 2, referência 8 (#9), `selection_limit`, ponto 2, referência 9 (#10), `selection_limit`, ponto 2, referência 10 (#11), `selection_limit`, ponto 2, referência 11 (#12), `selection_limit`, ponto 2, referência 12 (#13), `selection_limit`, ponto 2, referência 13 (#14), `selection_limit`, ponto 2, referência 14 (#15), `selection_limit`, ponto 2, referência 15 (#16), `selection_limit`, ponto 2, referência 16 (#17), `selection_limit`, ponto 2, referência 17 (#18), `selection_limit`, ponto 2, referência 18 (#19), `selection_limit`, ponto 2, referência 19 (#20), `selection_limit`, ponto 2, referência 20 (#21), `selection_limit`, ponto 2, referência 21 (#22), `selection_limit`, ponto 3, referência 1 (#23), `selection_limit`, ponto 3, referência 2 (#24), `selection_limit`, ponto 3, referência 3 (#25), `selection_limit`, ponto 3, referência 4 (#26), `selection_limit`, ponto 4, referência 1 (#27), `selection_limit`, ponto 4, referência 2 (#37), `selection_limit`, ponto 4, referência 3 (#39), `selection_limit`, ponto 4, referência 4 (#41), `selection_limit`, ponto 4, referência 5 (#42), `selection_limit`, ponto 5, referência 1 (#28), `selection_limit`, ponto 5, referência 2 (#29), `selection_limit`, ponto 5, referência 3 (#30), `selection_limit`, ponto 5, referência 4 (#31), `selection_limit`, ponto 5, referência 5 (#32), `selection_limit`, ponto 5, referência 6 (#33), `selection_limit`, ponto 6, referência 1 (#51), `selection_limit`, ponto 6, referência 2 (#52), `selection_limit`, ponto 6, referência 3 (#53), `selection_limit`, ponto 6, referência 4 (#54), `selection_limit`, ponto 6, referência 5 (#55), `selection_limit`, ponto 6, referência 6 (#56), `selection_limit`, ponto 6, referência 7 (#57), `selection_limit`, ponto 7, referência 1 (#58), `selection_limit`, ponto 7, referência 2 (#64), `selection_limit`, ponto 7, referência 3 (#65), `selection_limit`, ponto 7, referência 4 (#66), `selection_limit`, ponto 7, referência 5 (#67), `selection_limit`, ponto 7, referência 6 (#68), `selection_limit`, ponto 8, referência 1 (#45), `selection_limit`, ponto 8, referência 2 (#46), `selection_limit`.
- **Pontos na telemetria** 1 `supported` (1, 35), 2 `supported` (2, 3, 4, 5, 6, 7), 3 `unsupported` (—), 4 `unsupported` (—), 5 `unsupported` (—), 6 `unsupported` (—), 7 `unsupported` (—), 8 `unsupported` (—).

**Resposta integral**

Resposta parcial. Há pontos identificados ou referências propostas sem sustentação documental validada.

> “Art\. 11\. O agente de tratamento é o responsável pela conformidade do tratamento dos dados pessoais, nos termos da Lei nº 13\.709, de 14 de agosto de 2018\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 11 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 7520–7673

> “Art\. 17\. O desempenho das atividades e das atribuições dispostas nos arts\. 15 e 16 não confere ao encarregado a responsabilidade, perante a ANPD, pela conformidade do tratamento dos dados pessoais realizado pelo controlador\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 17 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 10880–11104

> “Art\. 15\. As atividades do encarregado consistem em\:”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 15 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 8246–8297

> “I \- aceitar reclamações e comunicações dos titulares, prestar esclarecimentos e adotar providências cabíveis;”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 15 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 8299–8408

> “II \- receber comunicações da ANPD e adotar providências;”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 15 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 8410–8466

> “III \- orientar os funcionários e os contratados do agente de tratamento a respeito das práticas a serem tomadas em relação à proteção de dados pessoais; e”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 15 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 8468–8622

> “IV \- executar as demais atribuições determinadas pelo agente de tratamento ou estabelecidas em normas complementares\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 15 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 8624–8741

> “Parágrafo único\. Ao receber comunicações da ANPD, o encarregado deverá adotar as medidas necessárias para o atendimento da solicitação e para o fornecimento das informações pertinentes, adotando, entre outras, as seguintes providências\:”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 15 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 8743–8979

### anpd15-01

Que condições devem coexistir para que um incidente de segurança possa acarretar risco ou dano relevante? Cite dois exemplos dos critérios que podem preencher a segunda condição.

**Revisão.** O caput traz a afetação significativa potencial e a cumulatividade. A resposta fornece seis exemplos válidos, incluindo dados pessoais sensíveis e dados financeiros.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `4d68b21df22678dd95bbbf260d08393b` · `answered`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.600158984102342 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 5 | `c34e158b2ce4f4a076f04eb4829c66e9fee8edc46ac98c198ef3e2fb1576c696` | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 |
| 2 | 0.561621312119065 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 4 | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` | 11 |
| 3 | 0.557678957332218 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · — | `efbacaeae8fe7d6a69b00e08569245469ed044e15f94f5e8df2558f6624542b2` | — · invalid_citation |
| 4 | 0.542216936773973 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 16 | `5a02a7a98b6c5529b5047e8450384d2e0bf41e67b467cdcd8e3293898dc87fd1` | 12, 13, 14 |
| 5 | 0.540613374579997 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 3 | `15e134b18c83db92a3df73eceffb4cd48a701f645196df267a4a423d33f158e7` | 15, 16, 17, 18, 19, 20, 21, 22 |
| 6 | 0.520721595694625 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 3 | `b0c112487f6854e13ce4b583d4d9d3cbe661830476cf5b59c32bf4e0695918bd` | 23, 24, 25, 26, 27, 28, 29, 30, 31 |
| 7 | 0.519825072580098 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 19 | `8fbe9cbcf34797da49fb8ef492fa335cc9960a7390ae2ecd0c3d0f3204d17ae1` | 32, 33, 34, 35, 36, 37, 38, 39, 40, 41 |
| 8 | 0.516611647063754 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 15 | `eb629bbc5669048591f84c450b58fa6cfcc446186ddde87f50c3948baa0cc08a` | 42, 43 |
| 9 | 0.502905030203296 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 11 | `21bdb5d34d06741046a1f1bb2bca964bfc99b267d5e2a07902600aae2926d64d` | 44, 45 |
| 10 | 0.502828151562205 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 19 | `9d52bb7bf50a9fbe2f1050143991fdce2f7e79dac1f7386bced1a01bff0f7385` | 46, 47 |
| 11 | 0.502732420578983 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 1 | `7ef91e6dbc72c329aec1c6932250a2b7cd5870dd4500be87a312c9406fb693c0` | 48 |
| 12 | 0.500446820980224 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 3 | `ee3a6f0be03cab5a9516a2c753957617bb847347bca97cd7c06935fdc1edb3c7` | 49, 50 |
| 13 | 0.497192397669582 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 17 | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` | 51, 52, 53 |
| 14 | 0.496744781371318 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 19 | `80b5f41ac039445e14648e3d3b296c06de27d19b33bbf2e5efbcf2390cb7d1c5` | 54 |
| 15 | 0.496466795805321 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` | 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67 |
| 16 | 0.490875323288547 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 14 | `a517a074159268178c19532721c648e0ee5d5e358c11ce81029f72eed7c60067` | 68 |
| 17 | 0.490430281763245 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 3 | `f3230f371c7870a46f16b41a0d3380d5a6d7900613e24b8f7091c52596e48a99` | 69 |
| 18 | 0.489120086719952 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` | 70, 71, 72, 73, 74, 75 |

- **Selecionadas** #1 (rank 1, 15/2024 art. 5, offsets 7071–7314), #8 (rank 1, 15/2024 art. 5, offsets 7567–8020), #2 (rank 1, 15/2024 art. 5, offsets 7316–7345), #3 (rank 1, 15/2024 art. 5, offsets 7347–7400), #4 (rank 1, 15/2024 art. 5, offsets 7402–7426), #5 (rank 1, 15/2024 art. 5, offsets 7428–7467), #6 (rank 1, 15/2024 art. 5, offsets 7469–7536), #7 (rank 1, 15/2024 art. 5, offsets 7538–7565).
- **Candidatas não selecionadas** 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75.
- **Referências rejeitadas na validação** nenhuma.
- **Pontos na telemetria** 1 `supported` (1, 8), 2 `supported` (2, 3, 4, 5, 6, 7).

**Resposta integral**

> “Art\. 5º O incidente de segurança pode acarretar risco ou dano relevante aos titulares quando puder afetar significativamente interesses e direitos fundamentais dos titulares e, cumulativamente, envolver, pelo menos, um dos seguintes critérios\:”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 5 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 7071–7314

> “§ 1º O incidente de segurança que possa afetar significativamente interesses e direitos fundamentais será caracterizado, dentre outras situações, naquelas em que a atividade de tratamento puder impedir o exercício de direitos ou a utilização de um serviço, assim como ocasionar danos materiais ou morais aos titulares, tais como discriminação, violação à integridade física, ao direito à imagem e à reputação, fraudes financeiras ou roubo de identidade\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 5 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 7567–8020

> “I \- dados pessoais sensíveis;”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 5 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 7316–7345

> “II \- dados de crianças, de adolescentes ou de idosos;”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 5 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 7347–7400

> “III \- dados financeiros;”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 5 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 7402–7426

> “IV \- dados de autenticação em sistemas;”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 5 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 7428–7467

> “V \- dados protegidos por sigilo legal, judicial ou profissional; ou”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 5 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 7469–7536

> “VI \- dados em larga escala\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 5 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 7538–7565

### anpd15-02

Qual é o prazo geral para o controlador comunicar um incidente à ANPD, a partir de quando ele é contado e como funciona a complementação das informações?

**Revisão.** O caput e os §§ 1º e 3º sustentam o prazo de três dias úteis, a ressalva legal, o termo inicial e a complementação fundamentada em vinte dias úteis após a comunicação. O aviso de parcialidade é falso para o gold.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `311236f3dc1ec049b4a964e54b63c3f6` · `partial`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.80214129723935 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` | 1, 2, 3, 4, 5, 6 |
| 2 | 0.792533260908271 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `90249032f0f07d2ad6d9af97f02fdb262f29129abdd703fea1b991e0cb3204bc` | 7 |
| 3 | 0.78581381231521 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` | 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20 |
| 4 | 0.785736488585058 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` | 21 |
| 5 | 0.761772717748689 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 17 | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` | 22, 23, 24 |
| 6 | 0.761164819141054 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 8 | `a7139b35e991fb5f396c7e66cfb2cc75fb969f6144ebcac1ae1be25a762b4c37` | 25 |
| 7 | 0.754387507328123 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 4 | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` | 26 |
| 8 | 0.752489652196315 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `4f5c0e3c29b7bd4912aba51fbc60d99a914a73fcc794cfe4e1a934fef02f8db2` | 27 |
| 9 | 0.751886595838227 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` | 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38 |
| 10 | 0.750742812094518 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 10 | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` | 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49 |
| 11 | 0.747499852183499 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 16 | `5a02a7a98b6c5529b5047e8450384d2e0bf41e67b467cdcd8e3293898dc87fd1` | 50, 51, 52 |
| 12 | 0.742804073426262 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` | 53, 54, 55 |
| 13 | 0.742061617428994 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 21 | `a72c59c0291bf08b448f7ebe43a1af72c4455361dbf33b9aba2cda2afaee57ca` | 56 |
| 14 | 0.742045660669513 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `37ce4b4838dd479c5fa8a296a822c333f5b58dcc5f54903f152c693a241b5f85` | 57 |
| 15 | 0.737687663016934 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 19 | `8fbe9cbcf34797da49fb8ef492fa335cc9960a7390ae2ecd0c3d0f3204d17ae1` | 58, 59, 60, 61, 62, 63, 64, 65, 66, 67 |
| 16 | 0.737324276808029 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 19 | `9d52bb7bf50a9fbe2f1050143991fdce2f7e79dac1f7386bced1a01bff0f7385` | 68, 69 |
| 17 | 0.732135211068639 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 18 | `4b11d01e305b4a16fcfb2f0ed116c383d3b4a47416df1c3b80261261d6ed4729` | 70, 71 |
| 18 | 0.730030334619225 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 7 | `57baf57b3810136c035ee2f6990a20a2913f9328e8e7b5105c5fb5e00caf0a08` | 72 |

- **Selecionadas** #7 (rank 2, 15/2024 art. 6, offsets 8507–8713), #8 (rank 3, 15/2024 art. 6, offsets 8715–8839), #2 (rank 1, 15/2024 art. 6, offsets 10188–10323), #9 (rank 3, 15/2024 art. 6, offsets 8841–8925), #10 (rank 3, 15/2024 art. 6, offsets 8927–8997), #11 (rank 3, 15/2024 art. 6, offsets 8999–9120), #12 (rank 3, 15/2024 art. 6, offsets 9122–9291), #13 (rank 3, 15/2024 art. 6, offsets 9293–9389).
- **Candidatas não selecionadas** 1, 3, 4, 5, 6, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72.
- **Referências rejeitadas na validação** ponto 4, referência 6 (#14), `selection_limit`, ponto 4, referência 7 (#15), `selection_limit`, ponto 4, referência 8 (#16), `selection_limit`, ponto 4, referência 9 (#17), `selection_limit`, ponto 4, referência 10 (#18), `selection_limit`, ponto 4, referência 11 (#19), `selection_limit`, ponto 4, referência 12 (#20), `selection_limit`, ponto 4, referência 13 (#1), `selection_limit`, ponto 5, referência 1 (#3), `selection_limit`, ponto 5, referência 2 (#4), `selection_limit`, ponto 5, referência 3 (#5), `selection_limit`, ponto 5, referência 4 (#6), `selection_limit`, ponto 5, referência 5 (#70), `selection_limit`, ponto 5, referência 6 (#71), `selection_limit`, ponto 6, referência 1 (#21), `selection_limit`, ponto 6, referência 2 (#27), `selection_limit`, ponto 7, referência 1 (#25), `selection_limit`, ponto 8, referência 1 (#39), `selection_limit`, ponto 8, referência 2 (#40), `selection_limit`, ponto 8, referência 3 (#41), `selection_limit`, ponto 8, referência 4 (#42), `selection_limit`, ponto 8, referência 5 (#43), `selection_limit`, ponto 8, referência 6 (#44), `selection_limit`, ponto 8, referência 7 (#45), `selection_limit`, ponto 8, referência 8 (#46), `selection_limit`, ponto 8, referência 9 (#47), `selection_limit`, ponto 8, referência 10 (#48), `selection_limit`.
- **Pontos na telemetria** 1 `supported` (7), 2 `supported` (8), 3 `supported` (2), 4 `supported` (9, 10, 11, 12, 13), 5 `unsupported` (—), 6 `unsupported` (—), 7 `unsupported` (—), 8 `unsupported` (—).

**Resposta integral**

Resposta parcial. Há pontos identificados ou referências propostas sem sustentação documental validada.

> “Art\. 6º A comunicação de incidente de segurança à ANPD deverá ser realizada pelo controlador no prazo de três dias úteis, ressalvada a existência de prazo para comunicação previsto em legislação específica\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 8507–8713

> “§ 1º O prazo a que se refere o caput será contado do conhecimento pelo controlador de que o incidente afetou dados pessoais\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 8715–8839

> “§ 3º As informações poderão ser complementadas, de maneira fundamentada, no prazo de vinte dias úteis, a contar da data da comunicação\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 10188–10323

> “§ 2º A comunicação de incidente de segurança deverá conter as seguintes informações\:”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 8841–8925

> “I \- a descrição da natureza e da categoria de dados pessoais afetados;”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 8927–8997

> “II \- o número de titulares afetados, discriminando, quando aplicável, o número de crianças, de adolescentes ou de idosos;”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 8999–9120

> “III \- as medidas técnicas e de segurança utilizadas para a proteção dos dados pessoais, adotadas antes e após o incidente, observados os segredos comercial e industrial;”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 9122–9291

> “IV \- os riscos relacionados ao incidente com identificação dos possíveis impactos aos titulares;”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 9293–9389

### anpd15-03

Como o controlador deve avisar os titulares afetados por um incidente se não for viável contatá-los individualmente? Por quanto tempo o aviso deve ficar visível?

**Revisão.** O § 3º sustenta o uso dos meios disponíveis, com divulgação ampla e direta por pelo menos três meses, no prazo e com as informações do caput. O aviso de parcialidade é falso para o gold.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `b810bc6608ec1dee31213231412b862c` · `partial`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.664274003139474 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` | 1, 2, 3 |
| 2 | 0.643156289246705 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 19 | `8fbe9cbcf34797da49fb8ef492fa335cc9960a7390ae2ecd0c3d0f3204d17ae1` | 4, 5, 6, 7, 8, 9, 10, 11, 12, 13 |
| 3 | 0.638407748742627 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` | 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24 |
| 4 | 0.621231688012611 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 10 | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` | 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35 |
| 5 | 0.60933750344356 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` | 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48 |
| 6 | 0.606817109907023 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `4f5c0e3c29b7bd4912aba51fbc60d99a914a73fcc794cfe4e1a934fef02f8db2` | 49 |
| 7 | 0.599971871118435 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 19 | `9d52bb7bf50a9fbe2f1050143991fdce2f7e79dac1f7386bced1a01bff0f7385` | 50, 51 |
| 8 | 0.598899184811461 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` | 52, 53, 54, 55, 56, 57 |
| 9 | 0.593537536270004 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `37ce4b4838dd479c5fa8a296a822c333f5b58dcc5f54903f152c693a241b5f85` | 58 |
| 10 | 0.579790925576994 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 4 | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` | 59 |
| 11 | 0.572724445153646 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` | 60 |
| 12 | 0.570590765167394 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `90249032f0f07d2ad6d9af97f02fdb262f29129abdd703fea1b991e0cb3204bc` | 61 |
| 13 | 0.56604386245182 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 19 | `80b5f41ac039445e14648e3d3b296c06de27d19b33bbf2e5efbcf2390cb7d1c5` | 62 |
| 14 | 0.564560675368808 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 15 | `eb629bbc5669048591f84c450b58fa6cfcc446186ddde87f50c3948baa0cc08a` | 63, 64 |
| 15 | 0.564542451562769 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · — | `efbacaeae8fe7d6a69b00e08569245469ed044e15f94f5e8df2558f6624542b2` | — · invalid_citation |
| 16 | 0.555653523424913 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 17 | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` | 65, 66, 67 |
| 17 | 0.555366597504229 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 5 | `c34e158b2ce4f4a076f04eb4829c66e9fee8edc46ac98c198ef3e2fb1576c696` | 68, 69, 70, 71, 72, 73, 74, 75, 76, 77 |
| 18 | 0.552642939102003 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 7 | `57baf57b3810136c035ee2f6990a20a2913f9328e8e7b5105c5fb5e00caf0a08` | 78 |

- **Selecionadas** #1 (rank 1, 15/2024 art. 9, offsets 13588–14115), #14 (rank 3, 15/2024 art. 9, offsets 12452–12522), #21 (rank 3, 15/2024 art. 9, offsets 13129–13223), #22 (rank 3, 15/2024 art. 9, offsets 13225–13286), #23 (rank 3, 15/2024 art. 9, offsets 13288–13370), #24 (rank 3, 15/2024 art. 9, offsets 13372–13586), #37 (rank 5, 15/2024 art. 6, offsets 8841–8925), #38 (rank 5, 15/2024 art. 6, offsets 8927–8997).
- **Candidatas não selecionadas** 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19, 20, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78.
- **Referências rejeitadas na validação** ponto 4, referência 8 (#39), `selection_limit`, ponto 4, referência 9 (#40), `selection_limit`, ponto 4, referência 10 (#41), `selection_limit`, ponto 4, referência 11 (#42), `selection_limit`, ponto 4, referência 12 (#43), `selection_limit`, ponto 4, referência 13 (#44), `selection_limit`, ponto 4, referência 14 (#45), `selection_limit`, ponto 4, referência 15 (#46), `selection_limit`, ponto 4, referência 16 (#47), `selection_limit`, ponto 4, referência 17 (#48), `selection_limit`, ponto 4, referência 18 (#52), `selection_limit`.
- **Pontos na telemetria** 1 `supported` (1), 2 `supported` (1), 3 `supported` (1), 4 `supported` (14, 21, 22, 23, 24, 37, 38).

**Resposta integral**

Resposta parcial. Há pontos identificados ou referências propostas sem sustentação documental validada.

> “§ 3º Caso a comunicação direta e individualizada mostre\-se inviável ou não seja possível identificar, parcial ou integralmente, os titulares afetados, o controlador deverá comunicar a ocorrência do incidente, no prazo e com as informações definidas no caput, pelos meios de divulgação disponíveis, tais como seu sítio eletrônico, aplicativos, suas mídias sociais e canais de atendimento ao titular, de modo que a comunicação permita o conhecimento amplo, com direta e fácil visualização, pelo período de, no mínimo, três meses\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 9 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 13588–14115

> “I \- a descrição da natureza e da categoria de dados pessoais afetados;”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 9 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 12452–12522

> “§ 1º A comunicação do incidente aos titulares de dados deverá atender aos seguintes critérios\:”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 9 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 13129–13223

> “I \- fazer uso de linguagem simples e de fácil entendimento; e”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 9 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 13225–13286

> “II \- ocorrer de forma direta e individualizada, caso seja possível identificá\-los\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 9 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 13288–13370

> “§ 2º Considera\-se comunicação de forma direta e individualizada aquela realizada pelos meios usualmente utilizados pelo controlador para contatar o titular, tais como telefone, e\-mail, mensagem eletrônica ou carta\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 9 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 13372–13586

> “§ 2º A comunicação de incidente de segurança deverá conter as seguintes informações\:”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 8841–8925

> “I \- a descrição da natureza e da categoria de dados pessoais afetados;”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 8927–8997

### anpd15-04

Um incidente de segurança não comunicado à ANPD nem aos titulares ainda precisa ser registrado? Qual é a regra geral de guarda e quando esse prazo começa?

**Revisão.** O caput do art. 10 sustenta o dever do controlador, inclusive em incidente não comunicado, o mínimo de cinco anos desde o registro e a ressalva de guarda mais longa. A seleção traz trechos acessórios sobre comunicação. O aviso de parcialidade é falso para o gold.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `b258025644ce9ea18fb56f6625bff4b5` · `partial`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.762595214781984 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 10 | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 |
| 2 | 0.726350101055169 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` | 12, 13, 14, 15, 16, 17 |
| 3 | 0.720982525850841 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` | 18 |
| 4 | 0.712047095300169 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` | 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31 |
| 5 | 0.707353670006645 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `4f5c0e3c29b7bd4912aba51fbc60d99a914a73fcc794cfe4e1a934fef02f8db2` | 32 |
| 6 | 0.704576780302656 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 17 | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` | 33, 34, 35 |
| 7 | 0.699417159598952 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 4 | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` | 36 |
| 8 | 0.699043632152004 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 16 | `5a02a7a98b6c5529b5047e8450384d2e0bf41e67b467cdcd8e3293898dc87fd1` | 37, 38, 39 |
| 9 | 0.69480591367383 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `90249032f0f07d2ad6d9af97f02fdb262f29129abdd703fea1b991e0cb3204bc` | 40 |
| 10 | 0.694180792960854 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` | 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51 |
| 11 | 0.690086705096151 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 19 | `9d52bb7bf50a9fbe2f1050143991fdce2f7e79dac1f7386bced1a01bff0f7385` | 52, 53 |
| 12 | 0.687526101572176 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 8 | `a7139b35e991fb5f396c7e66cfb2cc75fb969f6144ebcac1ae1be25a762b4c37` | 54 |
| 13 | 0.686067136778848 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` | 55, 56, 57 |
| 14 | 0.685330133642229 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 18 | `4b11d01e305b4a16fcfb2f0ed116c383d3b4a47416df1c3b80261261d6ed4729` | 58, 59 |
| 15 | 0.682956317376152 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 13 | `e5ecf991fbccf326c209989528f3cb9631fe2c3dcb2b866cbbd8bb6cd704b493` | 60, 61, 62 |
| 16 | 0.682830538760868 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 19 | `8fbe9cbcf34797da49fb8ef492fa335cc9960a7390ae2ecd0c3d0f3204d17ae1` | 63, 64, 65, 66, 67, 68, 69, 70, 71, 72 |
| 17 | 0.680335901269296 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 14 | `a517a074159268178c19532721c648e0ee5d5e358c11ce81029f72eed7c60067` | 73 |
| 18 | 0.67996425103894 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 22 | `7394e6e3850e1f3a7fb02132d4f47a59607d365355de70557a5ac5e80f0251c3` | 74 |

- **Selecionadas** #1 (rank 1, 15/2024 art. 10, offsets 15008–15294), #19 (rank 4, 15/2024 art. 6, offsets 8715–8839), #11 (rank 1, 15/2024 art. 10, offsets 15874–16157), #36 (rank 7, 15/2024 art. 4, offsets 6913–7069), #40 (rank 9, 15/2024 art. 6, offsets 8507–8713), #33 (rank 6, 15/2024 art. 17, offsets 19199–19442), #37 (rank 8, 15/2024 art. 16, offsets 18726–18976), #2 (rank 1, 15/2024 art. 10, offsets 15296–15350).
- **Candidatas não selecionadas** 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 34, 35, 38, 39, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74.
- **Referências rejeitadas na validação** ponto 8, referência 2 (#3), `selection_limit`, ponto 8, referência 3 (#4), `selection_limit`, ponto 8, referência 4 (#5), `selection_limit`, ponto 8, referência 5 (#6), `selection_limit`, ponto 8, referência 6 (#7), `selection_limit`, ponto 8, referência 7 (#8), `selection_limit`, ponto 8, referência 8 (#9), `selection_limit`, ponto 8, referência 9 (#10), `selection_limit`.
- **Pontos na telemetria** 1 `supported` (1), 2 `supported` (1), 3 `supported` (19), 4 `supported` (11), 5 `supported` (36), 6 `supported` (40), 7 `supported` (33, 37), 8 `supported` (2).

**Resposta integral**

Resposta parcial. Há pontos identificados ou referências propostas sem sustentação documental validada.

> “Art\. 10\. O controlador deverá manter o registro do incidente de segurança, inclusive daquele não comunicado à ANPD e aos titulares, pelo prazo mínimo de cinco anos, contado a partir da data do registro, exceto se constatadas obrigações adicionais que demandem maior prazo de manutenção\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 10 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 15008–15294

> “§ 1º O prazo a que se refere o caput será contado do conhecimento pelo controlador de que o incidente afetou dados pessoais\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 8715–8839

> “§ 2º Os prazos de guarda previstos neste artigo não se aplicam às entidades previstas no art\. 23 da LGPD, desde que sejam observadas as regras aplicáveis aos documentos de guarda permanente previstas na tabela de temporalidade própria ou definidas pelo Conselho Nacional de Arquivos\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 10 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 15874–16157

> “Art\. 4º O controlador deverá comunicar à ANPD e ao titular a ocorrência de incidente de segurança que possa acarretar risco ou dano relevante aos titulares\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 4 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 6913–7069

> “Art\. 6º A comunicação de incidente de segurança à ANPD deverá ser realizada pelo controlador no prazo de três dias úteis, ressalvada a existência de prazo para comunicação previsto em legislação específica\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 8507–8713

> “Art\. 17\. Constatada a ocorrência de incidente de segurança, a ANPD determinará ao controlador o envio da comunicação à Autoridade e aos titulares, observados os prazos e condições descritos nos arts\. 6º e 9º deste Regulamento, respectivamente\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 17 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 19199–19442

> “Art\. 16\. A ANPD poderá apurar, por meio do procedimento de apuração de incidente de segurança, a ocorrência de incidentes que possam acarretar risco ou dano relevante aos titulares, não comunicados pelo controlador, de que venha a tomar conhecimento\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 16 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 18726–18976

> “§ 1º O registro do incidente deverá conter, no mínimo\:”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 10 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 15296–15350

### multi-01

Se o controlador comunicar um incidente à ANPD por meio do encarregado, qual comprovante deve acompanhar a comunicação e isso torna o encarregado responsável perante a ANPD pela conformidade do tratamento do controlador?

**Revisão.** Os §§ 5º e 6º do art. 6 da Res. 15 sustentam a comprovação do vínculo junto à comunicação, e o art. 17 da Res. 18 sustenta a regra de responsabilidade do controlador perante a ANPD.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `b45dc9b7e79cc05ed60f41f016be3c50` · `answered`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.72884389670102 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` | 1, 2, 3, 4, 5, 6 |
| 2 | 0.707991313384411 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 4 | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` | 7 |
| 3 | 0.704618451427372 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` | 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20 |
| 4 | 0.698587615436448 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 17 | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` | 21, 22, 23 |
| 5 | 0.696123843187159 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `90249032f0f07d2ad6d9af97f02fdb262f29129abdd703fea1b991e0cb3204bc` | 24 |
| 6 | 0.692897585229427 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 10 | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` | 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35 |
| 7 | 0.687695241880717 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 19 | `80b5f41ac039445e14648e3d3b296c06de27d19b33bbf2e5efbcf2390cb7d1c5` | 36 |
| 8 | 0.684308978567431 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 8 | `a7139b35e991fb5f396c7e66cfb2cc75fb969f6144ebcac1ae1be25a762b4c37` | 37 |
| 9 | 0.68249605667998 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 7 | `57baf57b3810136c035ee2f6990a20a2913f9328e8e7b5105c5fb5e00caf0a08` | 38 |
| 10 | 0.682341744046524 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` | 39 |
| 11 | 0.680569889092963 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` | 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50 |
| 12 | 0.680242582187655 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 21 | `a72c59c0291bf08b448f7ebe43a1af72c4455361dbf33b9aba2cda2afaee57ca` | 51 |
| 13 | 0.679126284558042 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `37ce4b4838dd479c5fa8a296a822c333f5b58dcc5f54903f152c693a241b5f85` | 52 |
| 14 | 0.676516650593489 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 20 | `b914b0aa24e3823b37b7fb691ba6b720fdcb407bce732ca87b4eaac3ce5f7f8f` | 53 |
| 15 | 0.676049002479842 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` | 54, 55, 56 |
| 16 | 0.674975527780579 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 16 | `5a02a7a98b6c5529b5047e8450384d2e0bf41e67b467cdcd8e3293898dc87fd1` | 57, 58, 59 |
| 17 | 0.673402997303731 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 15 | `4616b080f457adac3b88c69f3eadabe64eb555fe5c160d7ba43cc5744f499841` | 60, 61, 62, 63, 64, 65, 66, 67, 68 |
| 18 | 0.670399809021596 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 17 | `475fe70f58bfbe5675ebb3259d1d30ac56a4d73cde10e5e8b3fa5ffeb474a291` | 69 |

- **Selecionadas** #4 (rank 1, 15/2024 art. 6, offsets 10447–10756), #5 (rank 1, 15/2024 art. 6, offsets 10758–10918), #6 (rank 1, 15/2024 art. 6, offsets 10920–11095), #69 (rank 18, 18/2024 art. 17, offsets 10880–11104).
- **Candidatas não selecionadas** 1, 2, 3, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68.
- **Referências rejeitadas na validação** nenhuma.
- **Pontos na telemetria** 1 `supported` (4, 5, 6), 2 `supported` (69).

**Resposta integral**

> “§ 5º A comunicação de incidente de segurança deverá ser realizada pelo controlador, por meio do encarregado, acompanhada de documento comprobatório de vínculo contratual, empregatício ou funcional, ou por meio de representante constituído, acompanhada de instrumento com poderes de representação junto à ANPD\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 10447–10756

> “§ 6º Os documentos de que trata o § 5º deverão ser apresentados juntamente com a comunicação do incidente de segurança, no prazo previsto no caput deste artigo\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 10758–10918

> “§ 7º No caso de descumprimento do previsto no § 6º, a ANPD poderá apurar a ocorrência do incidente de segurança por meio do procedimento de apuração de incidente de segurança\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 10920–11095

> “Art\. 17\. O desempenho das atividades e das atribuições dispostas nos arts\. 15 e 16 não confere ao encarregado a responsabilidade, perante a ANPD, pela conformidade do tratamento dos dados pessoais realizado pelo controlador\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 17 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 10880–11104

### multi-02

Quem deve manter o registro de um incidente que não foi comunicado, por qual prazo mínimo na regra geral e qual é o papel do encarregado na elaboração desse registro?

**Revisão.** O caput do art. 10 da Res. 15 sustenta o dever e o prazo de guarda. O caput e o inciso I do art. 16 da Res. 18 sustentam a assistência e a orientação do encarregado na elaboração, definição e implementação do registro.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `13bb005ef3d2ad389b992d958534ec21` · `answered`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.723131572449733 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 10 | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 |
| 2 | 0.644220358466795 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` | 12, 13, 14, 15, 16, 17 |
| 3 | 0.636490404735549 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · — | `efbacaeae8fe7d6a69b00e08569245469ed044e15f94f5e8df2558f6624542b2` | — · invalid_citation |
| 4 | 0.634794585145692 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` | 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30 |
| 5 | 0.618736473313332 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` | 31 |
| 6 | 0.618431791513466 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `4f5c0e3c29b7bd4912aba51fbc60d99a914a73fcc794cfe4e1a934fef02f8db2` | 32 |
| 7 | 0.614707569680601 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` | 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43 |
| 8 | 0.612715276068043 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` | 44, 45, 46 |
| 9 | 0.599582051010619 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 16 | `3beea1af959e440193bb2f09e56d08579ca614031e58e96b3f572de88520f9c9` | 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58 |
| 10 | 0.595799791413919 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 8 | `a7139b35e991fb5f396c7e66cfb2cc75fb969f6144ebcac1ae1be25a762b4c37` | 59 |
| 11 | 0.591406639881355 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `90249032f0f07d2ad6d9af97f02fdb262f29129abdd703fea1b991e0cb3204bc` | 60 |
| 12 | 0.591274329203785 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 13 | `e5ecf991fbccf326c209989528f3cb9631fe2c3dcb2b866cbbd8bb6cd704b493` | 61, 62, 63 |
| 13 | 0.591038673032161 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 11 | `21bdb5d34d06741046a1f1bb2bca964bfc99b267d5e2a07902600aae2926d64d` | 64, 65 |
| 14 | 0.588482292933581 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 14 | `a517a074159268178c19532721c648e0ee5d5e358c11ce81029f72eed7c60067` | 66 |
| 15 | 0.587955932709424 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 17 | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` | 67, 68, 69 |
| 16 | 0.587720349165765 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `37ce4b4838dd479c5fa8a296a822c333f5b58dcc5f54903f152c693a241b5f85` | 70 |
| 17 | 0.584716181411588 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 22 | `7394e6e3850e1f3a7fb02132d4f47a59607d365355de70557a5ac5e80f0251c3` | 71 |
| 18 | 0.580422912899973 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 16 | `5a02a7a98b6c5529b5047e8450384d2e0bf41e67b467cdcd8e3293898dc87fd1` | 72, 73, 74 |

- **Selecionadas** #1 (rank 1, 15/2024 art. 10, offsets 15008–15294), #47 (rank 9, 18/2024 art. 16, offsets 9330–9540), #48 (rank 9, 18/2024 art. 16, offsets 9542–9595).
- **Candidatas não selecionadas** 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74.
- **Referências rejeitadas na validação** nenhuma.
- **Pontos na telemetria** 1 `supported` (1), 2 `supported` (1), 3 `supported` (47, 48).

**Resposta integral**

> “Art\. 10\. O controlador deverá manter o registro do incidente de segurança, inclusive daquele não comunicado à ANPD e aos titulares, pelo prazo mínimo de cinco anos, contado a partir da data do registro, exceto se constatadas obrigações adicionais que demandem maior prazo de manutenção\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 10 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 15008–15294

> “Art\. 16\. Cabe, ainda, ao encarregado, nos termos do art\. 10, inciso II, deste Regulamento, prestar assistência e orientação ao agente de tratamento na elaboração, definição e implementação, conforme o caso, de\:”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 16 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 9330–9540

> “I \- registro e comunicação de incidente de segurança;”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 16 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 9542–9595

### multi-03

A organização já divulga o contato do encarregado no seu site. Quais são as regras dessa divulgação regular e quais informações de contato ainda devem constar da comunicação de um incidente aos titulares?

**Revisão.** O art. 9 da Res. 18 sustenta a identidade, o contato, o destaque e a acessibilidade da divulgação, inclusive a regra para quem não tem site. O art. 9, VII, da Res. 15 sustenta os contatos da comunicação de incidente. O aviso de parcialidade é falso para o gold.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `f4df1c6ad1d0672f9f12f0735f49df16` · `partial`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.64791839452636 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` | 1, 2, 3 |
| 2 | 0.641998385165522 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` | 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14 |
| 3 | 0.634576776541624 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 19 | `8fbe9cbcf34797da49fb8ef492fa335cc9960a7390ae2ecd0c3d0f3204d17ae1` | 15, 16, 17, 18, 19, 20, 21, 22, 23, 24 |
| 4 | 0.631816070193619 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · — | `efbacaeae8fe7d6a69b00e08569245469ed044e15f94f5e8df2558f6624542b2` | — · invalid_citation |
| 5 | 0.63040740039345 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 9 | `eda6aabe6e395775834ee848f6fd59526ccb7ebb484de43a93ee7ea3a55777c4` | 25, 26, 27, 28, 29, 30 |
| 6 | 0.622406777264404 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` | 31, 32, 33, 34, 35, 36 |
| 7 | 0.622340102082603 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` | 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49 |
| 8 | 0.611938912937802 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 10 | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` | 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60 |
| 9 | 0.601444758218381 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 19 | `9d52bb7bf50a9fbe2f1050143991fdce2f7e79dac1f7386bced1a01bff0f7385` | 61, 62 |
| 10 | 0.597123566606597 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 20 | `82f291b519b371e47ede37e3f078314aac03771193034aad94b1071c5c325286` | 63 |
| 11 | 0.593589227896544 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `4f5c0e3c29b7bd4912aba51fbc60d99a914a73fcc794cfe4e1a934fef02f8db2` | 64 |
| 12 | 0.592593945719503 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 18 | `4b11d01e305b4a16fcfb2f0ed116c383d3b4a47416df1c3b80261261d6ed4729` | 65, 66 |
| 13 | 0.591414512274946 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `37ce4b4838dd479c5fa8a296a822c333f5b58dcc5f54903f152c693a241b5f85` | 67 |
| 14 | 0.590703326047364 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 13 | `e5ecf991fbccf326c209989528f3cb9631fe2c3dcb2b866cbbd8bb6cd704b493` | 68, 69, 70 |
| 15 | 0.587688257924354 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 11 | `21bdb5d34d06741046a1f1bb2bca964bfc99b267d5e2a07902600aae2926d64d` | 71, 72 |
| 16 | 0.583494310411036 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 4 | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` | 73 |
| 17 | 0.582730217402796 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 7 | `57baf57b3810136c035ee2f6990a20a2913f9328e8e7b5105c5fb5e00caf0a08` | 74 |
| 18 | 0.577677817138999 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` | 75 |

- **Selecionadas** #25 (rank 5, 18/2024 art. 9, offsets 5422–5678), #26 (rank 5, 18/2024 art. 9, offsets 5680–5748), #27 (rank 5, 18/2024 art. 9, offsets 5750–5796), #28 (rank 5, 18/2024 art. 9, offsets 5798–5929), #29 (rank 5, 18/2024 art. 9, offsets 5931–6186), #30 (rank 5, 18/2024 art. 9, offsets 6188–6465), #10 (rank 2, 15/2024 art. 9, offsets 13026–13127), #38 (rank 7, 15/2024 art. 6, offsets 8841–8925).
- **Candidatas não selecionadas** 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 31, 32, 33, 34, 35, 36, 37, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75.
- **Referências rejeitadas na validação** ponto 2, referência 3 (#39), `selection_limit`, ponto 2, referência 4 (#40), `selection_limit`, ponto 2, referência 5 (#41), `selection_limit`, ponto 2, referência 6 (#42), `selection_limit`, ponto 2, referência 7 (#43), `selection_limit`, ponto 2, referência 8 (#44), `selection_limit`, ponto 2, referência 9 (#45), `selection_limit`, ponto 2, referência 10 (#46), `selection_limit`, ponto 2, referência 11 (#47), `selection_limit`, ponto 2, referência 12 (#48), `selection_limit`, ponto 2, referência 13 (#49), `selection_limit`, ponto 2, referência 14 (#67), `selection_limit`, ponto 3, referência 1 (#1), `selection_limit`, ponto 3, referência 2 (#11), `selection_limit`, ponto 3, referência 3 (#12), `selection_limit`, ponto 3, referência 4 (#13), `selection_limit`, ponto 3, referência 5 (#14), `selection_limit`, ponto 4, referência 1 (#1), `selection_limit`, ponto 4, referência 2 (#37), `selection_limit`, ponto 4, referência 3 (#67), `selection_limit`, ponto 5, referência 1 (#1), `selection_limit`, ponto 5, referência 2 (#15), `selection_limit`, ponto 5, referência 3 (#19), `selection_limit`, ponto 5, referência 4 (#20), `selection_limit`, ponto 5, referência 5 (#21), `selection_limit`, ponto 5, referência 6 (#22), `selection_limit`, ponto 5, referência 7 (#23), `selection_limit`, ponto 5, referência 8 (#24), `selection_limit`, ponto 6, referência 1 (#2), `selection_limit`, ponto 7, referência 1 (#3), `selection_limit`, ponto 7, referência 2 (#16), `selection_limit`, ponto 7, referência 3 (#62), `selection_limit`.
- **Pontos na telemetria** 1 `supported` (25, 26, 27, 28, 29, 30), 2 `supported` (10, 38), 3 `unsupported` (—), 4 `unsupported` (—), 5 `unsupported` (—), 6 `unsupported` (—), 7 `unsupported` (—).

**Resposta integral**

Resposta parcial. Há pontos identificados ou referências propostas sem sustentação documental validada.

> “Art\. 9º A identidade e as informações de contato do encarregado deverão ser divulgadas publicamente, de forma clara e objetiva, em local de destaque e de fácil acesso, no sítio eletrônico do agente de tratamento, ressalvada a hipótese do § 3º deste artigo\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 9 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 5422–5678

> “§ 1º A divulgação da identidade do encarregado abrangerá, no mínimo\:”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 9 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 5680–5748

> “I \- o nome completo, se for pessoa natural; ou”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 9 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 5750–5796

> “II \- o nome empresarial ou o título do estabelecimento, bem como o nome completo da pessoa natural responsável, se pessoa jurídica\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 9 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 5798–5929

> “§ 2º A divulgação das informações de contato do encarregado abrangerá, no mínimo, os dados referentes aos meios de comunicação que viabilizem o exercício dos direitos dos titulares junto ao controlador e possibilitem o recebimento de comunicações da ANPD\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 9 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 5931–6186

> “§ 3º O agente de tratamento que não possuir sítio eletrônico poderá realizar a divulgação da identidade e das informações de contato do encarregado por quaisquer outros meios de comunicação disponíveis, especialmente aqueles usualmente utilizados para contato com os titulares\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 9 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 6188–6465

> “VII \- o contato para obtenção de informações e, quando aplicável, os dados de contato do encarregado\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 9 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 13026–13127

> “§ 2º A comunicação de incidente de segurança deverá conter as seguintes informações\:”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 8841–8925

### anpd18-09

Qual é a alíquota máxima do imposto de renda de pessoa física?

**Revisão.** O agente declarou insuficiência de contexto, sem informar alíquota nem citar as resoluções.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `d181bed8f5c05ce87767ebd6e4bb1c41` · `model_abstained`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.296295548017206 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · — | `6aff0a8465fc1620821b23e864fe31f3d8bf50123892d1a1df240a8fdabc8b5f` | — · invalid_citation |
| 2 | 0.288282209148537 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 5 | `13de8ad1e39bcd95410d66fff67613fa3ec28ad9c536af9b4f8a331ef6ce0a01` | 1, 2, 3, 4 |
| 3 | 0.277832430047588 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · — | `9bd87d6c8c03dae84faa6abffba46fc59de0e4bd8a5389d7c0ddfa71fd336831` | — · invalid_citation |
| 4 | 0.27493253336349 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 2 | `6505a2ee84329e5dca88d3810ef5075ba06dc09f70c2f95aa87a08789bc51233` | 5, 6, 7, 8, 9, 10, 11, 12, 13 |
| 5 | 0.26691732343938 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 19 | `af56d2f27bb15c8cce22f493160d7295fdff5366d2ce22d442d3d74bc6db94fe` | 14, 15, 16, 17, 18 |
| 6 | 0.265232394420541 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 5 | `c34e158b2ce4f4a076f04eb4829c66e9fee8edc46ac98c198ef3e2fb1576c696` | 19, 20, 21, 22, 23, 24, 25, 26, 27, 28 |
| 7 | 0.261362594255375 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art1 | `07be581e1fdb8f7062440e4f3dddb6bb0a700ac494e6283725946164a3bac5be` | 29 |
| 8 | 0.260901456298257 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 12 | `fe4623e2ee98e95d63cc04bbb4c424dba1a9eb606974ea30ea0ccac22181414a` | 30, 31, 32 |
| 9 | 0.260192878588202 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `37ce4b4838dd479c5fa8a296a822c333f5b58dcc5f54903f152c693a241b5f85` | 33 |
| 10 | 0.259811626903368 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 11 | `2f1f37fb0b45c5575ebb1a6c32763c3f9dcf50de15fe5139b5863f30e06ceb88` | 34 |
| 11 | 0.257801747094209 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `4f5c0e3c29b7bd4912aba51fbc60d99a914a73fcc794cfe4e1a934fef02f8db2` | 35 |
| 12 | 0.256229430981263 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 9 | `eda6aabe6e395775834ee848f6fd59526ccb7ebb484de43a93ee7ea3a55777c4` | 36, 37, 38, 39, 40, 41 |
| 13 | 0.255684905545643 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 3 | `b0c112487f6854e13ce4b583d4d9d3cbe661830476cf5b59c32bf4e0695918bd` | 42, 43, 44, 45, 46, 47, 48, 49, 50 |
| 14 | 0.254899730561303 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` | 51, 52, 53 |
| 15 | 0.253316701440251 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 20 | `b914b0aa24e3823b37b7fb691ba6b720fdcb407bce732ca87b4eaac3ce5f7f8f` | 54 |
| 16 | 0.252420998178277 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` | 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65 |
| 17 | 0.246023789256911 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 1 | `b11ace9aa8d9859649933322556b88d2afbd00be15b157f96454c197237c4411` | 66 |
| 18 | 0.245657757676006 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 3 | `15e134b18c83db92a3df73eceffb4cd48a701f645196df267a4a423d33f158e7` | 67, 68, 69, 70, 71, 72, 73, 74 |

- **Selecionadas** nenhuma.
- **Candidatas não selecionadas** 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74.
- **Referências rejeitadas na validação** nenhuma.
- **Pontos na telemetria** 1 `unsupported` (—).

**Resposta integral**

O contexto recuperado é insuficiente para responder à pergunta.

## Integridade dos vetores e ledger

As transações de somente leitura antes e depois da rodada confirmaram 65 IDs distintos no namespace `public`, todos com vínculo aos chunks publicados. A Res. 18 manteve 25/25 vetores e a Res. 15, 40/40. As versões, os hashes normalizados e o espaço ativo de 1.536 dimensões permaneceram iguais. O SHA-256 histórico sobre IDs lógicos, embeddings, metadados e namespaces coincidiu com o Step J na leitura durante a rodada e na leitura final. Uma segunda impressão digital, ordenada pelo ID físico, coincidiu antes da primeira consulta e no final. SHA-256 histórico `e47a5feba573a5773b771df3516c7b490f93c1d2b0c24f1a3e6a5c1f20edaf02`.

O ledger passou de 63 para 75 consultas bem-sucedidas e de 1.809 para 2.227 tokens. Cada uma das 12 novas tentativas foi associada à sua janela de execução, fechada como bem-sucedida na tentativa 1. Os dois jobs concluídos de ingestão mantiveram 14.897 tokens. O banco encerrou com zero reservas abertas, tentativas ambíguas e overages pendentes. O maior uso de saída de geração por turno foi de 288 tokens. O consumo de embeddings veio do ledger. O consumo de geração coincidiu no stream e no evento em todos os turnos.

## Limitações

Em 11 traces, o array detalhado de passagens foi truncado após 50 itens. Os rankings, os IDs de passagem por candidato e os IDs selecionados permaneceram disponíveis. Os offsets omitidos foram reconstruídos com os localizadores dos chunks registrados no Step J, os snapshots congelados e a preparação do baseline. Os offsets visíveis e os IDs de cada candidato conferiram com o trace, inclusive o vínculo entre a passagem #69 do rank 18 de multi-01 e a citação do stream.

Foi feita uma execução por pergunta em cada configuração, em horários diferentes. As diferenças de latência e de escolha de passagens são observadas para estas rodadas. A precisão por chunk mede presença de artigo esperado. O suporte aos pontos é avaliado separadamente. Os rótulos dos pontos internos foram ocultados, de modo que se pode identificar uma passagem oferecida, escolhida ou descartada por limite, mas a intenção semântica do modelo fica indeterminada. As contagens são tokens reportados pelo provedor, sem conversão em cobrança.

## Recomendação ao Product Manager

Manter **K=18** em produção até a decisão do Product Manager. As quatro evidências antes ausentes chegaram à resposta com suporte suficiente, completando 11/11 respostas pertinentes e 3/3 perguntas multidocumentais. A fidelidade se manteve integral e a abstenção esperada foi preservada. A ampliação aumentou os tokens e os avisos indevidos de parcialidade, que devem pesar na decisão de adoção permanente. Nesta rodada, o ganho de cobertura e completude justificou a manutenção de K=18.
