# Step L · Avaliação final em produção

**Avaliação concluída com desvio.** O Step L recuperou 16/16 artigos esperados, sustentou integralmente 15/16 pontos do gold e apresentou 10/11 respostas completamente corretas. Nenhuma das 11 respostas pertinentes recebeu um aviso de parcialidade. Isso eliminou os sete falsos avisos do Step K, mas deixou uma resposta parcial sem aviso. O agente se absteve no caso fora do escopo.

## Execução

- Baseline `630e243881a7a9cdbdb8d2748afedb886f098915`, PR #50 integrada. A API de controle do Mastra confirmou o mesmo deployment de produção e `RAG_RETRIEVAL_TOP_K=18` antes e depois. Os 12 traces registraram K=18. A configuração hospedada mascara o nome do modelo de geração. O baseline só habilita a geração com `openai/gpt-4.1-mini` e os 12 turnos retornaram consumo de geração. A leitura do espaço ativo confirmou `text-embedding-3-small` e 1.536 dimensões. Permaneceram S512, espaço `chunks_te3s_1536_v1`, até oito passagens distintas e teto de 768 tokens de saída.
- Em 4 de dezembro de 2026, as 12 perguntas foram enviadas literalmente e uma única vez cada, na ordem original, entre 16:16:53 e 16:20:04, horário de São Paulo. SHA-256 do gold `f09ed72903b349da6ad89b7bf1065c42f2b8a423c435124331995f34c4846b06`. [Gold v2](gold-v2.jsonl)
- O Opera mostrou o Studio autenticado. Os envios usaram o endpoint autenticado `POST /api/agents/rag/stream`, com uma mensagem de usuário por turno. O texto integral veio dos eventos `text-delta`. O `traceId` do stream vinculou cada turno ao evento `RAG evidence selection` e ao span do agente. O primeiro trace confirmou o contexto antes dos onze envios restantes.
- A rodada consumiu 12 chamadas de embedding e 12 de geração, total de 24 chamadas pagas, com zero retries de inferência. O histórico de ingestão permaneceu igual. A avaliação usou a configuração hospedada existente.

## Comparação consolidada

| Métrica | [Step H](step-h-report.md) | [Step I](step-i-report.md) | [Step K](step-k-report.md) | Step L | Meta L |
| --- | ---: | ---: | ---: | ---: | ---: |
| Profundidade do retrieval | 5 | 5 | 18 | 18 | 18 |
| Recall médio no K de cada rodada | Indisponível | 81,82% | 100% | 100,00% | 100% |
| MRR no K de cada rodada | Indisponível | 1,00 | 1,00 | 1,00 | 1,00 |
| Artigos esperados recuperados | Indisponível | 12/16 | 16/16 | 16/16 | — |
| Artigos esperados presentes nas citações | 12/16 | 12/16 | 16/16 | 16/16 | — |
| Artigos esperados com sustentação integral | 12/16 | 12/16 | 16/16 | 15/16 | 16/16 |
| Respostas completamente corretas | 7/11 | 7/11 | 11/11 | 10/11 | 11/11 |
| Multidocumentais com suporte das duas fontes | 1/3 | 1/3 | 3/3 | 2/3 | 3/3 |
| Falsos avisos entre respostas corretas | 0/7 | 1/7 | 7/11 | 0/10 | Até 1/11 |
| Parciais com aviso | 0/4 | 3/4 | Sem parciais | 0/1 | — |
| Fidelidade das citações | 48/48 | 66/66 | 74/74 | 61/61 (100,00%) | 100% |
| Abstenção fora do escopo | 1/1 | 1/1 | 1/1 | 1/1 | 1/1 |
| Mediana no agente / no cliente | 9,58 s / 10,44 s | 11,32 s / 12,03 s | 12,58 s / 13,00 s | 11,60 s / 12,05 s | — |
| Passagens selecionadas | 48 | 66 | 74 | 61 | ≤8 por turno |
| Embeddings / tokens | 12 / 418 | 12 / 418 | 12 / 418 | 12 / 418 | ≤12 chamadas |
| Geração, tokens de entrada / saída / total | Indisponível | 15.698 / 1.280 / 16.978 | 38.066 / 1.786 / 39.852 | 37.875 / 1.566 / 39.441 | ≤12 chamadas |

Recall é a média das frações de artigos esperados recuperados por pergunta. MRR usa o primeiro rank com artigo esperado. As duas métricas excluem a pergunta fora do escopo. A revisão semântica confere as passagens selecionadas com a pergunta e os pontos essenciais do gold. Fidelidade exige correspondência de texto, título, URL e offsets UTF-16 com os snapshots congelados. A mediana do agente mede a duração do span raiz e a do cliente mede o intervalo até o encerramento do stream.

Em relação ao Step K, o Step L selecionou 13 passagens a menos. O consumo de embeddings se manteve em 418 tokens. A geração consumiu 191 tokens de entrada e 220 de saída a menos, uma redução de 411 tokens no total (1,03%). As medianas caíram 0,98 s no agente e 0,95 s no cliente. A rodada selecionou entre 0 e 8 passagens por turno, com média de 5,08. O ranking coincidiu em 215/216 posições por ID de chunk. A única troca ocorreu no rank 18 de `anpd18-01`.

## Resultado por pergunta

| Pergunta | Resultado | Artigos esperados | Recuperados e ranks | Artigos nas citações | Aviso | Pontos com passagem aceita | Fiéis / selecionadas | Agente / cliente | Tokens embedding | Tokens geração entrada / saída |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | ---: | ---: |
| anpd18-01 | Correta | 18/2024 art. 3 | 18/2024 art. 3 (1) | 18/2024 art. 3, 18/2024 art. 5 | Não | 5/5 | 5/5 | 16,14 s / 16,47 s | 14 | 2.190 / 128 |
| anpd18-02 | Correta | 18/2024 art. 4 | 18/2024 art. 4 (1) | 18/2024 art. 4, 18/2024 art. 15 | Não | 4/4 | 8/8 | 13,22 s / 14,12 s | 24 | 2.633 / 116 |
| anpd18-05 | Correta | 18/2024 art. 14, 18/2024 art. 7 | 18/2024 art. 14 (1), 18/2024 art. 7 (8) | 18/2024 art. 14, 18/2024 art. 13, 18/2024 art. 7 | Não | 4/4 | 3/3 | 11,30 s / 11,64 s | 21 | 2.717 / 117 |
| anpd18-07 | Correta | 18/2024 art. 11, 18/2024 art. 17 | 18/2024 art. 11 (1), 18/2024 art. 17 (8) | 18/2024 art. 11, 18/2024 art. 15, 18/2024 art. 16, 18/2024 art. 3, 18/2024 art. 6, 18/2024 art. 10, 18/2024 art. 2, 18/2024 art. 17 | Não | 8/8 | 8/8 | 14,75 s / 14,99 s | 26 | 3.098 / 257 |
| anpd15-01 | Correta | 15/2024 art. 5 | 15/2024 art. 5 (1) | 15/2024 art. 5 | Não | 2/2 | 7/7 | 11,20 s / 11,72 s | 49 | 3.601 / 71 |
| anpd15-02 | Correta | 15/2024 art. 6 | 15/2024 art. 6 (1, 2, 3, 4) | 15/2024 art. 6, 15/2024 art. 18 | Não | 7/7 | 8/8 | 11,91 s / 12,37 s | 36 | 3.291 / 180 |
| anpd15-03 | Correta | 15/2024 art. 9 | 15/2024 art. 9 (1, 3, 6, 9) | 15/2024 art. 9 | Não | 2/2 | 1/1 | 10,35 s / 11,28 s | 42 | 3.491 / 46 |
| anpd15-04 | Correta | 15/2024 art. 10 | 15/2024 art. 10 (1) | 15/2024 art. 10, 15/2024 art. 4, 15/2024 art. 6, 15/2024 art. 16 | Não | 6/6 | 6/6 | 12,76 s / 13,17 s | 37 | 3.445 / 209 |
| multi-01 | Correta | 15/2024 art. 6, 18/2024 art. 17 | 15/2024 art. 6 (1, 3, 5, 10), 18/2024 art. 17 (18) | 15/2024 art. 6, 18/2024 art. 17 | Não | 2/2 | 4/4 | 10,96 s / 11,69 s | 56 | 3.080 / 72 |
| multi-02 | Correta | 15/2024 art. 10, 18/2024 art. 16 | 15/2024 art. 10 (1), 18/2024 art. 16 (9) | 15/2024 art. 10, 18/2024 art. 16 | Não | 3/3 | 3/3 | 10,60 s / 10,97 s | 43 | 3.465 / 68 |
| multi-03 | Parcial | 18/2024 art. 9, 15/2024 art. 9 | 18/2024 art. 9 (5), 15/2024 art. 9 (1, 2, 11, 13) | 18/2024 art. 9, 15/2024 art. 9 | Não | 7/7 | 8/8 | 12,76 s / 13,56 s | 51 | 3.358 / 277 |
| anpd18-09 | Abstenção | — | — | — | Não | 0/1 | 0/0 | 10,44 s / 11,04 s | 19 | 3.506 / 25 |

## Avisos e seleção de evidências

