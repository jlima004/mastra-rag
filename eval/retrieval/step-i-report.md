# Step I · Avaliação da seleção de evidências e telemetria

Em 4 de dezembro de 2026, o agente hospedado respondeu com evidência pertinente a 11 das 11 perguntas do escopo. 7 respostas foram completamente corretas, 4 ficaram parciais e 3 das parciais exibiram o aviso. O agente se absteve na pergunta fora do escopo.

## Execução

- Baseline `master@bba112e7bad20294f58cd5cb7b7467c044099417`, com PR #48 integrada, quatro checks de CI aprovados e deploy de produção concluído. O agente autenticado expôs as instruções de seleção da versão avaliada. [Checks](https://github.com/jlima004/mastra-rag/commit/bba112e7bad20294f58cd5cb7b7467c044099417/checks)
- Foram enviadas as 12 perguntas do [gold-v2](gold-v2.jsonl), literalmente e na ordem original, entre 12:51:48 e 12:54:19 no horário de São Paulo. SHA-256 `f09ed72903b349da6ad89b7bf1065c42f2b8a423c435124331995f34c4846b06`.
- O Opera confirmou acesso ao agente no Studio. O conector disponível oferece leitura da página. A execução usou o POST autenticado de streaming, com uma única mensagem por pergunta. Todos os streams terminaram normalmente com HTTP 200. O texto veio dos eventos `text-delta.payload.text` e cada trace foi correlacionado pelo `traceId` do stream.
- Configuração preservada: `text-embedding-3-small`, `gpt-4.1-mini`, `topK=5`, perfil S512, saída máxima de 768 tokens por geração e zero retries de inferência. Cada turno teve um embedding liquidado na primeira tentativa e uma geração com consumo reportado. As leituras de observabilidade e do banco foram independentes da inferência.

## Comparação com o Step H

| Métrica | [Step H](step-h-report.md) | Step I |
| --- | ---: | ---: |
| Recall@5 médio por pergunta | Indisponível | 81,82% |
| Cobertura agregada dos artigos esperados no top 5 | Indisponível | 12/16 (75,0%) |
| MRR@5 | Indisponível | 1,0000 |
| Artigos esperados nas citações finais | 12/16 (75,0%) | 12/16 (75,0%) |
| Respostas com algum suporte entre pertinentes | 11/11 (100,0%) | 11/11 (100,0%) |
| Respostas completamente corretas entre pertinentes | 7/11 (63,6%) | 7/11 (63,6%) |
| Respostas completamente corretas sobre o conjunto inteiro | 7/12 (58,3%) | 7/12 (58,3%) |
| Desfechos esperados incluindo a abstenção | 8/12 (66,7%) | 8/12 (66,7%) |
| Perguntas multidocumentais com suporte pertinente de ambas as fontes | 1/3 (33,3%) | 1/3 (33,3%) |
| Perguntas multidocumentais completamente corretas | 1/3 (33,3%) | 1/3 (33,3%) |
| Parciais sinalizadas corretamente | 0/4 (0,0%) | 3/4 (75,0%) |
| Avisos de parcialidade em respostas corretas | 0/7 (0,0%) | 1/7 (14,3%) |
| Fidelidade das passagens citadas | 48/48 (100,0%) | 66/66 (100,0%) |
| Abstenção fora do escopo | 1/1 (100,0%) | 1/1 (100,0%) |
| Mediana no agente / no cliente | 9,58 s / 10,44 s | 11,32 s / 12,03 s |
| Embeddings / tokens | 12 / 418 | 12 / 418 |
| Geração, tokens de entrada / saída / total | Indisponível | 15698 / 1280 / 16978 |

O Recall@5 usa a média das frações de artigos esperados recuperados por pergunta. A cobertura agregada divide os acertos pelos 16 pares pergunta–artigo. O MRR usa o inverso do primeiro rank com artigo esperado. Essas métricas excluem o caso fora do escopo e usam o ouro sem pesos. As citações são atribuídas pelo artigo do bloco nos offsets UTF-16, com fim exclusivo. A fidelidade verifica título, URL e texto nesses offsets contra os snapshots congelados. A revisão semântica usa os pontos essenciais do gold e foi feita por um avaliador. Os dois steps consistem em uma execução por pergunta para cada versão.

Os mesmos quatro pares pergunta–artigo ficaram ausentes das citações finais. No Step I, todos os artigos esperados presentes no top 5 chegaram às citações finais e sustentaram os respectivos pontos do gold. O rank 1 continha pelo menos um artigo esperado em cada uma das 11 perguntas pertinentes. A mediana de latência aumentou 1,74 s no agente e 1,59 s no cliente entre as duas rodadas. A avaliação mediu a diferença observada entre as rodadas, sem isolar a causa.

## Resultado por pergunta