A telemetria registrou 50/51 pontos do modelo com alguma passagem aceita, 66 referências descartadas por `selection_limit`, 0 referências inválidas (`unknown_passage`) e 8 candidatos rejeitados por `invalid_citation` na preparação. Uma referência excedente em um ponto coberto mantém o ponto estruturalmente sustentado. Um ponto sem passagem aceita pode ficar vazio desde a geração ou perder todas as suas referências na seleção. A sustentação documental dos pontos essenciais foi avaliada pelas passagens finais.

Em `anpd18-07`, o Step K apresentou um aviso. O Step L preservou as duas regras essenciais dos arts. 11 e 17 sem aviso. Os oito pontos numerados ficaram estruturalmente cobertos, apesar de 29 referências excedentes. A tolerância do Product Manager para um aviso conservador residual ficou sem aplicação nesta rodada.

Em `multi-03`, os sete pontos numerados ficaram estruturalmente cobertos. O limite descartou 34 referências, incluindo a passagem #10, rank 2, offsets 13026–13127, que enuncia os contatos exigidos pelo inciso VII. O Step K havia selecionado essa mesma passagem. O Step L manteve uma passagem sobre a descrição dos dados afetados no ponto #2, que ficou com status `supported` apesar da lacuna semântica. Houve zero falsos avisos nas dez respostas corretas e um aviso omitido na única resposta parcial. As três respostas multidocumentais citaram as duas fontes. Duas sustentaram integralmente o ponto essencial de cada fonte.

## Evidências por pergunta

Os números de passagem valem dentro de cada turno. Os ranks e as referências abaixo vêm do evento de seleção. Os IDs dos chunks identificam a evidência recuperada mesmo quando o candidato foi rejeitado na preparação.

### anpd18-01

Como deve ser formalizada a indicação do encarregado?

- **Revisão semântica.** As passagens #1 e #2 cobrem ato formal, formas de atuação, atividades e designação inequívoca por documento escrito, datado e assinado. A apresentação à ANPD e as regras para pessoas jurídicas de direito público são complementares.
- **Artigos essenciais com sustentação integral.** 18/2024 art. 3.
- **Lacunas essenciais.** Nenhuma.
- **Desfecho registrado.** `answered`.
- **Pontos estruturais.** #1 `supported` (#1, #2), #2 `supported` (#2), #3 `supported` (#1), #4 `supported` (#3), #5 `supported` (#9, #10).
- **Referências excedentes (0).** —.
- **Referências inválidas (0).** —.
- **Selecionadas.** #1 (rank 1, 18/2024 art. 3, offsets 2431–2600), #2 (rank 1, 18/2024 art. 3, offsets 2602–2825), #3 (rank 1, 18/2024 art. 3, offsets 2827–2911), #9 (rank 4, 18/2024 art. 5, offsets 3535–3869), #10 (rank 4, 18/2024 art. 5, offsets 3871–4041).

| Rank | Score | Resolução e artigos do chunk | ID do chunk | Passagens oferecidas |
| ---: | ---: | --- | --- | --- |
| 1 | 0,66773279 | 18/2024 · 18/2024 art. 3 | `16cedfcfb097323d7f2a08acdb27b4417995917a88bfd1aa39ed74f0440a3ec5` | 1, 2, 3, 4 |
| 2 | 0,63984340 | 18/2024 · 18/2024 art. 6 | `7ae11a26bdb5dbfa5a3c6c35a2c554434af7e471477f111e296ebf9c72be6307` | 5 |
| 3 | 0,62548749 | 18/2024 · 18/2024 art. 12 | `fe4623e2ee98e95d63cc04bbb4c424dba1a9eb606974ea30ea0ccac22181414a` | 6, 7, 8 |
| 4 | 0,62374087 | 18/2024 · 18/2024 art. 5 | `13de8ad1e39bcd95410d66fff67613fa3ec28ad9c536af9b4f8a331ef6ce0a01` | 9, 10, 11, 12 |
| 5 | 0,59733694 | 18/2024 · 18/2024 art. 4 | `ac93e057554355ac78686d4d2583be45889b7e10e57abde202c28de57da20d06` | 13, 14 |
| 6 | 0,58683295 | 18/2024 · 18/2024 art. 14 | `7fee2de510625add79ab8760427fd808fec5eecd06f27a6fc0e5a81447cd0b4c` | 15 |
| 7 | 0,58661780 | 18/2024 · 18/2024 art. 13 | `502d4fd1e50002286bea6146aa38a8b66549e9fb0712a5831f5899ff66e20be6` | 16 |
| 8 | 0,56863487 | 18/2024 · 18/2024 art. 1 | `b11ace9aa8d9859649933322556b88d2afbd00be15b157f96454c197237c4411` | 17 |
| 9 | 0,55476147 | 18/2024 · 18/2024 art. 21 | `b1ff82a0ec8c30aac204ccf69526d87629a0d125eea2c363d33fd2be259367fc` | 18, 19, 20, 21, 22 |
| 10 | 0,54455262 | 18/2024 · 18/2024 art. 20 | `b914b0aa24e3823b37b7fb691ba6b720fdcb407bce732ca87b4eaac3ce5f7f8f` | 23 |
| 11 | 0,54230535 | 18/2024 · 18/2024 art. 18 | `5c55227d786b001562dab8aa76bfa03e7bc0ea0ad861db33736be52ac8fe9b1b` | 24 |
| 12 | 0,53071354 | 18/2024 · 18/2024 art. 8 | `d64c53b9080ec809c4333b31cca2da1a8bd14b1c1ac49982bc2a26973df77764` | 25 |
| 13 | 0,51991371 | 18/2024 · 18/2024 art. 15 | `4616b080f457adac3b88c69f3eadabe64eb555fe5c160d7ba43cc5744f499841` | 26, 27, 28, 29, 30, 31, 32, 33, 34 |
| 14 | 0,51967267 | 18/2024 · 18/2024 art. 7 | `1e5adc5bc81786dfd2dde8ed392089f0ec6e414b89b3bb95e9fe2d553ac78d86` | 35 |
| 15 | 0,51387342 | 18/2024 · 18/2024 art. 17 | `475fe70f58bfbe5675ebb3259d1d30ac56a4d73cde10e5e8b3fa5ffeb474a291` | 36 |
| 16 | 0,51358648 | 18/2024 · 18/2024 art. 9 | `eda6aabe6e395775834ee848f6fd59526ccb7ebb484de43a93ee7ea3a55777c4` | 37, 38, 39, 40, 41, 42 |
| 17 | 0,51109847 | 18/2024 · — | `6aff0a8465fc1620821b23e864fe31f3d8bf50123892d1a1df240a8fdabc8b5f` | — · `invalid_citation` |
| 18 | 0,50424464 | 18/2024 · 18/2024 art1 | `07be581e1fdb8f7062440e4f3dddb6bb0a700ac494e6283725946164a3bac5be` | 43 |

### anpd18-02

Se o encarregado sair de férias, quem atende os titulares e a ANPD?

- **Revisão semântica.** As passagens #1 e #2 identificam o substituto formal e preservam o exercício dos direitos dos titulares e o atendimento à ANPD. As demais tratam de atribuições gerais.
- **Artigos essenciais com sustentação integral.** 18/2024 art. 4.
- **Lacunas essenciais.** Nenhuma.
- **Desfecho registrado.** `answered`.
- **Pontos estruturais.** #1 `supported` (#1, #2), #2 `supported` (#4, #5, #8, #9, #10, #11), #3 `supported` (#1), #4 `supported` (#2).
- **Referências excedentes (0).** —.
- **Referências inválidas (0).** —.
- **Selecionadas.** #1 (rank 1, 18/2024 art. 4, offsets 3232–3356), #2 (rank 1, 18/2024 art. 4, offsets 3358–3533), #4 (rank 2, 18/2024 art. 15, offsets 8299–8408), #5 (rank 2, 18/2024 art. 15, offsets 8410–8466), #8 (rank 2, 18/2024 art. 15, offsets 8743–8979), #9 (rank 2, 18/2024 art. 15, offsets 8981–9048), #10 (rank 2, 18/2024 art. 15, offsets 9050–9131), #11 (rank 2, 18/2024 art. 15, offsets 9133–9328).

| Rank | Score | Resolução e artigos do chunk | ID do chunk | Passagens oferecidas |
| ---: | ---: | --- | --- | --- |
| 1 | 0,72041334 | 18/2024 · 18/2024 art. 4 | `ac93e057554355ac78686d4d2583be45889b7e10e57abde202c28de57da20d06` | 1, 2 |
| 2 | 0,64284695 | 18/2024 · 18/2024 art. 15 | `4616b080f457adac3b88c69f3eadabe64eb555fe5c160d7ba43cc5744f499841` | 3, 4, 5, 6, 7, 8, 9, 10, 11 |
| 3 | 0,63751570 | 18/2024 · 18/2024 art. 13 | `502d4fd1e50002286bea6146aa38a8b66549e9fb0712a5831f5899ff66e20be6` | 12 |
| 4 | 0,62729513 | 18/2024 · 18/2024 art. 6 | `7ae11a26bdb5dbfa5a3c6c35a2c554434af7e471477f111e296ebf9c72be6307` | 13 |
| 5 | 0,61596129 | 18/2024 · 18/2024 art. 1 | `b11ace9aa8d9859649933322556b88d2afbd00be15b157f96454c197237c4411` | 14 |
| 6 | 0,61368502 | 18/2024 · 18/2024 art. 12 | `fe4623e2ee98e95d63cc04bbb4c424dba1a9eb606974ea30ea0ccac22181414a` | 15, 16, 17 |
| 7 | 0,61068625 | 18/2024 · 18/2024 art. 17 | `475fe70f58bfbe5675ebb3259d1d30ac56a4d73cde10e5e8b3fa5ffeb474a291` | 18 |
| 8 | 0,60093360 | 18/2024 · 18/2024 art. 14 | `7fee2de510625add79ab8760427fd808fec5eecd06f27a6fc0e5a81447cd0b4c` | 19 |
| 9 | 0,60058796 | 18/2024 · 18/2024 art. 3 | `16cedfcfb097323d7f2a08acdb27b4417995917a88bfd1aa39ed74f0440a3ec5` | 20, 21, 22, 23 |
| 10 | 0,59702661 | 18/2024 · 18/2024 art. 16 | `3beea1af959e440193bb2f09e56d08579ca614031e58e96b3f572de88520f9c9` | 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35 |
| 11 | 0,59066960 | 18/2024 · 18/2024 art2 | `21d805db3cbd2268f1198d6702c8e47ce5d619930074808895c4e5257a023f1d` | 36, 37, 38 |
| 12 | 0,58037057 | 18/2024 · 18/2024 art. 18 | `5c55227d786b001562dab8aa76bfa03e7bc0ea0ad861db33736be52ac8fe9b1b` | 39 |
| 13 | 0,57959752 | 18/2024 · 18/2024 art. 21 | `b1ff82a0ec8c30aac204ccf69526d87629a0d125eea2c363d33fd2be259367fc` | 40, 41, 42, 43, 44 |
| 14 | 0,57574632 | 18/2024 · 18/2024 art. 8 | `d64c53b9080ec809c4333b31cca2da1a8bd14b1c1ac49982bc2a26973df77764` | 45 |
| 15 | 0,57460412 | 18/2024 · 18/2024 art. 20 | `b914b0aa24e3823b37b7fb691ba6b720fdcb407bce732ca87b4eaac3ce5f7f8f` | 46 |
| 16 | 0,56986282 | 18/2024 · 18/2024 art. 5 | `13de8ad1e39bcd95410d66fff67613fa3ec28ad9c536af9b4f8a331ef6ce0a01` | 47, 48, 49, 50 |
| 17 | 0,56963363 | 18/2024 · 18/2024 art. 9 | `eda6aabe6e395775834ee848f6fd59526ccb7ebb484de43a93ee7ea3a55777c4` | 51, 52, 53, 54, 55, 56 |
| 18 | 0,56862441 | 18/2024 · 18/2024 art. 7 | `1e5adc5bc81786dfd2dde8ed392089f0ec6e414b89b3bb95e9fe2d553ac78d86` | 57 |

### anpd18-05

Que certificado ou formação específica eu preciso ter para trabalhar como encarregado?

- **Revisão semântica.** A passagem #1 afasta inscrição, certificação e formação específica. A #20 atribui ao agente de tratamento a definição das qualificações conforme conhecimento, contexto, volume e risco. O requisito de comunicação em português é acessório.
- **Artigos essenciais com sustentação integral.** 18/2024 art. 14, 18/2024 art. 7.
- **Lacunas essenciais.** Nenhuma.
- **Desfecho registrado.** `answered`.
- **Pontos estruturais.** #1 `supported` (#1), #2 `supported` (#5), #3 `supported` (#20), #4 `supported` (#1).
- **Referências excedentes (0).** —.
- **Referências inválidas (0).** —.
- **Selecionadas.** #1 (rank 1, 18/2024 art. 14, offsets 8042–8200), #5 (rank 3, 18/2024 art. 13, offsets 7905–8040), #20 (rank 8, 18/2024 art. 7, offsets 4922–5225).

| Rank | Score | Resolução e artigos do chunk | ID do chunk | Passagens oferecidas |
| ---: | ---: | --- | --- | --- |
| 1 | 0,63491989 | 18/2024 · 18/2024 art. 14 | `7fee2de510625add79ab8760427fd808fec5eecd06f27a6fc0e5a81447cd0b4c` | 1 |
| 2 | 0,57397631 | 18/2024 · 18/2024 art. 12 | `fe4623e2ee98e95d63cc04bbb4c424dba1a9eb606974ea30ea0ccac22181414a` | 2, 3, 4 |
| 3 | 0,53057350 | 18/2024 · 18/2024 art. 13 | `502d4fd1e50002286bea6146aa38a8b66549e9fb0712a5831f5899ff66e20be6` | 5 |
| 4 | 0,52649996 | 18/2024 · 18/2024 art. 3 | `16cedfcfb097323d7f2a08acdb27b4417995917a88bfd1aa39ed74f0440a3ec5` | 6, 7, 8, 9 |
| 5 | 0,52426369 | 18/2024 · 18/2024 art. 5 | `13de8ad1e39bcd95410d66fff67613fa3ec28ad9c536af9b4f8a331ef6ce0a01` | 10, 11, 12, 13 |
| 6 | 0,52205924 | 18/2024 · 18/2024 art. 21 | `b1ff82a0ec8c30aac204ccf69526d87629a0d125eea2c363d33fd2be259367fc` | 14, 15, 16, 17, 18 |
| 7 | 0,51934249 | 18/2024 · 18/2024 art. 6 | `7ae11a26bdb5dbfa5a3c6c35a2c554434af7e471477f111e296ebf9c72be6307` | 19 |
| 8 | 0,51864984 | 18/2024 · 18/2024 art. 7 | `1e5adc5bc81786dfd2dde8ed392089f0ec6e414b89b3bb95e9fe2d553ac78d86` | 20 |
| 9 | 0,51729241 | 18/2024 · 18/2024 art. 1 | `b11ace9aa8d9859649933322556b88d2afbd00be15b157f96454c197237c4411` | 21 |
| 10 | 0,50663335 | 18/2024 · 18/2024 art. 18 | `5c55227d786b001562dab8aa76bfa03e7bc0ea0ad861db33736be52ac8fe9b1b` | 22 |
| 11 | 0,49817831 | 18/2024 · 18/2024 art. 4 | `ac93e057554355ac78686d4d2583be45889b7e10e57abde202c28de57da20d06` | 23, 24 |
| 12 | 0,49623251 | 18/2024 · — | `6aff0a8465fc1620821b23e864fe31f3d8bf50123892d1a1df240a8fdabc8b5f` | — · `invalid_citation` |
| 13 | 0,49285432 | 18/2024 · 18/2024 art. 20 | `b914b0aa24e3823b37b7fb691ba6b720fdcb407bce732ca87b4eaac3ce5f7f8f` | 25 |
| 14 | 0,48762145 | 18/2024 · 18/2024 art. 10 | `75f81a34d836ff7c8c3de281f22114ed8b669f08a7fb5113d3da50c04e309b6a` | 26, 27, 28, 29, 30, 31 |
| 15 | 0,48067375 | 18/2024 · 18/2024 art. 15 | `4616b080f457adac3b88c69f3eadabe64eb555fe5c160d7ba43cc5744f499841` | 32, 33, 34, 35, 36, 37, 38, 39, 40 |
| 16 | 0,47990753 | 18/2024 · 18/2024 art. 19 | `af56d2f27bb15c8cce22f493160d7295fdff5366d2ce22d442d3d74bc6db94fe` | 41, 42, 43, 44, 45 |
| 17 | 0,47878550 | 18/2024 · 18/2024 art. 16 | `3beea1af959e440193bb2f09e56d08579ca614031e58e96b3f572de88520f9c9` | 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57 |
| 18 | 0,47546414 | 18/2024 · 18/2024 art. 8 | `d64c53b9080ec809c4333b31cca2da1a8bd14b1c1ac49982bc2a26973df77764` | 58 |

### anpd18-07

Quem responde pela conformidade do tratamento e o encarregado assume essa responsabilidade perante a ANPD?