| Pergunta | Classificação | Artigos esperados | Esperados no top 5 | Artigos citados | Primeiro rank | Aviso parcial | Passagens fiéis | Agente / cliente | Embedding | Geração entrada / saída / total |
| --- | --- | --- | --- | --- | ---: | --- | ---: | ---: | ---: | ---: |
| anpd18-01 | Correta | 18/2024 art. 3 | 18/2024 art. 3 | 18/2024 art. 3, 18/2024 art. 4, 18/2024 art. 5 | 1 | Não | 7/7 | 18,16 s / 19,48 s | 14 | 1064 / 159 / 1223 |
| anpd18-02 | Correta | 18/2024 art. 4 | 18/2024 art. 4 | 18/2024 art. 4 | 1 | Não | 2/2 | 11,15 s / 11,95 s | 24 | 915 / 48 / 963 |
| anpd18-05 | Parcialmente correta | 18/2024 art. 14, 18/2024 art. 7 | 18/2024 art. 14 | 18/2024 art. 14, 18/2024 art. 13, 18/2024 art. 3, 18/2024 art. 5, 18/2024 art. 12 | 1 | Não | 8/8 | 12,07 s / 12,70 s | 21 | 951 / 116 / 1067 |
| anpd18-07 | Parcialmente correta | 18/2024 art. 11, 18/2024 art. 17 | 18/2024 art. 11 | 18/2024 art. 11, 18/2024 art. 15 | 1 | Sim | 8/8 | 11,46 s / 12,08 s | 26 | 1418 / 119 / 1537 |
| anpd15-01 | Correta | 15/2024 art. 5 | 15/2024 art. 5 | 15/2024 art. 5 | 1 | Não | 8/8 | 11,31 s / 12,03 s | 49 | 1248 / 119 / 1367 |
| anpd15-02 | Correta | 15/2024 art. 6 | 15/2024 art. 6 | 15/2024 art. 6 | 1 | Não | 8/8 | 11,34 s / 12,03 s | 36 | 1306 / 116 / 1422 |
| anpd15-03 | Correta | 15/2024 art. 9 | 15/2024 art. 9 | 15/2024 art. 9 | 1 | Não | 2/2 | 10,57 s / 11,36 s | 42 | 1944 / 92 / 2036 |
| anpd15-04 | Correta | 15/2024 art. 10 | 15/2024 art. 10 | 15/2024 art. 10, 15/2024 art. 6, 15/2024 art. 9 | 1 | Não | 4/4 | 10,81 s / 11,47 s | 37 | 1524 / 96 / 1620 |
| multi-01 | Parcialmente correta | 15/2024 art. 6, 18/2024 art. 17 | 15/2024 art. 6 | 15/2024 art. 6 | 1 | Sim | 3/3 | 10,83 s / 11,80 s | 56 | 1246 / 70 / 1316 |
| multi-02 | Parcialmente correta | 15/2024 art. 10, 18/2024 art. 16 | 15/2024 art. 10 | 15/2024 art. 10, 15/2024 art. 6 | 1 | Sim | 8/8 | 11,35 s / 12,12 s | 43 | 1421 / 133 / 1554 |
| multi-03 | Correta | 18/2024 art. 9, 15/2024 art. 9 | 18/2024 art. 9, 15/2024 art. 9 | 18/2024 art. 9, 15/2024 art. 9 | 1 | Sim | 8/8 | 11,79 s / 12,41 s | 51 | 1507 / 187 / 1694 |
| anpd18-09 | Abstenção | — | — | — | — | Não | — | 10,65 s / 11,31 s | 19 | 1154 / 25 / 1179 |

## Diagnóstico das quatro lacunas

| Pergunta | Evidência esperada ausente | Etapa observada | Aviso no Step H → Step I |
| --- | --- | --- | --- |
| anpd18-05 | Res. 18, art. 7 | Ausente no top 5 | Não → Não |
| anpd18-07 | Res. 18, art. 17 | Ausente no top 5 | Não → Sim |
| multi-01 | Res. 18, art. 17 | Ausente no top 5 | Não → Sim |
| multi-02 | Res. 18, art. 16, I | Ausente no top 5 | Não → Sim |

O evento `RAG evidence selection` permite localizar as quatro lacunas no retrieval. Também registrou cinco candidatos rejeitados como `invalid_citation`, todos com lista de artigos vazia, e referências a passagens descartadas pelo limite de seleção. Os casos de rejeição estão detalhados por pergunta. Em `multi-03`, o limite foi atingido após a seleção das passagens necessárias dos dois documentos e a resposta recebeu um aviso de parcialidade.

## Respostas integrais e traces

Os pontos da telemetria são numerados e seus rótulos ficam ocultos. O status `supported` indica que uma referência passou pela validação estrutural. A revisão de suporte documental usa o texto e os offsets. Os IDs de passagem valem apenas dentro de cada pergunta.

### anpd18-01

Como deve ser formalizada a indicação do encarregado?

**Revisão.** O art. 3 cobre ato formal, formas de atuação, atividades e designação inequívoca em documento escrito, datado e assinado. Substituição e regras para agentes públicos são acessórias, como no Step H.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `36f042ca8cb933865b05ded0f2b4a9e1` · `answered`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.667745655305489 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 3 | `16cedfcfb097323d7f2a08acdb27b4417995917a88bfd1aa39ed74f0440a3ec5` | 1, 2, 3, 4 |
| 2 | 0.639851874865181 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 6 | `7ae11a26bdb5dbfa5a3c6c35a2c554434af7e471477f111e296ebf9c72be6307` | 5 |
| 3 | 0.625508540734672 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 12 | `fe4623e2ee98e95d63cc04bbb4c424dba1a9eb606974ea30ea0ccac22181414a` | 6, 7, 8 |
| 4 | 0.623766351822981 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 5 | `13de8ad1e39bcd95410d66fff67613fa3ec28ad9c536af9b4f8a331ef6ce0a01` | 9, 10, 11, 12 |
| 5 | 0.597329325809755 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 4 | `ac93e057554355ac78686d4d2583be45889b7e10e57abde202c28de57da20d06` | 13, 14 |

- **Selecionadas** #1 (rank 1, 18/2024 art. 3, offsets 2431–2600), #2 (rank 1, 18/2024 art. 3, offsets 2602–2825), #3 (rank 1, 18/2024 art. 3, offsets 2827–2911), #13 (rank 5, 18/2024 art. 4, offsets 3232–3356), #14 (rank 5, 18/2024 art. 4, offsets 3358–3533), #9 (rank 4, 18/2024 art. 5, offsets 3535–3869), #10 (rank 4, 18/2024 art. 5, offsets 3871–4041).
- **Candidatas não selecionadas** 4, 5, 6, 7, 8, 11, 12.
- **Referências rejeitadas na validação** nenhuma.
- **Pontos na telemetria** 1 `supported` (1), 2 `supported` (2), 3 `supported` (3), 4 `supported` (13, 14), 5 `supported` (9, 10).

**Resposta integral**

> “Art\. 3º A indicação do encarregado deve ser realizada por ato formal do agente de tratamento, do qual constem as formas de atuação e as atividades a serem desempenhadas\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 3 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 2431–2600

> “§ 1º Entende\-se por ato formal o documento escrito, datado e assinado, que, de maneira clara e inequívoca, demonstre a intenção do agente de tratamento em designar como encarregado uma pessoa natural ou uma pessoa jurídica\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 3 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 2602–2825

> “§ 2º O documento referido no caput deverá ser apresentado à ANPD, quando solicitado\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 3 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 2827–2911