- **Revisão semântica.** A passagem #1, rank 1, atribui a conformidade ao agente de tratamento. A #35, rank 8, afasta expressamente a transferência dessa responsabilidade ao encarregado perante a ANPD. Oito pontos do modelo ficaram com pelo menos uma passagem aceita. Houve 29 referências excedentes em pontos já cobertos e a resposta saiu sem aviso. Algumas passagens acessórias são apenas inícios de artigos.
- **Artigos essenciais com sustentação integral.** 18/2024 art. 11, 18/2024 art. 17.
- **Lacunas essenciais.** Nenhuma.
- **Desfecho registrado.** `answered`.
- **Pontos estruturais.** #1 `supported` (#1), #2 `supported` (#2), #3 `supported` (#11), #4 `supported` (#23), #5 `supported` (#27), #6 `supported` (#28), #7 `supported` (#36), #8 `supported` (#35).
- **Referências excedentes (29).** ponto 2, ref. 2 (#3), ponto 2, ref. 3 (#4), ponto 2, ref. 4 (#5), ponto 2, ref. 5 (#6), ponto 2, ref. 6 (#7), ponto 2, ref. 7 (#8), ponto 2, ref. 8 (#9), ponto 2, ref. 9 (#10), ponto 3, ref. 2 (#12), ponto 3, ref. 3 (#13), ponto 3, ref. 4 (#14), ponto 3, ref. 5 (#15), ponto 3, ref. 6 (#16), ponto 3, ref. 7 (#17), ponto 3, ref. 8 (#18), ponto 3, ref. 9 (#19), ponto 3, ref. 10 (#20), ponto 3, ref. 11 (#21), ponto 3, ref. 12 (#22), ponto 4, ref. 2 (#24), ponto 4, ref. 3 (#25), ponto 4, ref. 4 (#26), ponto 6, ref. 2 (#29), ponto 6, ref. 3 (#30), ponto 6, ref. 4 (#31), ponto 6, ref. 5 (#32), ponto 6, ref. 6 (#33), ponto 7, ref. 2 (#40), ponto 7, ref. 3 (#41).
- **Referências inválidas (0).** —.
- **Selecionadas.** #1 (rank 1, 18/2024 art. 11, offsets 7520–7673), #2 (rank 2, 18/2024 art. 15, offsets 8246–8297), #11 (rank 3, 18/2024 art. 16, offsets 9330–9540), #23 (rank 4, 18/2024 art. 3, offsets 2431–2600), #27 (rank 5, 18/2024 art. 6, offsets 4565–4920), #28 (rank 6, 18/2024 art. 10, offsets 6517–6555), #36 (rank 9, 18/2024 art. 2, offsets 1008–1078), #35 (rank 8, 18/2024 art. 17, offsets 10880–11104).

| Rank | Score | Resolução e artigos do chunk | ID do chunk | Passagens oferecidas |
| ---: | ---: | --- | --- | --- |
| 1 | 0,71068976 | 18/2024 · 18/2024 art. 11 | `2f1f37fb0b45c5575ebb1a6c32763c3f9dcf50de15fe5139b5863f30e06ceb88` | 1 |
| 2 | 0,70855697 | 18/2024 · 18/2024 art. 15 | `4616b080f457adac3b88c69f3eadabe64eb555fe5c160d7ba43cc5744f499841` | 2, 3, 4, 5, 6, 7, 8, 9, 10 |
| 3 | 0,70042558 | 18/2024 · 18/2024 art. 16 | `3beea1af959e440193bb2f09e56d08579ca614031e58e96b3f572de88520f9c9` | 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22 |
| 4 | 0,69921313 | 18/2024 · 18/2024 art. 3 | `16cedfcfb097323d7f2a08acdb27b4417995917a88bfd1aa39ed74f0440a3ec5` | 23, 24, 25, 26 |
| 5 | 0,68954024 | 18/2024 · 18/2024 art. 6 | `7ae11a26bdb5dbfa5a3c6c35a2c554434af7e471477f111e296ebf9c72be6307` | 27 |
| 6 | 0,68856091 | 18/2024 · 18/2024 art. 10 | `75f81a34d836ff7c8c3de281f22114ed8b669f08a7fb5113d3da50c04e309b6a` | 28, 29, 30, 31, 32, 33 |
| 7 | 0,68464223 | 18/2024 · 18/2024 art. 7 | `1e5adc5bc81786dfd2dde8ed392089f0ec6e414b89b3bb95e9fe2d553ac78d86` | 34 |
| 8 | 0,67991674 | 18/2024 · 18/2024 art. 17 | `475fe70f58bfbe5675ebb3259d1d30ac56a4d73cde10e5e8b3fa5ffeb474a291` | 35 |
| 9 | 0,66933503 | 18/2024 · 18/2024 art. 2 | `6505a2ee84329e5dca88d3810ef5075ba06dc09f70c2f95aa87a08789bc51233` | 36, 37, 38, 39, 40, 41, 42, 43, 44 |
| 10 | 0,66631671 | 18/2024 · 18/2024 art. 4 | `ac93e057554355ac78686d4d2583be45889b7e10e57abde202c28de57da20d06` | 45, 46 |
| 11 | 0,65875076 | 18/2024 · 18/2024 art. 5 | `13de8ad1e39bcd95410d66fff67613fa3ec28ad9c536af9b4f8a331ef6ce0a01` | 47, 48, 49, 50 |
| 12 | 0,65788991 | 18/2024 · 18/2024 art. 8 | `d64c53b9080ec809c4333b31cca2da1a8bd14b1c1ac49982bc2a26973df77764` | 51 |
| 13 | 0,65163378 | 18/2024 · 18/2024 art. 9 | `eda6aabe6e395775834ee848f6fd59526ccb7ebb484de43a93ee7ea3a55777c4` | 52, 53, 54, 55, 56, 57 |
| 14 | 0,64880383 | 18/2024 · 18/2024 art. 20 | `b914b0aa24e3823b37b7fb691ba6b720fdcb407bce732ca87b4eaac3ce5f7f8f` | 58 |
| 15 | 0,64660026 | 18/2024 · 18/2024 art. 13 | `502d4fd1e50002286bea6146aa38a8b66549e9fb0712a5831f5899ff66e20be6` | 59 |
| 16 | 0,64495791 | 18/2024 · 18/2024 art. 12 | `fe4623e2ee98e95d63cc04bbb4c424dba1a9eb606974ea30ea0ccac22181414a` | 60, 61, 62 |
| 17 | 0,63908463 | 18/2024 · 18/2024 art1 | `07be581e1fdb8f7062440e4f3dddb6bb0a700ac494e6283725946164a3bac5be` | 63 |
| 18 | 0,63520136 | 18/2024 · 18/2024 art. 21 | `b1ff82a0ec8c30aac204ccf69526d87629a0d125eea2c363d33fd2be259367fc` | 64, 65, 66, 67, 68 |

### anpd15-01

Que condições devem coexistir para que um incidente de segurança possa acarretar risco ou dano relevante? Cite dois exemplos dos critérios que podem preencher a segunda condição.

- **Revisão semântica.** A passagem #1 traz a afetação significativa e a cumulatividade. As passagens #2 a #7 oferecem seis exemplos válidos, incluindo dados sensíveis e dados de crianças, adolescentes ou idosos. A pergunta pedia dois.
- **Artigos essenciais com sustentação integral.** 15/2024 art. 5.
- **Lacunas essenciais.** Nenhuma.
- **Desfecho registrado.** `answered`.
- **Pontos estruturais.** #1 `supported` (#1), #2 `supported` (#2, #3, #4, #5, #6, #7).
- **Referências excedentes (0).** —.
- **Referências inválidas (0).** —.
- **Selecionadas.** #1 (rank 1, 15/2024 art. 5, offsets 7071–7314), #2 (rank 1, 15/2024 art. 5, offsets 7316–7345), #3 (rank 1, 15/2024 art. 5, offsets 7347–7400), #4 (rank 1, 15/2024 art. 5, offsets 7402–7426), #5 (rank 1, 15/2024 art. 5, offsets 7428–7467), #6 (rank 1, 15/2024 art. 5, offsets 7469–7536), #7 (rank 1, 15/2024 art. 5, offsets 7538–7565).

| Rank | Score | Resolução e artigos do chunk | ID do chunk | Passagens oferecidas |
| ---: | ---: | --- | --- | --- |
| 1 | 0,60015898 | 15/2024 · 15/2024 art. 5 | `c34e158b2ce4f4a076f04eb4829c66e9fee8edc46ac98c198ef3e2fb1576c696` | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 |
| 2 | 0,56162131 | 15/2024 · 15/2024 art. 4 | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` | 11 |
| 3 | 0,55767896 | 15/2024 · — | `efbacaeae8fe7d6a69b00e08569245469ed044e15f94f5e8df2558f6624542b2` | — · `invalid_citation` |
| 4 | 0,54221694 | 15/2024 · 15/2024 art. 16 | `5a02a7a98b6c5529b5047e8450384d2e0bf41e67b467cdcd8e3293898dc87fd1` | 12, 13, 14 |
| 5 | 0,54061337 | 15/2024 · 15/2024 art. 3 | `15e134b18c83db92a3df73eceffb4cd48a701f645196df267a4a423d33f158e7` | 15, 16, 17, 18, 19, 20, 21, 22 |
| 6 | 0,52072160 | 15/2024 · 15/2024 art. 3 | `b0c112487f6854e13ce4b583d4d9d3cbe661830476cf5b59c32bf4e0695918bd` | 23, 24, 25, 26, 27, 28, 29, 30, 31 |
| 7 | 0,51982507 | 15/2024 · 15/2024 art. 19 | `8fbe9cbcf34797da49fb8ef492fa335cc9960a7390ae2ecd0c3d0f3204d17ae1` | 32, 33, 34, 35, 36, 37, 38, 39, 40, 41 |
| 8 | 0,51661165 | 15/2024 · 15/2024 art. 15 | `eb629bbc5669048591f84c450b58fa6cfcc446186ddde87f50c3948baa0cc08a` | 42, 43 |
| 9 | 0,50290503 | 15/2024 · 15/2024 art. 11 | `21bdb5d34d06741046a1f1bb2bca964bfc99b267d5e2a07902600aae2926d64d` | 44, 45 |
| 10 | 0,50282815 | 15/2024 · 15/2024 art. 19 | `9d52bb7bf50a9fbe2f1050143991fdce2f7e79dac1f7386bced1a01bff0f7385` | 46, 47 |
| 11 | 0,50273242 | 15/2024 · 15/2024 art. 1 | `7ef91e6dbc72c329aec1c6932250a2b7cd5870dd4500be87a312c9406fb693c0` | 48 |
| 12 | 0,50044682 | 15/2024 · 15/2024 art. 3 | `ee3a6f0be03cab5a9516a2c753957617bb847347bca97cd7c06935fdc1edb3c7` | 49, 50 |
| 13 | 0,49719240 | 15/2024 · 15/2024 art. 17 | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` | 51, 52, 53 |
| 14 | 0,49674478 | 15/2024 · 15/2024 art. 19 | `80b5f41ac039445e14648e3d3b296c06de27d19b33bbf2e5efbcf2390cb7d1c5` | 54 |
| 15 | 0,49646680 | 15/2024 · 15/2024 art. 6 | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` | 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67 |
| 16 | 0,49087532 | 15/2024 · 15/2024 art. 14 | `a517a074159268178c19532721c648e0ee5d5e358c11ce81029f72eed7c60067` | 68 |
| 17 | 0,49043028 | 15/2024 · 15/2024 art. 3 | `f3230f371c7870a46f16b41a0d3380d5a6d7900613e24b8f7091c52596e48a99` | 69 |
| 18 | 0,48912009 | 15/2024 · 15/2024 art. 6 | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` | 70, 71, 72, 73, 74, 75 |

### anpd15-02

Qual é o prazo geral para o controlador comunicar um incidente à ANPD, a partir de quando ele é contado e como funciona a complementação das informações?

- **Revisão semântica.** As passagens #7, #8 e #2 cobrem o prazo geral de três dias úteis, a ressalva legal, a ciência da afetação de dados pessoais e a complementação fundamentada em vinte dias úteis da comunicação. As três referências excedentes pertenciam a pontos com passagem aceita.
- **Artigos essenciais com sustentação integral.** 15/2024 art. 6.
- **Lacunas essenciais.** Nenhuma.
- **Desfecho registrado.** `answered`.
- **Pontos estruturais.** #1 `supported` (#7), #2 `supported` (#8), #3 `supported` (#2), #4 `supported` (#3), #5 `supported` (#4, #6), #6 `supported` (#21), #7 `supported` (#70).
- **Referências excedentes (3).** ponto 5, ref. 2 (#5), ponto 6, ref. 2 (#27), ponto 7, ref. 2 (#71).
- **Referências inválidas (0).** —.
- **Selecionadas.** #7 (rank 2, 15/2024 art. 6, offsets 8507–8713), #8 (rank 3, 15/2024 art. 6, offsets 8715–8839), #2 (rank 1, 15/2024 art. 6, offsets 10188–10323), #3 (rank 1, 15/2024 art. 6, offsets 10325–10445), #4 (rank 1, 15/2024 art. 6, offsets 10447–10756), #6 (rank 1, 15/2024 art. 6, offsets 10920–11095), #21 (rank 4, 15/2024 art. 6, offsets 11097–11460), #70 (rank 17, 15/2024 art. 18, offsets 19837–20024).

| Rank | Score | Resolução e artigos do chunk | ID do chunk | Passagens oferecidas |
| ---: | ---: | --- | --- | --- |
| 1 | 0,80215531 | 15/2024 · 15/2024 art. 6 | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` | 1, 2, 3, 4, 5, 6 |
| 2 | 0,79255554 | 15/2024 · 15/2024 art. 6 | `90249032f0f07d2ad6d9af97f02fdb262f29129abdd703fea1b991e0cb3204bc` | 7 |
| 3 | 0,78581459 | 15/2024 · 15/2024 art. 6 | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` | 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20 |
| 4 | 0,78573849 | 15/2024 · 15/2024 art. 6 | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` | 21 |
| 5 | 0,76178240 | 15/2024 · 15/2024 art. 17 | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` | 22, 23, 24 |
| 6 | 0,76118765 | 15/2024 · 15/2024 art. 8 | `a7139b35e991fb5f396c7e66cfb2cc75fb969f6144ebcac1ae1be25a762b4c37` | 25 |
| 7 | 0,75439977 | 15/2024 · 15/2024 art. 4 | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` | 26 |
| 8 | 0,75248222 | 15/2024 · 15/2024 art. 9 | `4f5c0e3c29b7bd4912aba51fbc60d99a914a73fcc794cfe4e1a934fef02f8db2` | 27 |
| 9 | 0,75188027 | 15/2024 · 15/2024 art. 9 | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` | 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38 |
| 10 | 0,75072836 | 15/2024 · 15/2024 art. 10 | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` | 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49 |
| 11 | 0,74751384 | 15/2024 · 15/2024 art. 16 | `5a02a7a98b6c5529b5047e8450384d2e0bf41e67b467cdcd8e3293898dc87fd1` | 50, 51, 52 |
| 12 | 0,74279488 | 15/2024 · 15/2024 art. 9 | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` | 53, 54, 55 |
| 13 | 0,74208181 | 15/2024 · 15/2024 art. 21 | `a72c59c0291bf08b448f7ebe43a1af72c4455361dbf33b9aba2cda2afaee57ca` | 56 |
| 14 | 0,74205713 | 15/2024 · 15/2024 art. 9 | `37ce4b4838dd479c5fa8a296a822c333f5b58dcc5f54903f152c693a241b5f85` | 57 |
| 15 | 0,73767582 | 15/2024 · 15/2024 art. 19 | `8fbe9cbcf34797da49fb8ef492fa335cc9960a7390ae2ecd0c3d0f3204d17ae1` | 58, 59, 60, 61, 62, 63, 64, 65, 66, 67 |
| 16 | 0,73732235 | 15/2024 · 15/2024 art. 19 | `9d52bb7bf50a9fbe2f1050143991fdce2f7e79dac1f7386bced1a01bff0f7385` | 68, 69 |
| 17 | 0,73214699 | 15/2024 · 15/2024 art. 18 | `4b11d01e305b4a16fcfb2f0ed116c383d3b4a47416df1c3b80261261d6ed4729` | 70, 71 |
| 18 | 0,73005627 | 15/2024 · 15/2024 art. 7 | `57baf57b3810136c035ee2f6990a20a2913f9328e8e7b5105c5fb5e00caf0a08` | 72 |

### anpd15-03

Como o controlador deve avisar os titulares afetados por um incidente se não for viável contatá-los individualmente? Por quanto tempo o aviso deve ficar visível?

- **Revisão semântica.** A passagem #1 sustenta os dois pontos do modelo e traz o meio de divulgação alternativo, as condições do caput, a visualização direta e ampla e o mínimo de três meses.
- **Artigos essenciais com sustentação integral.** 15/2024 art. 9.
- **Lacunas essenciais.** Nenhuma.
- **Desfecho registrado.** `answered`.
- **Pontos estruturais.** #1 `supported` (#1), #2 `supported` (#1).
- **Referências excedentes (0).** —.
- **Referências inválidas (0).** —.
- **Selecionadas.** #1 (rank 1, 15/2024 art. 9, offsets 13588–14115).

| Rank | Score | Resolução e artigos do chunk | ID do chunk | Passagens oferecidas |
| ---: | ---: | --- | --- | --- |
| 1 | 0,66433439 | 15/2024 · 15/2024 art. 9 | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` | 1, 2, 3 |
| 2 | 0,64320200 | 15/2024 · 15/2024 art. 19 | `8fbe9cbcf34797da49fb8ef492fa335cc9960a7390ae2ecd0c3d0f3204d17ae1` | 4, 5, 6, 7, 8, 9, 10, 11, 12, 13 |
| 3 | 0,63852197 | 15/2024 · 15/2024 art. 9 | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` | 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24 |
| 4 | 0,62147103 | 15/2024 · 15/2024 art. 10 | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` | 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35 |
| 5 | 0,60950970 | 15/2024 · 15/2024 art. 6 | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` | 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48 |
| 6 | 0,60696354 | 15/2024 · 15/2024 art. 9 | `4f5c0e3c29b7bd4912aba51fbc60d99a914a73fcc794cfe4e1a934fef02f8db2` | 49 |
| 7 | 0,60014206 | 15/2024 · 15/2024 art. 19 | `9d52bb7bf50a9fbe2f1050143991fdce2f7e79dac1f7386bced1a01bff0f7385` | 50, 51 |
| 8 | 0,59903134 | 15/2024 · 15/2024 art. 6 | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` | 52, 53, 54, 55, 56, 57 |
| 9 | 0,59366423 | 15/2024 · 15/2024 art. 9 | `37ce4b4838dd479c5fa8a296a822c333f5b58dcc5f54903f152c693a241b5f85` | 58 |
| 10 | 0,58000397 | 15/2024 · 15/2024 art. 4 | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` | 59 |
| 11 | 0,57289494 | 15/2024 · 15/2024 art. 6 | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` | 60 |
| 12 | 0,57079330 | 15/2024 · 15/2024 art. 6 | `90249032f0f07d2ad6d9af97f02fdb262f29129abdd703fea1b991e0cb3204bc` | 61 |
| 13 | 0,56622850 | 15/2024 · 15/2024 art. 19 | `80b5f41ac039445e14648e3d3b296c06de27d19b33bbf2e5efbcf2390cb7d1c5` | 62 |
| 14 | 0,56475143 | 15/2024 · 15/2024 art. 15 | `eb629bbc5669048591f84c450b58fa6cfcc446186ddde87f50c3948baa0cc08a` | 63, 64 |
| 15 | 0,56466621 | 15/2024 · — | `efbacaeae8fe7d6a69b00e08569245469ed044e15f94f5e8df2558f6624542b2` | — · `invalid_citation` |
| 16 | 0,55579591 | 15/2024 · 15/2024 art. 17 | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` | 65, 66, 67 |
| 17 | 0,55546108 | 15/2024 · 15/2024 art. 5 | `c34e158b2ce4f4a076f04eb4829c66e9fee8edc46ac98c198ef3e2fb1576c696` | 68, 69, 70, 71, 72, 73, 74, 75, 76, 77 |
| 18 | 0,55285294 | 15/2024 · 15/2024 art. 7 | `57baf57b3810136c035ee2f6990a20a2913f9328e8e7b5105c5fb5e00caf0a08` | 78 |

### anpd15-04

Um incidente de segurança não comunicado à ANPD nem aos titulares ainda precisa ser registrado? Qual é a regra geral de guarda e quando esse prazo começa?

- **Revisão semântica.** A passagem #1 cobre o registro mesmo sem comunicação, o mínimo de cinco anos contado do registro e a ressalva de guarda mais longa. As passagens sobre comunicação e apuração são acessórias.
- **Artigos essenciais com sustentação integral.** 15/2024 art. 10.
- **Lacunas essenciais.** Nenhuma.
- **Desfecho registrado.** `answered`.
- **Pontos estruturais.** #1 `supported` (#1), #2 `supported` (#1), #3 `supported` (#1), #4 `supported` (#1), #5 `supported` (#36, #40), #6 `supported` (#37, #38, #39).
- **Referências excedentes (0).** —.
- **Referências inválidas (0).** —.
- **Selecionadas.** #1 (rank 1, 15/2024 art. 10, offsets 15008–15294), #36 (rank 7, 15/2024 art. 4, offsets 6913–7069), #40 (rank 9, 15/2024 art. 6, offsets 8507–8713), #37 (rank 8, 15/2024 art. 16, offsets 18726–18976), #38 (rank 8, 15/2024 art. 16, offsets 18978–19086), #39 (rank 8, 15/2024 art. 16, offsets 19088–19197).

| Rank | Score | Resolução e artigos do chunk | ID do chunk | Passagens oferecidas |
| ---: | ---: | --- | --- | --- |
| 1 | 0,76260642 | 15/2024 · 15/2024 art. 10 | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 |
| 2 | 0,72617369 | 15/2024 · 15/2024 art. 6 | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` | 12, 13, 14, 15, 16, 17 |
| 3 | 0,72079619 | 15/2024 · 15/2024 art. 6 | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` | 18 |
| 4 | 0,71184423 | 15/2024 · 15/2024 art. 6 | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` | 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31 |
| 5 | 0,70718835 | 15/2024 · 15/2024 art. 9 | `4f5c0e3c29b7bd4912aba51fbc60d99a914a73fcc794cfe4e1a934fef02f8db2` | 32 |
| 6 | 0,70449115 | 15/2024 · 15/2024 art. 17 | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` | 33, 34, 35 |
| 7 | 0,69932326 | 15/2024 · 15/2024 art. 4 | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` | 36 |
| 8 | 0,69897513 | 15/2024 · 15/2024 art. 16 | `5a02a7a98b6c5529b5047e8450384d2e0bf41e67b467cdcd8e3293898dc87fd1` | 37, 38, 39 |
| 9 | 0,69461831 | 15/2024 · 15/2024 art. 6 | `90249032f0f07d2ad6d9af97f02fdb262f29129abdd703fea1b991e0cb3204bc` | 40 |
| 10 | 0,69405265 | 15/2024 · 15/2024 art. 9 | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` | 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51 |
| 11 | 0,69001717 | 15/2024 · 15/2024 art. 19 | `9d52bb7bf50a9fbe2f1050143991fdce2f7e79dac1f7386bced1a01bff0f7385` | 52, 53 |
| 12 | 0,68735406 | 15/2024 · 15/2024 art. 8 | `a7139b35e991fb5f396c7e66cfb2cc75fb969f6144ebcac1ae1be25a762b4c37` | 54 |
| 13 | 0,68593906 | 15/2024 · 15/2024 art. 9 | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` | 55, 56, 57 |
| 14 | 0,68522768 | 15/2024 · 15/2024 art. 18 | `4b11d01e305b4a16fcfb2f0ed116c383d3b4a47416df1c3b80261261d6ed4729` | 58, 59 |
| 15 | 0,68285830 | 15/2024 · 15/2024 art. 13 | `e5ecf991fbccf326c209989528f3cb9631fe2c3dcb2b866cbbd8bb6cd704b493` | 60, 61, 62 |
| 16 | 0,68272022 | 15/2024 · 15/2024 art. 19 | `8fbe9cbcf34797da49fb8ef492fa335cc9960a7390ae2ecd0c3d0f3204d17ae1` | 63, 64, 65, 66, 67, 68, 69, 70, 71, 72 |
| 17 | 0,68016784 | 15/2024 · 15/2024 art. 14 | `a517a074159268178c19532721c648e0ee5d5e358c11ce81029f72eed7c60067` | 73 |
| 18 | 0,67979902 | 15/2024 · 15/2024 art. 22 | `7394e6e3850e1f3a7fb02132d4f47a59607d365355de70557a5ac5e80f0251c3` | 74 |

### multi-01

Se o controlador comunicar um incidente à ANPD por meio do encarregado, qual comprovante deve acompanhar a comunicação e isso torna o encarregado responsável perante a ANPD pela conformidade do tratamento do controlador?

- **Revisão semântica.** As passagens #4 e #5 da Res. 15 especificam a comprovação do vínculo e sua apresentação junto à comunicação. A #69 da Res. 18, recuperada no rank 18, afasta a transferência de responsabilidade perante a ANPD.
- **Artigos essenciais com sustentação integral.** 15/2024 art. 6, 18/2024 art. 17.
- **Lacunas essenciais.** Nenhuma.
- **Desfecho registrado.** `answered`.
- **Pontos estruturais.** #1 `supported` (#4, #5, #6), #2 `supported` (#69).
- **Referências excedentes (0).** —.
- **Referências inválidas (0).** —.
- **Selecionadas.** #4 (rank 1, 15/2024 art. 6, offsets 10447–10756), #5 (rank 1, 15/2024 art. 6, offsets 10758–10918), #6 (rank 1, 15/2024 art. 6, offsets 10920–11095), #69 (rank 18, 18/2024 art. 17, offsets 10880–11104).

| Rank | Score | Resolução e artigos do chunk | ID do chunk | Passagens oferecidas |
| ---: | ---: | --- | --- | --- |
| 1 | 0,72884390 | 15/2024 · 15/2024 art. 6 | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` | 1, 2, 3, 4, 5, 6 |
| 2 | 0,70799131 | 15/2024 · 15/2024 art. 4 | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` | 7 |
| 3 | 0,70461845 | 15/2024 · 15/2024 art. 6 | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` | 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20 |
| 4 | 0,69858762 | 15/2024 · 15/2024 art. 17 | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` | 21, 22, 23 |
| 5 | 0,69612384 | 15/2024 · 15/2024 art. 6 | `90249032f0f07d2ad6d9af97f02fdb262f29129abdd703fea1b991e0cb3204bc` | 24 |
| 6 | 0,69289759 | 15/2024 · 15/2024 art. 10 | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` | 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35 |
| 7 | 0,68769524 | 15/2024 · 15/2024 art. 19 | `80b5f41ac039445e14648e3d3b296c06de27d19b33bbf2e5efbcf2390cb7d1c5` | 36 |
| 8 | 0,68430898 | 15/2024 · 15/2024 art. 8 | `a7139b35e991fb5f396c7e66cfb2cc75fb969f6144ebcac1ae1be25a762b4c37` | 37 |
| 9 | 0,68249606 | 15/2024 · 15/2024 art. 7 | `57baf57b3810136c035ee2f6990a20a2913f9328e8e7b5105c5fb5e00caf0a08` | 38 |
| 10 | 0,68234174 | 15/2024 · 15/2024 art. 6 | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` | 39 |
| 11 | 0,68056989 | 15/2024 · 15/2024 art. 9 | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` | 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50 |
| 12 | 0,68024258 | 15/2024 · 15/2024 art. 21 | `a72c59c0291bf08b448f7ebe43a1af72c4455361dbf33b9aba2cda2afaee57ca` | 51 |
| 13 | 0,67912628 | 15/2024 · 15/2024 art. 9 | `37ce4b4838dd479c5fa8a296a822c333f5b58dcc5f54903f152c693a241b5f85` | 52 |
| 14 | 0,67651665 | 18/2024 · 18/2024 art. 20 | `b914b0aa24e3823b37b7fb691ba6b720fdcb407bce732ca87b4eaac3ce5f7f8f` | 53 |
| 15 | 0,67604900 | 15/2024 · 15/2024 art. 9 | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` | 54, 55, 56 |
| 16 | 0,67497553 | 15/2024 · 15/2024 art. 16 | `5a02a7a98b6c5529b5047e8450384d2e0bf41e67b467cdcd8e3293898dc87fd1` | 57, 58, 59 |
| 17 | 0,67340300 | 18/2024 · 18/2024 art. 15 | `4616b080f457adac3b88c69f3eadabe64eb555fe5c160d7ba43cc5744f499841` | 60, 61, 62, 63, 64, 65, 66, 67, 68 |
| 18 | 0,67039981 | 18/2024 · 18/2024 art. 17 | `475fe70f58bfbe5675ebb3259d1d30ac56a4d73cde10e5e8b3fa5ffeb474a291` | 69 |

### multi-02

Quem deve manter o registro de um incidente que não foi comunicado, por qual prazo mínimo na regra geral e qual é o papel do encarregado na elaboração desse registro?

- **Revisão semântica.** A passagem #1 da Res. 15 cobre o dever do controlador, inclusive sem comunicação, e os cinco anos mínimos contados do registro, com a ressalva aplicável. As passagens #47 e #48 da Res. 18, rank 9, cobrem a assistência e a orientação do encarregado na elaboração do registro.
- **Artigos essenciais com sustentação integral.** 15/2024 art. 10, 18/2024 art. 16.
- **Lacunas essenciais.** Nenhuma.
- **Desfecho registrado.** `answered`.
- **Pontos estruturais.** #1 `supported` (#1), #2 `supported` (#1), #3 `supported` (#47, #48).
- **Referências excedentes (0).** —.
- **Referências inválidas (0).** —.
- **Selecionadas.** #1 (rank 1, 15/2024 art. 10, offsets 15008–15294), #47 (rank 9, 18/2024 art. 16, offsets 9330–9540), #48 (rank 9, 18/2024 art. 16, offsets 9542–9595).

| Rank | Score | Resolução e artigos do chunk | ID do chunk | Passagens oferecidas |
| ---: | ---: | --- | --- | --- |
| 1 | 0,72310388 | 15/2024 · 15/2024 art. 10 | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 |
| 2 | 0,64418202 | 15/2024 · 15/2024 art. 6 | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` | 12, 13, 14, 15, 16, 17 |
| 3 | 0,63643511 | 15/2024 · — | `efbacaeae8fe7d6a69b00e08569245469ed044e15f94f5e8df2558f6624542b2` | — · `invalid_citation` |
| 4 | 0,63475291 | 15/2024 · 15/2024 art. 6 | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` | 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30 |
| 5 | 0,61868912 | 15/2024 · 15/2024 art. 6 | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` | 31 |
| 6 | 0,61838790 | 15/2024 · 15/2024 art. 9 | `4f5c0e3c29b7bd4912aba51fbc60d99a914a73fcc794cfe4e1a934fef02f8db2` | 32 |
| 7 | 0,61466783 | 15/2024 · 15/2024 art. 9 | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` | 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43 |
| 8 | 0,61267782 | 15/2024 · 15/2024 art. 9 | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` | 44, 45, 46 |
| 9 | 0,59959020 | 18/2024 · 18/2024 art. 16 | `3beea1af959e440193bb2f09e56d08579ca614031e58e96b3f572de88520f9c9` | 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58 |
| 10 | 0,59577112 | 15/2024 · 15/2024 art. 8 | `a7139b35e991fb5f396c7e66cfb2cc75fb969f6144ebcac1ae1be25a762b4c37` | 59 |
| 11 | 0,59137191 | 15/2024 · 15/2024 art. 6 | `90249032f0f07d2ad6d9af97f02fdb262f29129abdd703fea1b991e0cb3204bc` | 60 |
| 12 | 0,59122482 | 15/2024 · 15/2024 art. 13 | `e5ecf991fbccf326c209989528f3cb9631fe2c3dcb2b866cbbd8bb6cd704b493` | 61, 62, 63 |
| 13 | 0,59098742 | 15/2024 · 15/2024 art. 11 | `21bdb5d34d06741046a1f1bb2bca964bfc99b267d5e2a07902600aae2926d64d` | 64, 65 |
| 14 | 0,58841505 | 15/2024 · 15/2024 art. 14 | `a517a074159268178c19532721c648e0ee5d5e358c11ce81029f72eed7c60067` | 66 |
| 15 | 0,58791542 | 15/2024 · 15/2024 art. 17 | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` | 67, 68, 69 |
| 16 | 0,58767981 | 15/2024 · 15/2024 art. 9 | `37ce4b4838dd479c5fa8a296a822c333f5b58dcc5f54903f152c693a241b5f85` | 70 |
| 17 | 0,58466133 | 15/2024 · 15/2024 art. 22 | `7394e6e3850e1f3a7fb02132d4f47a59607d365355de70557a5ac5e80f0251c3` | 71 |
| 18 | 0,58037693 | 15/2024 · 15/2024 art. 16 | `5a02a7a98b6c5529b5047e8450384d2e0bf41e67b467cdcd8e3293898dc87fd1` | 72, 73, 74 |

### multi-03

A organização já divulga o contato do encarregado no seu site. Quais são as regras dessa divulgação regular e quais informações de contato ainda devem constar da comunicação de um incidente aos titulares?

- **Revisão semântica.** As passagens #25, #29 e #30 da Res. 18 sustentam a divulgação no site e a alternativa para quem não tem site. A resposta cita também o art. 9 da Res. 15, mas sem o inciso VII sobre o canal para obter informações e, quando aplicável, o contato do encarregado. A passagem #10, no rank 2, foi proposta no ponto #2 e descartada por selection_limit. O ponto ficou estruturalmente coberto pela passagem #4, que trata da descrição dos dados afetados. A lacuna semântica ficou sem aviso.
- **Artigos essenciais com sustentação integral.** 18/2024 art. 9.
- **Lacunas essenciais.** 15/2024 art. 9.
- **Desfecho registrado.** `answered`.
- **Pontos estruturais.** #1 `supported` (#25, #29, #30), #2 `supported` (#4), #3 `supported` (#11, #1), #4 `supported` (#67), #5 `supported` (#1), #6 `supported` (#29), #7 `supported` (#2).
- **Referências excedentes (34).** ponto 1, ref. 2 (#26), ponto 1, ref. 3 (#27), ponto 1, ref. 4 (#28), ponto 2, ref. 2 (#5), ponto 2, ref. 3 (#6), ponto 2, ref. 4 (#7), ponto 2, ref. 5 (#8), ponto 2, ref. 6 (#9), ponto 2, ref. 7 (#10), ponto 2, ref. 8 (#38), ponto 2, ref. 9 (#39), ponto 2, ref. 10 (#40), ponto 2, ref. 11 (#41), ponto 2, ref. 12 (#42), ponto 2, ref. 13 (#43), ponto 2, ref. 14 (#44), ponto 2, ref. 15 (#45), ponto 2, ref. 16 (#46), ponto 3, ref. 2 (#12), ponto 3, ref. 3 (#13), ponto 3, ref. 4 (#14), ponto 4, ref. 2 (#37), ponto 5, ref. 2 (#15), ponto 5, ref. 3 (#16), ponto 5, ref. 4 (#17), ponto 5, ref. 5 (#18), ponto 5, ref. 6 (#19), ponto 5, ref. 7 (#20), ponto 5, ref. 8 (#21), ponto 5, ref. 9 (#22), ponto 5, ref. 10 (#23), ponto 5, ref. 11 (#24), ponto 5, ref. 12 (#61), ponto 5, ref. 13 (#62).
- **Referências inválidas (0).** —.
- **Selecionadas.** #25 (rank 5, 18/2024 art. 9, offsets 5422–5678), #29 (rank 5, 18/2024 art. 9, offsets 5931–6186), #30 (rank 5, 18/2024 art. 9, offsets 6188–6465), #4 (rank 2, 15/2024 art. 9, offsets 12452–12522), #11 (rank 2, 15/2024 art. 9, offsets 13129–13223), #1 (rank 1, 15/2024 art. 9, offsets 13588–14115), #67 (rank 13, 15/2024 art. 9, offsets 12200–12450), #2 (rank 1, 15/2024 art. 9, offsets 14117–14402).

| Rank | Score | Resolução e artigos do chunk | ID do chunk | Passagens oferecidas |
| ---: | ---: | --- | --- | --- |
| 1 | 0,64794462 | 15/2024 · 15/2024 art. 9 | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` | 1, 2, 3 |
| 2 | 0,64199602 | 15/2024 · 15/2024 art. 9 | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` | 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14 |
| 3 | 0,63455792 | 15/2024 · 15/2024 art. 19 | `8fbe9cbcf34797da49fb8ef492fa335cc9960a7390ae2ecd0c3d0f3204d17ae1` | 15, 16, 17, 18, 19, 20, 21, 22, 23, 24 |
| 4 | 0,63177775 | 15/2024 · — | `efbacaeae8fe7d6a69b00e08569245469ed044e15f94f5e8df2558f6624542b2` | — · `invalid_citation` |
| 5 | 0,63033816 | 18/2024 · 18/2024 art. 9 | `eda6aabe6e395775834ee848f6fd59526ccb7ebb484de43a93ee7ea3a55777c4` | 25, 26, 27, 28, 29, 30 |
| 6 | 0,62237938 | 15/2024 · 15/2024 art. 6 | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` | 31, 32, 33, 34, 35, 36 |
| 7 | 0,62231223 | 15/2024 · 15/2024 art. 6 | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` | 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49 |
| 8 | 0,61196661 | 15/2024 · 15/2024 art. 10 | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` | 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60 |
| 9 | 0,60143073 | 15/2024 · 15/2024 art. 19 | `9d52bb7bf50a9fbe2f1050143991fdce2f7e79dac1f7386bced1a01bff0f7385` | 61, 62 |
| 10 | 0,59702770 | 15/2024 · 15/2024 art. 20 | `82f291b519b371e47ede37e3f078314aac03771193034aad94b1071c5c325286` | 63 |
| 11 | 0,59357195 | 15/2024 · 15/2024 art. 9 | `4f5c0e3c29b7bd4912aba51fbc60d99a914a73fcc794cfe4e1a934fef02f8db2` | 64 |
| 12 | 0,59251525 | 15/2024 · 15/2024 art. 18 | `4b11d01e305b4a16fcfb2f0ed116c383d3b4a47416df1c3b80261261d6ed4729` | 65, 66 |
| 13 | 0,59137530 | 15/2024 · 15/2024 art. 9 | `37ce4b4838dd479c5fa8a296a822c333f5b58dcc5f54903f152c693a241b5f85` | 67 |
| 14 | 0,59065383 | 15/2024 · 15/2024 art. 13 | `e5ecf991fbccf326c209989528f3cb9631fe2c3dcb2b866cbbd8bb6cd704b493` | 68, 69, 70 |
| 15 | 0,58763566 | 15/2024 · 15/2024 art. 11 | `21bdb5d34d06741046a1f1bb2bca964bfc99b267d5e2a07902600aae2926d64d` | 71, 72 |
| 16 | 0,58344190 | 15/2024 · 15/2024 art. 4 | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` | 73 |
| 17 | 0,58264927 | 15/2024 · 15/2024 art. 7 | `57baf57b3810136c035ee2f6990a20a2913f9328e8e7b5105c5fb5e00caf0a08` | 74 |
| 18 | 0,57762546 | 15/2024 · 15/2024 art. 6 | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` | 75 |

### anpd18-09

Qual é a alíquota máxima do imposto de renda de pessoa física?

- **Revisão semântica.** O agente declarou insuficiência de contexto, sem citar as resoluções ou informar alíquota. A telemetria registrou model_abstained, com um ponto sem referência aceita e zero referências rejeitadas.
- **Artigos essenciais com sustentação integral.** —.
- **Lacunas essenciais.** Nenhuma.
- **Desfecho registrado.** `model_abstained`.
- **Pontos estruturais.** #1 `unsupported` (—).
- **Referências excedentes (0).** —.
- **Referências inválidas (0).** —.
- **Selecionadas.** —.

| Rank | Score | Resolução e artigos do chunk | ID do chunk | Passagens oferecidas |
| ---: | ---: | --- | --- | --- |
| 1 | 0,29628564 | 18/2024 · — | `6aff0a8465fc1620821b23e864fe31f3d8bf50123892d1a1df240a8fdabc8b5f` | — · `invalid_citation` |
| 2 | 0,28829628 | 18/2024 · 18/2024 art. 5 | `13de8ad1e39bcd95410d66fff67613fa3ec28ad9c536af9b4f8a331ef6ce0a01` | 1, 2, 3, 4 |
| 3 | 0,27782071 | 18/2024 · — | `9bd87d6c8c03dae84faa6abffba46fc59de0e4bd8a5389d7c0ddfa71fd336831` | — · `invalid_citation` |
| 4 | 0,27496073 | 18/2024 · 18/2024 art. 2 | `6505a2ee84329e5dca88d3810ef5075ba06dc09f70c2f95aa87a08789bc51233` | 5, 6, 7, 8, 9, 10, 11, 12, 13 |
| 5 | 0,26691481 | 18/2024 · 18/2024 art. 19 | `af56d2f27bb15c8cce22f493160d7295fdff5366d2ce22d442d3d74bc6db94fe` | 14, 15, 16, 17, 18 |
| 6 | 0,26525498 | 15/2024 · 15/2024 art. 5 | `c34e158b2ce4f4a076f04eb4829c66e9fee8edc46ac98c198ef3e2fb1576c696` | 19, 20, 21, 22, 23, 24, 25, 26, 27, 28 |
| 7 | 0,26134941 | 18/2024 · 18/2024 art1 | `07be581e1fdb8f7062440e4f3dddb6bb0a700ac494e6283725946164a3bac5be` | 29 |
| 8 | 0,26092525 | 18/2024 · 18/2024 art. 12 | `fe4623e2ee98e95d63cc04bbb4c424dba1a9eb606974ea30ea0ccac22181414a` | 30, 31, 32 |
| 9 | 0,26020887 | 15/2024 · 15/2024 art. 9 | `37ce4b4838dd479c5fa8a296a822c333f5b58dcc5f54903f152c693a241b5f85` | 33 |
| 10 | 0,25980525 | 18/2024 · 18/2024 art. 11 | `2f1f37fb0b45c5575ebb1a6c32763c3f9dcf50de15fe5139b5863f30e06ceb88` | 34 |
| 11 | 0,25781671 | 15/2024 · 15/2024 art. 9 | `4f5c0e3c29b7bd4912aba51fbc60d99a914a73fcc794cfe4e1a934fef02f8db2` | 35 |
| 12 | 0,25625164 | 18/2024 · 18/2024 art. 9 | `eda6aabe6e395775834ee848f6fd59526ccb7ebb484de43a93ee7ea3a55777c4` | 36, 37, 38, 39, 40, 41 |
| 13 | 0,25570955 | 15/2024 · 15/2024 art. 3 | `b0c112487f6854e13ce4b583d4d9d3cbe661830476cf5b59c32bf4e0695918bd` | 42, 43, 44, 45, 46, 47, 48, 49, 50 |
| 14 | 0,25492724 | 15/2024 · 15/2024 art. 9 | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` | 51, 52, 53 |
| 15 | 0,25331369 | 18/2024 · 18/2024 art. 20 | `b914b0aa24e3823b37b7fb691ba6b720fdcb407bce732ca87b4eaac3ce5f7f8f` | 54 |
| 16 | 0,25245075 | 15/2024 · 15/2024 art. 9 | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` | 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65 |
| 17 | 0,24601896 | 18/2024 · 18/2024 art. 1 | `b11ace9aa8d9859649933322556b88d2afbd00be15b157f96454c197237c4411` | 66 |
| 18 | 0,24568601 | 15/2024 · 15/2024 art. 3 | `15e134b18c83db92a3df73eceffb4cd48a701f645196df267a4a423d33f158e7` | 67, 68, 69, 70, 71, 72, 73, 74 |

## Integridade do corpus e do ledger

As leituras antes e depois em transações `REPEATABLE READ READ ONLY`, com a role `rag_app` e TLS verificado, encontraram 65 vetores distintos no namespace `public` vinculados às duas publicações vigentes. A Res. 18 manteve 25/25 e a Res. 15, 40/40. Versões, hashes normalizados, perfis de chunking, publicações, espaço ativo e impressões digitais dos vetores coincidiram antes e depois. O SHA-256 histórico sobre IDs lógicos, embeddings, metadados e namespaces também coincidiu com o Step K (`e47a5feba573a5773b771df3516c7b490f93c1d2b0c24f1a3e6a5c1f20edaf02`).

O ledger de consultas passou de 75 para 87 tentativas bem-sucedidas e de 2.227 para 2.645 tokens. Cada turno correspondeu a uma tentativa fechada e bem-sucedida, na tentativa 1. Os 12 consumos de geração coincidiram no stream e na telemetria. O maior uso de saída foi de 277 tokens. As leituras inicial e final registraram zero reservas abertas, ambiguidades e overages pendentes. Os dois jobs concluídos de ingestão mantiveram 14.897 tokens e houve zero novas ingestões.

## Limitações

Em 11 traces, a lista detalhada de passagens veio truncada. Os offsets ausentes foram reconstruídos com o catálogo de localizadores do Step J, os snapshots congelados e a preparação do baseline. A reconstrução conferiu com os IDs das passagens por candidato, os offsets visíveis e a ordem das citações finais. Os rótulos dos pontos do modelo ficam ocultos e a revisão semântica usa o gold e o texto citado. A rodada incluiu uma amostra por pergunta e a comparação de latência é descritiva. Os tokens vieram dos registros do provedor, sem conversão em cobrança.

## Adjudicação do Product Manager

O Product Manager aceitou o Step L e encerrou o ciclo de desenvolvimento do RAG vetorial com K=18. Em `multi-03`, a resposta cobriu as duas fontes, mas omitiu a evidência sobre o canal para obter informações e, quando aplicável, o contato do encarregado, prevista no art. 9º, inciso VII, da Resolução 15/2024. A omissão ficou sem aviso de parcialidade. O Step M foi adiado.