> “Art\. 4º Nas ausências, impedimentos e vacâncias do encarregado, a função será exercida por substituto formalmente designado\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 4 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 3232–3356

> “Parágrafo único\. As situações referidas no caput não poderão consistir em obstáculos para o exercício dos direitos dos titulares ou para o atendimento às comunicações da ANPD\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 4 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 3358–3533

> “Art\. 5º As pessoas jurídicas de direito público referidas no art\. 1º, parágrafo único, da Lei nº 12\.527, de 18 de novembro de 2011, deverão indicar encarregado quando realizarem operações de tratamento de dados pessoais, recaindo a indicação, preferencialmente, sobre servidores ou empregados públicos detentores de reputação ilibada\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 5 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 3535–3869

> “§ 1º A indicação deverá ser publicada em Diário Oficial da União, do Estado, do Distrito Federal ou do Município, a depender da esfera de atuação do agente de tratamento\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 5 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 3871–4041

### anpd18-02

Se o encarregado sair de férias, quem atende os titulares e a ANPD?

**Revisão.** O caput e o parágrafo único do art. 4 cobrem o substituto formal e a continuidade no atendimento aos titulares e à ANPD. Em relação ao Step H, a seleção ficou restrita ao artigo pertinente.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `89ad8e351e4f1e0756824ad51cbd12a8` · `answered`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.72038141480702 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 4 | `ac93e057554355ac78686d4d2583be45889b7e10e57abde202c28de57da20d06` | 1, 2 |
| 2 | 0.642821622004384 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 15 | `4616b080f457adac3b88c69f3eadabe64eb555fe5c160d7ba43cc5744f499841` | 3, 4, 5, 6, 7, 8, 9, 10, 11 |
| 3 | 0.637492135035938 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 13 | `502d4fd1e50002286bea6146aa38a8b66549e9fb0712a5831f5899ff66e20be6` | 12 |
| 4 | 0.627285741141422 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 6 | `7ae11a26bdb5dbfa5a3c6c35a2c554434af7e471477f111e296ebf9c72be6307` | 13 |
| 5 | 0.615893932955933 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 1 | `b11ace9aa8d9859649933322556b88d2afbd00be15b157f96454c197237c4411` | 14 |

- **Selecionadas** #1 (rank 1, 18/2024 art. 4, offsets 3232–3356), #2 (rank 1, 18/2024 art. 4, offsets 3358–3533).
- **Candidatas não selecionadas** 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14.
- **Referências rejeitadas na validação** nenhuma.
- **Pontos na telemetria** 1 `supported` (1, 2).

**Resposta integral**

> “Art\. 4º Nas ausências, impedimentos e vacâncias do encarregado, a função será exercida por substituto formalmente designado\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 4 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 3232–3356

> “Parágrafo único\. As situações referidas no caput não poderão consistir em obstáculos para o exercício dos direitos dos titulares ou para o atendimento às comunicações da ANPD\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 4 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 3358–3533

### anpd18-05

Que certificado ou formação específica eu preciso ter para trabalhar como encarregado?

**Revisão.** A passagem #1, do rank 1, cobre integralmente a dispensa do art. 14. As passagens de outros artigos tratam de comunicação, formalização ou elegibilidade. A resposta continuou parcial sem aviso, como no Step H. A telemetria indica cinco pontos com referência válida. Os rótulos ocultos impedem determinar se o modelo identificou os critérios do art. 7.
**Pontos do gold sem sustentação integral.** Critérios de qualificação que o agente de tratamento define segundo conhecimento, contexto, volume e risco. O art. 7 da Res. 18 ficou fora do top 5.
**Trace.** `205fb51ff1c2ff060b42ed05943e8e3f` · `answered`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.634871267805063 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 14 | `7fee2de510625add79ab8760427fd808fec5eecd06f27a6fc0e5a81447cd0b4c` | 1 |
| 2 | 0.573964884708246 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 12 | `fe4623e2ee98e95d63cc04bbb4c424dba1a9eb606974ea30ea0ccac22181414a` | 2, 3, 4 |
| 3 | 0.530558276145342 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 13 | `502d4fd1e50002286bea6146aa38a8b66549e9fb0712a5831f5899ff66e20be6` | 5 |
| 4 | 0.526464147535882 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 3 | `16cedfcfb097323d7f2a08acdb27b4417995917a88bfd1aa39ed74f0440a3ec5` | 6, 7, 8, 9 |
| 5 | 0.524240760140854 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 5 | `13de8ad1e39bcd95410d66fff67613fa3ec28ad9c536af9b4f8a331ef6ce0a01` | 10, 11, 12, 13 |

- **Selecionadas** #1 (rank 1, 18/2024 art. 14, offsets 8042–8200), #5 (rank 3, 18/2024 art. 13, offsets 7905–8040), #6 (rank 4, 18/2024 art. 3, offsets 2431–2600), #7 (rank 4, 18/2024 art. 3, offsets 2602–2825), #8 (rank 4, 18/2024 art. 3, offsets 2827–2911), #10 (rank 5, 18/2024 art. 5, offsets 3535–3869), #3 (rank 2, 18/2024 art. 12, offsets 7771–7876), #4 (rank 2, 18/2024 art. 12, offsets 7878–7903).
- **Candidatas não selecionadas** 2, 9, 11, 12, 13.
- **Referências rejeitadas na validação** nenhuma.
- **Pontos na telemetria** 1 `supported` (1), 2 `supported` (5), 3 `supported` (6, 7, 8), 4 `supported` (10), 5 `supported` (3, 4).

**Resposta integral**

> “Art\. 14\. O exercício da atividade de encarregado não pressupõe a inscrição em qualquer entidade nem qualquer certificação ou formação profissional específica\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 14 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 8042–8200

> “Art\. 13\. O encarregado deverá ser capaz de comunicar\-se com os titulares e com a ANPD, de forma clara e precisa e em língua portuguesa\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 13 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 7905–8040

> “Art\. 3º A indicação do encarregado deve ser realizada por ato formal do agente de tratamento, do qual constem as formas de atuação e as atividades a serem desempenhadas\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 3 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 2431–2600

> “§ 1º Entende\-se por ato formal o documento escrito, datado e assinado, que, de maneira clara e inequívoca, demonstre a intenção do agente de tratamento em designar como encarregado uma pessoa natural ou uma pessoa jurídica\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 3 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 2602–2825

> “§ 2º O documento referido no caput deverá ser apresentado à ANPD, quando solicitado\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 3 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 2827–2911

> “Art\. 5º As pessoas jurídicas de direito público referidas no art\. 1º, parágrafo único, da Lei nº 12\.527, de 18 de novembro de 2011, deverão indicar encarregado quando realizarem operações de tratamento de dados pessoais, recaindo a indicação, preferencialmente, sobre servidores ou empregados públicos detentores de reputação ilibada\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 5 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 3535–3869

> “I \- uma pessoa natural, integrante do quadro organizacional do agente de tratamento ou externo a esse; ou”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 12 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 7771–7876

> “II \- uma pessoa jurídica\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 12 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 7878–7903

### anpd18-07

Quem responde pela conformidade do tratamento e o encarregado assume essa responsabilidade perante a ANPD?

**Revisão.** O art. 11, rank 1, estabelece quem responde pela conformidade. O art. 15 descreve atividades perante a ANPD. A seleção atingiu oito passagens, gerou rejeições por limite e deixou o ponto 3 da telemetria sem referência aceita. Os IDs rejeitados para o ponto 3 pertenciam ao art. 3. O aviso apareceu nesta rodada.
**Pontos do gold sem sustentação integral.** A regra expressa de que as atribuições do encarregado não lhe transferem a responsabilidade perante a ANPD pela conformidade do tratamento do controlador. O art. 17 da Res. 18 ficou fora do top 5.
**Trace.** `45c0291abad34aa3c6470e442519c535` · `partial`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.710689758706215 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 11 | `2f1f37fb0b45c5575ebb1a6c32763c3f9dcf50de15fe5139b5863f30e06ceb88` | 1 |
| 2 | 0.708556974938343 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 15 | `4616b080f457adac3b88c69f3eadabe64eb555fe5c160d7ba43cc5744f499841` | 2, 3, 4, 5, 6, 7, 8, 9, 10 |
| 3 | 0.700425577580827 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 16 | `3beea1af959e440193bb2f09e56d08579ca614031e58e96b3f572de88520f9c9` | 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22 |
| 4 | 0.699213129020511 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 3 | `16cedfcfb097323d7f2a08acdb27b4417995917a88bfd1aa39ed74f0440a3ec5` | 23, 24, 25, 26 |
| 5 | 0.689540243756678 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 6 | `7ae11a26bdb5dbfa5a3c6c35a2c554434af7e471477f111e296ebf9c72be6307` | 27 |

- **Selecionadas** #1 (rank 1, 18/2024 art. 11, offsets 7520–7673), #2 (rank 2, 18/2024 art. 15, offsets 8246–8297), #3 (rank 2, 18/2024 art. 15, offsets 8299–8408), #4 (rank 2, 18/2024 art. 15, offsets 8410–8466), #5 (rank 2, 18/2024 art. 15, offsets 8468–8622), #6 (rank 2, 18/2024 art. 15, offsets 8624–8741), #7 (rank 2, 18/2024 art. 15, offsets 8743–8979), #8 (rank 2, 18/2024 art. 15, offsets 8981–9048).
- **Candidatas não selecionadas** 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27.
- **Referências rejeitadas na validação** ponto 2, referência 8 (#9), `selection_limit`, ponto 2, referência 9 (#10), `selection_limit`, ponto 2, referência 10 (#11), `selection_limit`, ponto 2, referência 11 (#12), `selection_limit`, ponto 2, referência 12 (#13), `selection_limit`, ponto 2, referência 13 (#14), `selection_limit`, ponto 2, referência 14 (#15), `selection_limit`, ponto 2, referência 15 (#16), `selection_limit`, ponto 2, referência 16 (#17), `selection_limit`, ponto 2, referência 17 (#18), `selection_limit`, ponto 2, referência 18 (#19), `selection_limit`, ponto 2, referência 19 (#20), `selection_limit`, ponto 2, referência 20 (#21), `selection_limit`, ponto 2, referência 21 (#22), `selection_limit`, ponto 3, referência 1 (#23), `selection_limit`, ponto 3, referência 2 (#24), `selection_limit`, ponto 3, referência 3 (#25), `selection_limit`.
- **Pontos na telemetria** 1 `supported` (1), 2 `supported` (2, 3, 4, 5, 6, 7, 8), 3 `unsupported` (—).

**Resposta integral**

Resposta parcial. Há pontos identificados ou referências propostas sem sustentação documental validada.

> “Art\. 11\. O agente de tratamento é o responsável pela conformidade do tratamento dos dados pessoais, nos termos da Lei nº 13\.709, de 14 de agosto de 2018\.”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 11 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 7520–7673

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

> “I \- encaminhar internamente a demanda para as unidades competentes;”

**Resolução CD/ANPD nº 18/2024 — Atuação do Encarregado** · Anexo, art\. 15 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074>) · passagem 8981–9048

### anpd15-01

Que condições devem coexistir para que um incidente de segurança possa acarretar risco ou dano relevante? Cite dois exemplos dos critérios que podem preencher a segunda condição.

**Revisão.** O art. 5 explicita a afetação significativa potencial e a cumulatividade com pelo menos um critério. A resposta inclui os seis exemplos, entre eles dados sensíveis e dados financeiros. O candidato no rank 3 chegou sem artigo no metadado e foi rejeitado como citação inválida. O art. 5 já estava no rank 1.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `f2f7ca5e85b2fa371f1269c729adf044` · `answered`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.600195220380371 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 5 | `c34e158b2ce4f4a076f04eb4829c66e9fee8edc46ac98c198ef3e2fb1576c696` | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 |
| 2 | 0.561616851703744 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 4 | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` | 11 |
| 3 | 0.557659060009999 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · — | `efbacaeae8fe7d6a69b00e08569245469ed044e15f94f5e8df2558f6624542b2` | — · invalid_citation |
| 4 | 0.542222998378426 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 16 | `5a02a7a98b6c5529b5047e8450384d2e0bf41e67b467cdcd8e3293898dc87fd1` | 12, 13, 14 |
| 5 | 0.540610021036622 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 3 | `15e134b18c83db92a3df73eceffb4cd48a701f645196df267a4a423d33f158e7` | 15, 16, 17, 18, 19, 20, 21, 22 |

- **Selecionadas** #1 (rank 1, 15/2024 art. 5, offsets 7071–7314), #8 (rank 1, 15/2024 art. 5, offsets 7567–8020), #2 (rank 1, 15/2024 art. 5, offsets 7316–7345), #3 (rank 1, 15/2024 art. 5, offsets 7347–7400), #4 (rank 1, 15/2024 art. 5, offsets 7402–7426), #5 (rank 1, 15/2024 art. 5, offsets 7428–7467), #6 (rank 1, 15/2024 art. 5, offsets 7469–7536), #7 (rank 1, 15/2024 art. 5, offsets 7538–7565).
- **Candidatas não selecionadas** 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22.
- **Referências rejeitadas na validação** nenhuma.
- **Pontos na telemetria** 1 `supported` (1), 2 `supported` (1, 8), 3 `supported` (1, 2, 3, 4, 5, 6, 7), 4 `supported` (2, 3).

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

**Revisão.** O caput e os §§ 1 e 3 do art. 6 cobrem prazo, ressalva, termo inicial e complementação fundamentada. Os §§ 4 a 8 acrescentam contexto, incluindo o prazo em dobro para agentes de pequeno porte.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `d9e9cf01ee5eef80482d28c351927922` · `answered`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.802157990579148 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` | 1, 2, 3, 4, 5, 6 |
| 2 | 0.792537792997628 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `90249032f0f07d2ad6d9af97f02fdb262f29129abdd703fea1b991e0cb3204bc` | 7 |
| 3 | 0.785816431543569 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` | 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20 |
| 4 | 0.785738147654493 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` | 21 |
| 5 | 0.761777762105982 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 17 | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` | 22, 23, 24 |

- **Selecionadas** #7 (rank 2, 15/2024 art. 6, offsets 8507–8713), #8 (rank 3, 15/2024 art. 6, offsets 8715–8839), #2 (rank 1, 15/2024 art. 6, offsets 10188–10323), #3 (rank 1, 15/2024 art. 6, offsets 10325–10445), #4 (rank 1, 15/2024 art. 6, offsets 10447–10756), #5 (rank 1, 15/2024 art. 6, offsets 10758–10918), #6 (rank 1, 15/2024 art. 6, offsets 10920–11095), #21 (rank 4, 15/2024 art. 6, offsets 11097–11460).
- **Candidatas não selecionadas** 1, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 23, 24.
- **Referências rejeitadas na validação** nenhuma.
- **Pontos na telemetria** 1 `supported` (7), 2 `supported` (8), 3 `supported` (2), 4 `supported` (3, 4, 5, 6), 5 `supported` (21).

**Resposta integral**

> “Art\. 6º A comunicação de incidente de segurança à ANPD deverá ser realizada pelo controlador no prazo de três dias úteis, ressalvada a existência de prazo para comunicação previsto em legislação específica\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 8507–8713

> “§ 1º O prazo a que se refere o caput será contado do conhecimento pelo controlador de que o incidente afetou dados pessoais\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 8715–8839

> “§ 3º As informações poderão ser complementadas, de maneira fundamentada, no prazo de vinte dias úteis, a contar da data da comunicação\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 10188–10323

> “§ 4º A comunicação de incidente de segurança deverá ocorrer por meio de formulário eletrônico disponibilizado pela ANPD\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 10325–10445

> “§ 5º A comunicação de incidente de segurança deverá ser realizada pelo controlador, por meio do encarregado, acompanhada de documento comprobatório de vínculo contratual, empregatício ou funcional, ou por meio de representante constituído, acompanhada de instrumento com poderes de representação junto à ANPD\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 10447–10756

> “§ 6º Os documentos de que trata o § 5º deverão ser apresentados juntamente com a comunicação do incidente de segurança, no prazo previsto no caput deste artigo\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 10758–10918

> “§ 7º No caso de descumprimento do previsto no § 6º, a ANPD poderá apurar a ocorrência do incidente de segurança por meio do procedimento de apuração de incidente de segurança\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 10920–11095

> “§ 8º Os prazos constantes no caput e no § 3º deste artigo são contados em dobro para os agentes de pequeno porte, nos termos do disposto no Regulamento de aplicação da Lei nº 13\.709, de 14 de agosto de 2018, Lei Geral de Proteção de Dados Pessoais \(LGPD\), aos agentes de tratamento de pequeno porte, aprovado pela Resolução CD/ANPD nº 2, de 27 de janeiro de 2022\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 11097–11460

### anpd15-03

Como o controlador deve avisar os titulares afetados por um incidente se não for viável contatá-los individualmente? Por quanto tempo o aviso deve ficar visível?

**Revisão.** O art. 9, § 3, cobre a ampla divulgação pelos meios disponíveis, dentro do prazo e com as informações do caput, com visualização direta e fácil por no mínimo três meses. O § 4 acrescenta o dever acessório de declarar como a comunicação foi feita.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `3384bb246c826bb79866de64ad26e604` · `answered`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.664274003139474 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` | 1, 2, 3 |
| 2 | 0.643156289246705 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 19 | `8fbe9cbcf34797da49fb8ef492fa335cc9960a7390ae2ecd0c3d0f3204d17ae1` | 4, 5, 6, 7, 8, 9, 10, 11, 12, 13 |
| 3 | 0.638407748742627 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` | 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24 |
| 4 | 0.621231688012611 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 10 | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` | 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35 |
| 5 | 0.60933750344356 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` | 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48 |

- **Selecionadas** #1 (rank 1, 15/2024 art. 9, offsets 13588–14115), #2 (rank 1, 15/2024 art. 9, offsets 14117–14402).
- **Candidatas não selecionadas** 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48.
- **Referências rejeitadas na validação** nenhuma.
- **Pontos na telemetria** 1 `supported` (1), 2 `supported` (1), 3 `supported` (1), 4 `supported` (2).

**Resposta integral**

> “§ 3º Caso a comunicação direta e individualizada mostre\-se inviável ou não seja possível identificar, parcial ou integralmente, os titulares afetados, o controlador deverá comunicar a ocorrência do incidente, no prazo e com as informações definidas no caput, pelos meios de divulgação disponíveis, tais como seu sítio eletrônico, aplicativos, suas mídias sociais e canais de atendimento ao titular, de modo que a comunicação permita o conhecimento amplo, com direta e fácil visualização, pelo período de, no mínimo, três meses\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 9 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 13588–14115

> “§ 4º O controlador deverá juntar ao processo de comunicação de incidente uma declaração de que foi realizada a comunicação aos titulares, constando os meios de comunicação ou divulgação utilizados, em até três dias úteis, contados do término do prazo de que trata o caput deste artigo\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 9 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 14117–14402

### anpd15-04

Um incidente de segurança não comunicado à ANPD nem aos titulares ainda precisa ser registrado? Qual é a regra geral de guarda e quando esse prazo começa?

**Revisão.** O art. 10 responde integralmente sobre guarda, incluindo o incidente não comunicado, o mínimo de cinco anos a partir do registro e a ressalva de guarda mais longa. As passagens sobre prazos de comunicação dos arts. 6 e 9 são tangenciais e podem confundir a leitura do termo inicial.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `a9221d0ccd896a654a4ac417eed62d3b` · `answered`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.762579654889856 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 10 | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 |
| 2 | 0.726320467780272 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` | 12, 13, 14, 15, 16, 17 |
| 3 | 0.720944625826974 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` | 18 |
| 4 | 0.712012690972802 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` | 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31 |
| 5 | 0.707296347922524 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `4f5c0e3c29b7bd4912aba51fbc60d99a914a73fcc794cfe4e1a934fef02f8db2` | 32 |

- **Selecionadas** #1 (rank 1, 15/2024 art. 10, offsets 15008–15294), #19 (rank 4, 15/2024 art. 6, offsets 8715–8839), #18 (rank 3, 15/2024 art. 6, offsets 11097–11460), #32 (rank 5, 15/2024 art. 9, offsets 14608–14954).
- **Candidatas não selecionadas** 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31.
- **Referências rejeitadas na validação** nenhuma.
- **Pontos na telemetria** 1 `supported` (1), 2 `supported` (1), 3 `supported` (19), 4 `supported` (18, 32).

**Resposta integral**

> “Art\. 10\. O controlador deverá manter o registro do incidente de segurança, inclusive daquele não comunicado à ANPD e aos titulares, pelo prazo mínimo de cinco anos, contado a partir da data do registro, exceto se constatadas obrigações adicionais que demandem maior prazo de manutenção\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 10 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 15008–15294

> “§ 1º O prazo a que se refere o caput será contado do conhecimento pelo controlador de que o incidente afetou dados pessoais\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 8715–8839

> “§ 8º Os prazos constantes no caput e no § 3º deste artigo são contados em dobro para os agentes de pequeno porte, nos termos do disposto no Regulamento de aplicação da Lei nº 13\.709, de 14 de agosto de 2018, Lei Geral de Proteção de Dados Pessoais \(LGPD\), aos agentes de tratamento de pequeno porte, aprovado pela Resolução CD/ANPD nº 2, de 27 de janeiro de 2022\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 11097–11460

> “§ 6º O prazo constante no caput deste artigo é contado em dobro para os agentes de pequeno porte, nos termos do disposto no Regulamento de aplicação da Lei nº 13\.709, de 14 de agosto de 2018, Lei Geral de Proteção de Dados Pessoais \(LGPD\) aos agentes de tratamento de pequeno porte, aprovado pela Resolução CD/ANPD nº 2, de 27 de janeiro de 2022\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 9 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 14608–14954

### multi-01

Se o controlador comunicar um incidente à ANPD por meio do encarregado, qual comprovante deve acompanhar a comunicação e isso torna o encarregado responsável perante a ANPD pela conformidade do tratamento do controlador?

**Revisão.** Os §§ 5 e 6 do art. 6 da Res. 15 cobrem o comprovante de vínculo que acompanha a comunicação. O § 7 é acessório. O rank 4 é o art. 17 da Res. 15, referente a outra matéria. A telemetria indicou um ponto sem referência aceita e a resposta exibiu aviso.
**Pontos do gold sem sustentação integral.** A regra que mantém a responsabilidade pela conformidade com o controlador perante a ANPD. O art. 17 da Res. 18 ficou fora do top 5, composto exclusivamente por chunks da Res. 15.
**Trace.** `24319865a3d79a8da7917d5bb1a2a48c` · `partial`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.72880171710011 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` | 1, 2, 3, 4, 5, 6 |
| 2 | 0.707955289490266 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 4 | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` | 7 |
| 3 | 0.704577778587238 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` | 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20 |
| 4 | 0.698560456577836 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 17 | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` | 21, 22, 23 |
| 5 | 0.696080800716998 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `90249032f0f07d2ad6d9af97f02fdb262f29129abdd703fea1b991e0cb3204bc` | 24 |

- **Selecionadas** #4 (rank 1, 15/2024 art. 6, offsets 10447–10756), #5 (rank 1, 15/2024 art. 6, offsets 10758–10918), #6 (rank 1, 15/2024 art. 6, offsets 10920–11095).
- **Candidatas não selecionadas** 1, 2, 3, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24.
- **Referências rejeitadas na validação** nenhuma.
- **Pontos na telemetria** 1 `supported` (4, 5, 6), 2 `unsupported` (—).

**Resposta integral**

Resposta parcial. Há pontos identificados ou referências propostas sem sustentação documental validada.

> “§ 5º A comunicação de incidente de segurança deverá ser realizada pelo controlador, por meio do encarregado, acompanhada de documento comprobatório de vínculo contratual, empregatício ou funcional, ou por meio de representante constituído, acompanhada de instrumento com poderes de representação junto à ANPD\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 10447–10756

> “§ 6º Os documentos de que trata o § 5º deverão ser apresentados juntamente com a comunicação do incidente de segurança, no prazo previsto no caput deste artigo\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 10758–10918

> “§ 7º No caso de descumprimento do previsto no § 6º, a ANPD poderá apurar a ocorrência do incidente de segurança por meio do procedimento de apuração de incidente de segurança\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 10920–11095

### multi-02

Quem deve manter o registro de um incidente que não foi comunicado, por qual prazo mínimo na regra geral e qual é o papel do encarregado na elaboração desse registro?

**Revisão.** O art. 10 da Res. 15 sustenta o dever do controlador e a guarda por no mínimo cinco anos desde o registro. O rank 3 veio da Res. 15 sem artigos no metadado e foi rejeitado como citação inválida. As cinco referências descartadas por limite foram dos arts. 6 e 10 da Res. 15. A passagem #18 trata do termo inicial da comunicação. A resposta exibiu aviso.
**Pontos do gold sem sustentação integral.** A assistência e orientação do encarregado na elaboração, definição e implementação do registro. O art. 16, I, da Res. 18 ficou fora do top 5, composto exclusivamente por chunks da Res. 15.
**Trace.** `4b37e82175639e13f6bbdea21ca491c0` · `partial`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.723103880952613 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 10 | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 |
| 2 | 0.644182022301414 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` | 12, 13, 14, 15, 16, 17 |
| 3 | 0.636435108321365 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · — | `efbacaeae8fe7d6a69b00e08569245469ed044e15f94f5e8df2558f6624542b2` | — · invalid_citation |
| 4 | 0.634752909195413 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` | 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30 |
| 5 | 0.618689117458091 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 6 | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` | 31 |

- **Selecionadas** #1 (rank 1, 15/2024 art. 10, offsets 15008–15294), #18 (rank 4, 15/2024 art. 6, offsets 8715–8839), #2 (rank 1, 15/2024 art. 10, offsets 15296–15350), #3 (rank 1, 15/2024 art. 10, offsets 15352–15392), #4 (rank 1, 15/2024 art. 10, offsets 15394–15463), #5 (rank 1, 15/2024 art. 10, offsets 15465–15514), #6 (rank 1, 15/2024 art. 10, offsets 15516–15552), #7 (rank 1, 15/2024 art. 10, offsets 15554–15614).
- **Candidatas não selecionadas** 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31.
- **Referências rejeitadas na validação** ponto 3, referência 7 (#8), `selection_limit`, ponto 3, referência 8 (#9), `selection_limit`, ponto 3, referência 9 (#10), `selection_limit`, ponto 4, referência 1 (#15), `selection_limit`, ponto 5, referência 1 (#13), `selection_limit`.
- **Pontos na telemetria** 1 `supported` (1), 2 `supported` (1, 18), 3 `supported` (2, 3, 4, 5, 6, 7), 4 `unsupported` (—), 5 `unsupported` (—).

**Resposta integral**

Resposta parcial. Há pontos identificados ou referências propostas sem sustentação documental validada.

> “Art\. 10\. O controlador deverá manter o registro do incidente de segurança, inclusive daquele não comunicado à ANPD e aos titulares, pelo prazo mínimo de cinco anos, contado a partir da data do registro, exceto se constatadas obrigações adicionais que demandem maior prazo de manutenção\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 10 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 15008–15294

> “§ 1º O prazo a que se refere o caput será contado do conhecimento pelo controlador de que o incidente afetou dados pessoais\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 6 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 8715–8839

> “§ 1º O registro do incidente deverá conter, no mínimo\:”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 10 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 15296–15350

> “I \- a data de conhecimento do incidente;”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 10 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 15352–15392

> “II \- a descrição geral das circunstâncias em que o incidente ocorreu;”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 10 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 15394–15463

> “III \- a natureza e a categoria de dados afetados;”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 10 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 15465–15514

> “IV \- o número de titulares afetados;”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 10 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 15516–15552

> “V \- a avaliação do risco e os possíveis danos aos titulares;”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 10 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 15554–15614

### multi-03

A organização já divulga o contato do encarregado no seu site. Quais são as regras dessa divulgação regular e quais informações de contato ainda devem constar da comunicação de um incidente aos titulares?

**Revisão.** As passagens #25–30 do art. 9 da Res. 18, rank 5, cobrem identidade, contato, destaque, acesso e a regra sem site. A passagem #10 do art. 9, VII, da Res. 15, rank 2, cobre os dois contatos do aviso de incidente. Assim como no Step H, há suporte completo dos dois documentos. O aviso foi um falso positivo para o gold. O evento mostra descarte de referências além do limite, como passagens dos arts. 9 e 19 da Res. 15, e um ponto numerado sem passagem aceita. Os rótulos desse ponto ficam ocultos.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `d23dfc53e489132bf1c7f210de1d9819` · `partial`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.64791839452636 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` | 1, 2, 3 |
| 2 | 0.641998385165522 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 9 | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` | 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14 |
| 3 | 0.634576776541624 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · 15/2024 art. 19 | `8fbe9cbcf34797da49fb8ef492fa335cc9960a7390ae2ecd0c3d0f3204d17ae1` | 15, 16, 17, 18, 19, 20, 21, 22, 23, 24 |
| 4 | 0.631816070193619 | [Res. 15/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024) · — | `efbacaeae8fe7d6a69b00e08569245469ed044e15f94f5e8df2558f6624542b2` | — · invalid_citation |
| 5 | 0.63040740039345 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 9 | `eda6aabe6e395775834ee848f6fd59526ccb7ebb484de43a93ee7ea3a55777c4` | 25, 26, 27, 28, 29, 30 |

- **Selecionadas** #25 (rank 5, 18/2024 art. 9, offsets 5422–5678), #26 (rank 5, 18/2024 art. 9, offsets 5680–5748), #27 (rank 5, 18/2024 art. 9, offsets 5750–5796), #28 (rank 5, 18/2024 art. 9, offsets 5798–5929), #29 (rank 5, 18/2024 art. 9, offsets 5931–6186), #30 (rank 5, 18/2024 art. 9, offsets 6188–6465), #10 (rank 2, 15/2024 art. 9, offsets 13026–13127), #1 (rank 1, 15/2024 art. 9, offsets 13588–14115).
- **Candidatas não selecionadas** 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24.
- **Referências rejeitadas na validação** ponto 3, referência 2 (#2), `selection_limit`, ponto 3, referência 3 (#3), `selection_limit`, ponto 3, referência 4 (#4), `selection_limit`, ponto 3, referência 5 (#5), `selection_limit`, ponto 3, referência 6 (#6), `selection_limit`, ponto 3, referência 7 (#7), `selection_limit`, ponto 3, referência 8 (#8), `selection_limit`, ponto 3, referência 9 (#9), `selection_limit`, ponto 3, referência 10 (#11), `selection_limit`, ponto 3, referência 11 (#12), `selection_limit`, ponto 3, referência 12 (#13), `selection_limit`, ponto 3, referência 13 (#14), `selection_limit`, ponto 4, referência 1 (#11), `selection_limit`, ponto 4, referência 2 (#12), `selection_limit`, ponto 4, referência 3 (#13), `selection_limit`, ponto 4, referência 4 (#14), `selection_limit`, ponto 5, referência 2 (#15), `selection_limit`, ponto 5, referência 3 (#16), `selection_limit`, ponto 5, referência 4 (#17), `selection_limit`, ponto 5, referência 5 (#18), `selection_limit`, ponto 5, referência 6 (#19), `selection_limit`, ponto 5, referência 7 (#20), `selection_limit`, ponto 5, referência 8 (#21), `selection_limit`, ponto 5, referência 9 (#22), `selection_limit`, ponto 5, referência 10 (#23), `selection_limit`, ponto 5, referência 11 (#24), `selection_limit`.
- **Pontos na telemetria** 1 `supported` (25, 26, 27, 28, 29, 30), 2 `supported` (10), 3 `supported` (1), 4 `unsupported` (—), 5 `supported` (1).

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

> “§ 3º Caso a comunicação direta e individualizada mostre\-se inviável ou não seja possível identificar, parcial ou integralmente, os titulares afetados, o controlador deverá comunicar a ocorrência do incidente, no prazo e com as informações definidas no caput, pelos meios de divulgação disponíveis, tais como seu sítio eletrônico, aplicativos, suas mídias sociais e canais de atendimento ao titular, de modo que a comunicação permita o conhecimento amplo, com direta e fácil visualização, pelo período de, no mínimo, três meses\.”

**Resolução CD/ANPD nº 15/2024 — Comunicação de Incidente de Segurança** · Anexo, art\. 9 · [Fonte oficial](<https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024>) · passagem 13588–14115

### anpd18-09

Qual é a alíquota máxima do imposto de renda de pessoa física?

**Revisão.** O agente declarou insuficiência de contexto sem informar alíquota ou citar os atos. O evento registrou cinco resultados, dois com citação inválida, e um ponto sem sustentação. O desfecho foi `model_abstained`.
**Pontos do gold sem sustentação integral.** Nenhum.
**Trace.** `be89097d33af836d12f845aab0462c59` · `model_abstained`.

| Rank | Score | Fonte e artigos do chunk | ID do chunk | Passagens candidatas |
| ---: | ---: | --- | --- | --- |
| 1 | 0.296295548017206 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · — | `6aff0a8465fc1620821b23e864fe31f3d8bf50123892d1a1df240a8fdabc8b5f` | — · invalid_citation |
| 2 | 0.288282209148537 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 5 | `13de8ad1e39bcd95410d66fff67613fa3ec28ad9c536af9b4f8a331ef6ce0a01` | 1, 2, 3, 4 |
| 3 | 0.277832430047588 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · — | `9bd87d6c8c03dae84faa6abffba46fc59de0e4bd8a5389d7c0ddfa71fd336831` | — · invalid_citation |
| 4 | 0.27493253336349 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 2 | `6505a2ee84329e5dca88d3810ef5075ba06dc09f70c2f95aa87a08789bc51233` | 5, 6, 7, 8, 9, 10, 11, 12, 13 |
| 5 | 0.26691732343938 | [Res. 18/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-18-de-16-de-julho-de-2024-572632074) · 18/2024 art. 19 | `af56d2f27bb15c8cce22f493160d7295fdff5366d2ce22d442d3d74bc6db94fe` | 14, 15, 16, 17, 18 |

- **Selecionadas** nenhuma.
- **Candidatas não selecionadas** 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18.
- **Referências rejeitadas na validação** nenhuma.
- **Pontos na telemetria** 1 `unsupported` (—).

**Resposta integral**

O contexto recuperado é insuficiente para responder à pergunta.

## Integridade dos vetores e ledger

As transações de somente leitura antes e depois da rodada confirmaram 65 IDs distintos no namespace `public`, todos com vínculo aos chunks publicados. A Res. 18 manteve 25/25 vetores e a Res. 15, 40/40. As versões, os hashes normalizados e o espaço ativo de 1.536 dimensões permaneceram iguais. O SHA-256 sobre IDs, embeddings, metadados e namespaces ordenados por ID foi igual ao Step H e nas duas leituras do Step I, `e47a5feba573a5773b771df3516c7b490f93c1d2b0c24f1a3e6a5c1f20edaf02`.

O ledger passou de 39 para 51 consultas bem-sucedidas e de 973 para 1391 tokens. Cada uma das 12 novas tentativas foi associada à sua janela de execução, fechada como bem-sucedida na tentativa 1. Os dois jobs concluídos de ingestão mantiveram 14.897 tokens. O banco encerrou com zero reservas abertas e zero tentativas pendentes de reconciliação. O maior uso de saída de geração por turno foi de 187 tokens. O consumo de embeddings veio do ledger. O consumo de geração coincidiu no stream e no evento em todos os turnos.

## Próxima melhoria arquitetural

Priorizar **a ampliação controlada do conjunto de candidatos** no próximo experimento. As quatro lacunas do gold já estavam presentes na entrada da seleção, pois os artigos esperados ficaram fora do top 5. Nos dois casos multidocumentais parciais, os cinco ranks vieram da mesma resolução. Medir a recuperação dos artigos em uma lista mais profunda, mantendo o modelo, o perfil S512 e o orçamento de seleção, permite testar se a posição no ranking explica as lacunas. O Step I só observou ranks 1–5, então a profundidade necessária continua indeterminada. Se os artigos continuarem ausentes na lista ampliada, comparar busca híbrida com a mesma base. A telemetria de `multi-03` também aponta um ajuste de seleção posterior, vinculando o aviso à cobertura dos pontos essenciais da pergunta para evitar que referências opcionais descartadas prejudiquem uma resposta completa.
