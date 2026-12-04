# Step J · Benchmark de profundidade do retrieval

O menor corte que recuperou as quatro evidências faltantes foi **K=18**. Entre os cortes de comparação, **K=20** foi o primeiro a recuperar as quatro.

## Execução

- Baseline `master@bba112e7bad20294f58cd5cb7b7467c044099417`. Foram enviadas as 12 perguntas do [gold-v2](gold-v2.jsonl), na ordem original, entre 14:02:51 e 14:04:45 no horário de São Paulo. SHA-256 `f09ed72903b349da6ad89b7bf1065c42f2b8a423c435124331995f34c4846b06`.
- Cada pergunta recebeu um único POST autenticado em `/internal/rag/retrieve`, com `topK=20` e sem filtros de documento. Foram feitas 12 chamadas de embedding, zero retries de inferência e zero chamadas de geração. Os cortes são prefixos dos rankings efetivamente retornados.
- O espaço ativo `chunks_te3s_1536_v1` continuou com `text-embedding-3-small`, 1.536 dimensões, perfil S512 e corpus publicado de 65 chunks. O agente em produção manteve `topK=5`.

## Métricas por profundidade

| K | Recall médio | Cobertura agregada do gold | Precision em chunks pertinentes | MRR | Ambas as fontes com artigo esperado | Ambas as fontes, qualquer chunk |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 81,82% | 12/16 (75,00%) | 19/55 (34,55%) | 1,0000 | 1/3 | 1/3 |
| 10 | 95,45% | 15/16 (93,75%) | 25/110 (22,73%) | 1,0000 | 2/3 | 2/3 |
| 15 | 95,45% | 15/16 (93,75%) | 27/165 (16,36%) | 1,0000 | 2/3 | 3/3 |
| 20 | 100,00% | 16/16 (100,00%) | 28/220 (12,73%) | 1,0000 | 3/3 | 3/3 |

Recall usa a média da fração de artigos únicos esperados presentes no prefixo, nas 11 perguntas pertinentes. A cobertura agregada divide os acertos pelos 16 pares pergunta–artigo, com mesmo peso para cada par. A precisão usa o número de chunks com pelo menos um artigo esperado dividido pelo total de chunks retornados nas 11 perguntas. Chunks do mesmo artigo contam individualmente. O MRR usa a média do inverso do primeiro rank com artigo esperado, atribuindo zero quando falta um acerto. A presença de ambas as fontes é mostrada com e sem exigência de um artigo esperado de cada resolução. Essas medidas usam os artigos do chunk no catálogo. Uma passagem específica ainda precisaria sustentar o ponto solicitado.

## Evidências ausentes no Step I

| Pergunta | Evidência | Primeiro rank | Todos os ranks no top 20 | Primeiro corte medido que cobre |
| --- | --- | ---: | --- | ---: |
| anpd18-05 | Res. 18/2024, art. 7 | 8 | 8 | 10 |
| anpd18-07 | Res. 18/2024, art. 17 | 8 | 8 | 10 |
| multi-01 | Res. 18/2024, art. 17 | 18 | 18 | 20 |
| multi-02 | Res. 18/2024, art. 16, I | 9 | 9 | 10 |

Os quatro chunks trazem o conteúdo dos dispositivos procurados. Em `multi-02`, o chunk no rank 9 traz o caput do art. 16 junto com o inciso I, que se refere ao registro do incidente. Em `multi-01`, ambas as fontes já aparecem em K=15, mas o artigo esperado da Res. 18 só aparece no rank 18.

## Comparação do top 5 com o Step I

O prefixo coincidiu com o [Step I](step-i-report.md) nas 60 posições em ID de chunk, fonte, documento, versão e artigos. Os scores variaram nas 60 posições, com diferença absoluta máxima de **0,00026826**. A ordem e as métricas do prefixo coincidiram entre as rodadas, com Recall@5 de 81,82%, cobertura de 12/16 e MRR de 1,0000. A rodada não isolou a causa da variação dos scores.

## Candidatos sem artigo esperado e contexto projetado

| K | Chunks sem artigo esperado nas 11 pertinentes | Passagens elegíveis, média | Chunks barrados ao preparar citações | Tokens de texto retornado, média | Tokens do conteúdo JSON, média / máximo |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 36/55 (65,45%) | 25,4 | 3 | 789 | 1.021 / 1.643 |
| 10 | 85/110 (77,27%) | 44,8 | 3 | 1.409 | 1.802 / 2.333 |
| 15 | 138/165 (83,64%) | 58,0 | 5 | 1.893 | 2.397 / 2.871 |
| 20 | 192/220 (87,27%) | 75,0 | 6 | 2.481 | 3.124 / 3.784 |

Um chunk sem artigo esperado é irrelevante para a métrica do gold e ainda pode conter material acessório. A estimativa local de contexto usa o tokenizer `o200k_base` do `js-tiktoken@1.0.21`. A coluna de texto mede os corpos retornados. A coluna JSON simula o conteúdo da mensagem de usuário da geração com `prepareEvidence` do baseline, incluindo a pergunta, os identificadores e o texto das passagens válidas. A estimativa exclui a mensagem de sistema, o esquema de saída e o envelope do provedor. A geração receberia as passagens elegíveis antes do limite de oito seleções finais.

De K=5 a K=10, a recuperação ganha três pares esperados e o conteúdo JSON cresce de 1.021 para 1.802 tokens na média. De K=10 a K=15, entram 55 chunks adicionais, dos quais dois repetem artigos esperados já recuperados. De K=15 a K=20, o único chunk adicional com artigo esperado é o que completa a cobertura de `multi-01`.

Cada célula abaixo mostra a quantidade de chunks sem artigo esperado e os tokens estimados do conteúdo JSON.

| Pergunta | K=5 | K=10 | K=15 | K=20 |
| --- | ---: | ---: | ---: | ---: |
| anpd18-01 | 4 / 763 | 9 / 1.102 | 14 / 1.585 | 19 / 2.361 |
| anpd18-02 | 4 / 614 | 9 / 1.420 | 14 / 1.753 | 19 / 2.827 |
| anpd18-05 | 4 / 650 | 8 / 1.080 | 13 / 1.724 | 18 / 2.521 |
| anpd18-07 | 4 / 1.117 | 8 / 1.902 | 13 / 2.544 | 18 / 3.093 |
| anpd15-01 | 4 / 947 | 9 / 2.082 | 14 / 2.871 | 19 / 3.669 |
| anpd15-02 | 1 / 1.005 | 6 / 1.877 | 11 / 2.710 | 16 / 3.156 |
| anpd15-03 | 3 / 1.643 | 6 / 2.228 | 11 / 2.611 | 16 / 3.332 |
| anpd15-04 | 4 / 1.223 | 9 / 1.923 | 14 / 2.561 | 19 / 3.501 |
| multi-01 | 2 / 945 | 6 / 1.592 | 11 / 2.309 | 15 / 2.940 |
| multi-02 | 4 / 1.120 | 8 / 2.282 | 13 / 2.871 | 18 / 3.784 |
| multi-03 | 2 / 1.206 | 7 / 2.333 | 10 / 2.830 | 15 / 3.179 |
| anpd18-09 | 5 / 853 | 10 / 1.419 | 15 / 2.447 | 20 / 3.333 |

### Controle fora do escopo

A pergunta `anpd18-09` retornou 20 chunks no top 20. Nenhum tem artigo esperado. Ela fica fora das médias de Recall e MRR. Se incluída na precisão global de chunks como zero acertos, a precisão fica em K=5 19/60 (31,67%), K=10 25/120 (20,83%), K=15 27/180 (15,00%), K=20 28/240 (11,67%). O controle mede vizinhança vetorial em pergunta fora do corpus. A abstenção do agente foi avaliada no Step I.

## Rankings completos

O marcador ✓ indica que o chunk contém pelo menos um artigo do gold. Os IDs permitem comparar posições com o Step I. Os scores estão na ordem retornada.

### anpd18-01

Artigos esperados. Res. 18/2024, art. 3. Embedding reportado de 14 tokens. Latência no cliente de 12,04 s.

| Rank | Score | Resolução | Artigos no chunk | Gold | Chunk |
| ---: | ---: | --- | --- | :---: | --- |
| 1 | 0.667732789208265 | 18/2024 | art. 3 | ✓ | `16cedfcfb097323d7f2a08acdb27b4417995917a88bfd1aa39ed74f0440a3ec5` |
| 2 | 0.639843404368158 | 18/2024 | art. 6 | — | `7ae11a26bdb5dbfa5a3c6c35a2c554434af7e471477f111e296ebf9c72be6307` |
| 3 | 0.625487491233614 | 18/2024 | art. 12 | — | `fe4623e2ee98e95d63cc04bbb4c424dba1a9eb606974ea30ea0ccac22181414a` |
| 4 | 0.623740869011863 | 18/2024 | art. 5 | — | `13de8ad1e39bcd95410d66fff67613fa3ec28ad9c536af9b4f8a331ef6ce0a01` |
| 5 | 0.597336936691067 | 18/2024 | art. 4 | — | `ac93e057554355ac78686d4d2583be45889b7e10e57abde202c28de57da20d06` |
| 6 | 0.586832946833259 | 18/2024 | art. 14 | — | `7fee2de510625add79ab8760427fd808fec5eecd06f27a6fc0e5a81447cd0b4c` |
| 7 | 0.586617801523504 | 18/2024 | art. 13 | — | `502d4fd1e50002286bea6146aa38a8b66549e9fb0712a5831f5899ff66e20be6` |
| 8 | 0.56863487092197 | 18/2024 | art. 1 | — | `b11ace9aa8d9859649933322556b88d2afbd00be15b157f96454c197237c4411` |
| 9 | 0.554761467850876 | 18/2024 | art. 21 | — | `b1ff82a0ec8c30aac204ccf69526d87629a0d125eea2c363d33fd2be259367fc` |
| 10 | 0.544552622985437 | 18/2024 | art. 20 | — | `b914b0aa24e3823b37b7fb691ba6b720fdcb407bce732ca87b4eaac3ce5f7f8f` |
| 11 | 0.542305348868629 | 18/2024 | art. 18 | — | `5c55227d786b001562dab8aa76bfa03e7bc0ea0ad861db33736be52ac8fe9b1b` |
| 12 | 0.530713542003059 | 18/2024 | art. 8 | — | `d64c53b9080ec809c4333b31cca2da1a8bd14b1c1ac49982bc2a26973df77764` |
| 13 | 0.519913705993644 | 18/2024 | art. 15 | — | `4616b080f457adac3b88c69f3eadabe64eb555fe5c160d7ba43cc5744f499841` |
| 14 | 0.519672665881965 | 18/2024 | art. 7 | — | `1e5adc5bc81786dfd2dde8ed392089f0ec6e414b89b3bb95e9fe2d553ac78d86` |
| 15 | 0.513873424271001 | 18/2024 | art. 17 | — | `475fe70f58bfbe5675ebb3259d1d30ac56a4d73cde10e5e8b3fa5ffeb474a291` |
| 16 | 0.513586481040162 | 18/2024 | art. 9 | — | `eda6aabe6e395775834ee848f6fd59526ccb7ebb484de43a93ee7ea3a55777c4` |
| 17 | 0.511098470071612 | 18/2024 | — | — | `6aff0a8465fc1620821b23e864fe31f3d8bf50123892d1a1df240a8fdabc8b5f` |
| 18 | 0.504244638317559 | 18/2024 | art. 1 | — | `07be581e1fdb8f7062440e4f3dddb6bb0a700ac494e6283725946164a3bac5be` |
| 19 | 0.504212151726876 | 18/2024 | art. 10 | — | `75f81a34d836ff7c8c3de281f22114ed8b669f08a7fb5113d3da50c04e309b6a` |
| 20 | 0.496485790606062 | 18/2024 | art. 19 | — | `af56d2f27bb15c8cce22f493160d7295fdff5366d2ce22d442d3d74bc6db94fe` |

### anpd18-02

Artigos esperados. Res. 18/2024, art. 4. Embedding reportado de 24 tokens. Latência no cliente de 9,54 s.

| Rank | Score | Resolução | Artigos no chunk | Gold | Chunk |
| ---: | ---: | --- | --- | :---: | --- |
| 1 | 0.720362768626744 | 18/2024 | art. 4 | ✓ | `ac93e057554355ac78686d4d2583be45889b7e10e57abde202c28de57da20d06` |
| 2 | 0.642817193741813 | 18/2024 | art. 15 | — | `4616b080f457adac3b88c69f3eadabe64eb555fe5c160d7ba43cc5744f499841` |
| 3 | 0.637483099080919 | 18/2024 | art. 13 | — | `502d4fd1e50002286bea6146aa38a8b66549e9fb0712a5831f5899ff66e20be6` |
| 4 | 0.627260130308246 | 18/2024 | art. 6 | — | `7ae11a26bdb5dbfa5a3c6c35a2c554434af7e471477f111e296ebf9c72be6307` |
| 5 | 0.615887455501217 | 18/2024 | art. 1 | — | `b11ace9aa8d9859649933322556b88d2afbd00be15b157f96454c197237c4411` |
| 6 | 0.613630432548989 | 18/2024 | art. 12 | — | `fe4623e2ee98e95d63cc04bbb4c424dba1a9eb606974ea30ea0ccac22181414a` |
| 7 | 0.610635252225369 | 18/2024 | art. 17 | — | `475fe70f58bfbe5675ebb3259d1d30ac56a4d73cde10e5e8b3fa5ffeb474a291` |
| 8 | 0.600859715055213 | 18/2024 | art. 14 | — | `7fee2de510625add79ab8760427fd808fec5eecd06f27a6fc0e5a81447cd0b4c` |
| 9 | 0.600543626960997 | 18/2024 | art. 3 | — | `16cedfcfb097323d7f2a08acdb27b4417995917a88bfd1aa39ed74f0440a3ec5` |
| 10 | 0.596980000832644 | 18/2024 | art. 16 | — | `3beea1af959e440193bb2f09e56d08579ca614031e58e96b3f572de88520f9c9` |
| 11 | 0.590588375043294 | 18/2024 | art. 2 | — | `21d805db3cbd2268f1198d6702c8e47ce5d619930074808895c4e5257a023f1d` |
| 12 | 0.580316956868545 | 18/2024 | art. 18 | — | `5c55227d786b001562dab8aa76bfa03e7bc0ea0ad861db33736be52ac8fe9b1b` |
| 13 | 0.579545368402595 | 18/2024 | art. 21 | — | `b1ff82a0ec8c30aac204ccf69526d87629a0d125eea2c363d33fd2be259367fc` |
| 14 | 0.575695567238163 | 18/2024 | art. 8 | — | `d64c53b9080ec809c4333b31cca2da1a8bd14b1c1ac49982bc2a26973df77764` |
| 15 | 0.57454456658645 | 18/2024 | art. 20 | — | `b914b0aa24e3823b37b7fb691ba6b720fdcb407bce732ca87b4eaac3ce5f7f8f` |
| 16 | 0.569808401777266 | 18/2024 | art. 5 | — | `13de8ad1e39bcd95410d66fff67613fa3ec28ad9c536af9b4f8a331ef6ce0a01` |
| 17 | 0.569588954132213 | 18/2024 | art. 9 | — | `eda6aabe6e395775834ee848f6fd59526ccb7ebb484de43a93ee7ea3a55777c4` |
| 18 | 0.568572891789881 | 18/2024 | art. 7 | — | `1e5adc5bc81786dfd2dde8ed392089f0ec6e414b89b3bb95e9fe2d553ac78d86` |
| 19 | 0.563990919339777 | 15/2024 | art. 6 | — | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` |
| 20 | 0.560997665462413 | 18/2024 | art. 10 | — | `75f81a34d836ff7c8c3de281f22114ed8b669f08a7fb5113d3da50c04e309b6a` |

### anpd18-05

Artigos esperados. Res. 18/2024, art. 14 · Res. 18/2024, art. 7. Embedding reportado de 21 tokens. Latência no cliente de 9,45 s.

| Rank | Score | Resolução | Artigos no chunk | Gold | Chunk |
| ---: | ---: | --- | --- | :---: | --- |
| 1 | 0.634919886183211 | 18/2024 | art. 14 | ✓ | `7fee2de510625add79ab8760427fd808fec5eecd06f27a6fc0e5a81447cd0b4c` |
| 2 | 0.573976307273886 | 18/2024 | art. 12 | — | `fe4623e2ee98e95d63cc04bbb4c424dba1a9eb606974ea30ea0ccac22181414a` |
| 3 | 0.530573504364037 | 18/2024 | art. 13 | — | `502d4fd1e50002286bea6146aa38a8b66549e9fb0712a5831f5899ff66e20be6` |
| 4 | 0.526499963726654 | 18/2024 | art. 3 | — | `16cedfcfb097323d7f2a08acdb27b4417995917a88bfd1aa39ed74f0440a3ec5` |
| 5 | 0.524263694176867 | 18/2024 | art. 5 | — | `13de8ad1e39bcd95410d66fff67613fa3ec28ad9c536af9b4f8a331ef6ce0a01` |
| 6 | 0.52205924306602 | 18/2024 | art. 21 | — | `b1ff82a0ec8c30aac204ccf69526d87629a0d125eea2c363d33fd2be259367fc` |
| 7 | 0.519342489575256 | 18/2024 | art. 6 | — | `7ae11a26bdb5dbfa5a3c6c35a2c554434af7e471477f111e296ebf9c72be6307` |
| 8 | 0.518649841402573 | 18/2024 | art. 7 | ✓ | `1e5adc5bc81786dfd2dde8ed392089f0ec6e414b89b3bb95e9fe2d553ac78d86` |
| 9 | 0.5172924145339 | 18/2024 | art. 1 | — | `b11ace9aa8d9859649933322556b88d2afbd00be15b157f96454c197237c4411` |
| 10 | 0.506633346736075 | 18/2024 | art. 18 | — | `5c55227d786b001562dab8aa76bfa03e7bc0ea0ad861db33736be52ac8fe9b1b` |
| 11 | 0.498178314751196 | 18/2024 | art. 4 | — | `ac93e057554355ac78686d4d2583be45889b7e10e57abde202c28de57da20d06` |
| 12 | 0.496232506525039 | 18/2024 | — | — | `6aff0a8465fc1620821b23e864fe31f3d8bf50123892d1a1df240a8fdabc8b5f` |
| 13 | 0.492854320355313 | 18/2024 | art. 20 | — | `b914b0aa24e3823b37b7fb691ba6b720fdcb407bce732ca87b4eaac3ce5f7f8f` |
| 14 | 0.487621445506161 | 18/2024 | art. 10 | — | `75f81a34d836ff7c8c3de281f22114ed8b669f08a7fb5113d3da50c04e309b6a` |
| 15 | 0.48067374637408 | 18/2024 | art. 15 | — | `4616b080f457adac3b88c69f3eadabe64eb555fe5c160d7ba43cc5744f499841` |
| 16 | 0.479907528417565 | 18/2024 | art. 19 | — | `af56d2f27bb15c8cce22f493160d7295fdff5366d2ce22d442d3d74bc6db94fe` |
| 17 | 0.478785501660884 | 18/2024 | art. 16 | — | `3beea1af959e440193bb2f09e56d08579ca614031e58e96b3f572de88520f9c9` |
| 18 | 0.475464140631869 | 18/2024 | art. 8 | — | `d64c53b9080ec809c4333b31cca2da1a8bd14b1c1ac49982bc2a26973df77764` |
| 19 | 0.472958959235048 | 18/2024 | art. 17 | — | `475fe70f58bfbe5675ebb3259d1d30ac56a4d73cde10e5e8b3fa5ffeb474a291` |
| 20 | 0.453551521874169 | 18/2024 | art. 1 | — | `07be581e1fdb8f7062440e4f3dddb6bb0a700ac494e6283725946164a3bac5be` |

### anpd18-07

Artigos esperados. Res. 18/2024, art. 11 · Res. 18/2024, art. 17. Embedding reportado de 26 tokens. Latência no cliente de 8,95 s.

| Rank | Score | Resolução | Artigos no chunk | Gold | Chunk |
| ---: | ---: | --- | --- | :---: | --- |
| 1 | 0.710722858766726 | 18/2024 | art. 11 | ✓ | `2f1f37fb0b45c5575ebb1a6c32763c3f9dcf50de15fe5139b5863f30e06ceb88` |
| 2 | 0.708576382398274 | 18/2024 | art. 15 | — | `4616b080f457adac3b88c69f3eadabe64eb555fe5c160d7ba43cc5744f499841` |
| 3 | 0.700441820493751 | 18/2024 | art. 16 | — | `3beea1af959e440193bb2f09e56d08579ca614031e58e96b3f572de88520f9c9` |
| 4 | 0.699233977085035 | 18/2024 | art. 3 | — | `16cedfcfb097323d7f2a08acdb27b4417995917a88bfd1aa39ed74f0440a3ec5` |
| 5 | 0.689575340620981 | 18/2024 | art. 6 | — | `7ae11a26bdb5dbfa5a3c6c35a2c554434af7e471477f111e296ebf9c72be6307` |
| 6 | 0.688596856382323 | 18/2024 | art. 10 | — | `75f81a34d836ff7c8c3de281f22114ed8b669f08a7fb5113d3da50c04e309b6a` |
| 7 | 0.684676538731919 | 18/2024 | art. 7 | — | `1e5adc5bc81786dfd2dde8ed392089f0ec6e414b89b3bb95e9fe2d553ac78d86` |
| 8 | 0.679935078141038 | 18/2024 | art. 17 | ✓ | `475fe70f58bfbe5675ebb3259d1d30ac56a4d73cde10e5e8b3fa5ffeb474a291` |
| 9 | 0.669384397125771 | 18/2024 | art. 2 | — | `6505a2ee84329e5dca88d3810ef5075ba06dc09f70c2f95aa87a08789bc51233` |
| 10 | 0.666343509168523 | 18/2024 | art. 4 | — | `ac93e057554355ac78686d4d2583be45889b7e10e57abde202c28de57da20d06` |
| 11 | 0.65876979940179 | 18/2024 | art. 5 | — | `13de8ad1e39bcd95410d66fff67613fa3ec28ad9c536af9b4f8a331ef6ce0a01` |
| 12 | 0.657909146397791 | 18/2024 | art. 8 | — | `d64c53b9080ec809c4333b31cca2da1a8bd14b1c1ac49982bc2a26973df77764` |
| 13 | 0.651656633679683 | 18/2024 | art. 9 | — | `eda6aabe6e395775834ee848f6fd59526ccb7ebb484de43a93ee7ea3a55777c4` |
| 14 | 0.648844611365989 | 18/2024 | art. 20 | — | `b914b0aa24e3823b37b7fb691ba6b720fdcb407bce732ca87b4eaac3ce5f7f8f` |
| 15 | 0.646614306311489 | 18/2024 | art. 13 | — | `502d4fd1e50002286bea6146aa38a8b66549e9fb0712a5831f5899ff66e20be6` |
| 16 | 0.644969728748287 | 18/2024 | art. 12 | — | `fe4623e2ee98e95d63cc04bbb4c424dba1a9eb606974ea30ea0ccac22181414a` |
| 17 | 0.639105179015468 | 18/2024 | art. 1 | — | `07be581e1fdb8f7062440e4f3dddb6bb0a700ac494e6283725946164a3bac5be` |
| 18 | 0.635242095408518 | 18/2024 | art. 21 | — | `b1ff82a0ec8c30aac204ccf69526d87629a0d125eea2c363d33fd2be259367fc` |
| 19 | 0.631361789971337 | 15/2024 | art. 2 | — | `792e235423134c351cfe9e84ff9475b48f31a0f41ae68c4530d08bc6b9bfce45` |
| 20 | 0.629837485923052 | 15/2024 | art. 12 | — | `62ef65ae0f904deaf37289b6e278435361aa6a282c9af0f5c2798f158898d05f` |

### anpd15-01

Artigos esperados. Res. 15/2024, art. 5. Embedding reportado de 49 tokens. Latência no cliente de 9,63 s.

| Rank | Score | Resolução | Artigos no chunk | Gold | Chunk |
| ---: | ---: | --- | --- | :---: | --- |
| 1 | 0.600208950334872 | 15/2024 | art. 5 | ✓ | `c34e158b2ce4f4a076f04eb4829c66e9fee8edc46ac98c198ef3e2fb1576c696` |
| 2 | 0.561659370826167 | 15/2024 | art. 4 | — | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` |
| 3 | 0.557713633089566 | 15/2024 | — | — | `efbacaeae8fe7d6a69b00e08569245469ed044e15f94f5e8df2558f6624542b2` |
| 4 | 0.542250579266112 | 15/2024 | art. 16 | — | `5a02a7a98b6c5529b5047e8450384d2e0bf41e67b467cdcd8e3293898dc87fd1` |
| 5 | 0.540654265533305 | 15/2024 | art. 3 | — | `15e134b18c83db92a3df73eceffb4cd48a701f645196df267a4a423d33f158e7` |
| 6 | 0.520761112255769 | 15/2024 | art. 3 | — | `b0c112487f6854e13ce4b583d4d9d3cbe661830476cf5b59c32bf4e0695918bd` |
| 7 | 0.519860109325791 | 15/2024 | art. 19 | — | `8fbe9cbcf34797da49fb8ef492fa335cc9960a7390ae2ecd0c3d0f3204d17ae1` |
| 8 | 0.516618600538831 | 15/2024 | art. 15 | — | `eb629bbc5669048591f84c450b58fa6cfcc446186ddde87f50c3948baa0cc08a` |
| 9 | 0.502945904845709 | 15/2024 | art. 11 | — | `21bdb5d34d06741046a1f1bb2bca964bfc99b267d5e2a07902600aae2926d64d` |
| 10 | 0.502860817449085 | 15/2024 | art. 19 | — | `9d52bb7bf50a9fbe2f1050143991fdce2f7e79dac1f7386bced1a01bff0f7385` |
| 11 | 0.502781897131475 | 15/2024 | art. 1 | — | `7ef91e6dbc72c329aec1c6932250a2b7cd5870dd4500be87a312c9406fb693c0` |
| 12 | 0.500469094747693 | 15/2024 | art. 3 | — | `ee3a6f0be03cab5a9516a2c753957617bb847347bca97cd7c06935fdc1edb3c7` |
| 13 | 0.497202000910454 | 15/2024 | art. 17 | — | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` |
| 14 | 0.496745319209597 | 15/2024 | art. 19 | — | `80b5f41ac039445e14648e3d3b296c06de27d19b33bbf2e5efbcf2390cb7d1c5` |
| 15 | 0.496495489730456 | 15/2024 | art. 6 | — | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` |
| 16 | 0.490886685735689 | 15/2024 | art. 14 | — | `a517a074159268178c19532721c648e0ee5d5e358c11ce81029f72eed7c60067` |
| 17 | 0.49043428577554 | 15/2024 | art. 3 | — | `f3230f371c7870a46f16b41a0d3380d5a6d7900613e24b8f7091c52596e48a99` |
| 18 | 0.48913807077379 | 15/2024 | art. 6 | — | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` |
| 19 | 0.4878973271572 | 15/2024 | art. 9 | — | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` |
| 20 | 0.487852044982835 | 15/2024 | art. 21 | — | `a72c59c0291bf08b448f7ebe43a1af72c4455361dbf33b9aba2cda2afaee57ca` |

### anpd15-02

Artigos esperados. Res. 15/2024, art. 6. Embedding reportado de 36 tokens. Latência no cliente de 8,88 s.

| Rank | Score | Resolução | Artigos no chunk | Gold | Chunk |
| ---: | ---: | --- | --- | :---: | --- |
| 1 | 0.80214129723935 | 15/2024 | art. 6 | ✓ | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` |
| 2 | 0.792533260908271 | 15/2024 | art. 6 | ✓ | `90249032f0f07d2ad6d9af97f02fdb262f29129abdd703fea1b991e0cb3204bc` |
| 3 | 0.78581381231521 | 15/2024 | art. 6 | ✓ | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` |
| 4 | 0.785736488585058 | 15/2024 | art. 6 | ✓ | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` |
| 5 | 0.761772717748689 | 15/2024 | art. 17 | — | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` |
| 6 | 0.761164819141054 | 15/2024 | art. 8 | — | `a7139b35e991fb5f396c7e66cfb2cc75fb969f6144ebcac1ae1be25a762b4c37` |
| 7 | 0.754387507328123 | 15/2024 | art. 4 | — | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` |
| 8 | 0.752489652196315 | 15/2024 | art. 9 | — | `4f5c0e3c29b7bd4912aba51fbc60d99a914a73fcc794cfe4e1a934fef02f8db2` |
| 9 | 0.751886595838227 | 15/2024 | art. 9 | — | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` |
| 10 | 0.750742812094518 | 15/2024 | art. 10 | — | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` |
| 11 | 0.747499852183499 | 15/2024 | art. 16 | — | `5a02a7a98b6c5529b5047e8450384d2e0bf41e67b467cdcd8e3293898dc87fd1` |
| 12 | 0.742804073426262 | 15/2024 | art. 9 | — | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` |
| 13 | 0.742061617428994 | 15/2024 | art. 21 | — | `a72c59c0291bf08b448f7ebe43a1af72c4455361dbf33b9aba2cda2afaee57ca` |
| 14 | 0.742045660669513 | 15/2024 | art. 9 | — | `37ce4b4838dd479c5fa8a296a822c333f5b58dcc5f54903f152c693a241b5f85` |
| 15 | 0.737687663016934 | 15/2024 | art. 19 | — | `8fbe9cbcf34797da49fb8ef492fa335cc9960a7390ae2ecd0c3d0f3204d17ae1` |
| 16 | 0.737324276808029 | 15/2024 | art. 19 | — | `9d52bb7bf50a9fbe2f1050143991fdce2f7e79dac1f7386bced1a01bff0f7385` |
| 17 | 0.732135211068639 | 15/2024 | art. 18 | — | `4b11d01e305b4a16fcfb2f0ed116c383d3b4a47416df1c3b80261261d6ed4729` |
| 18 | 0.730030334619225 | 15/2024 | art. 7 | — | `57baf57b3810136c035ee2f6990a20a2913f9328e8e7b5105c5fb5e00caf0a08` |
| 19 | 0.727019687677213 | 15/2024 | art. 3 | — | `ee3a6f0be03cab5a9516a2c753957617bb847347bca97cd7c06935fdc1edb3c7` |
| 20 | 0.726640180797428 | 15/2024 | art. 19 | — | `80b5f41ac039445e14648e3d3b296c06de27d19b33bbf2e5efbcf2390cb7d1c5` |

### anpd15-03

Artigos esperados. Res. 15/2024, art. 9. Embedding reportado de 42 tokens. Latência no cliente de 8,87 s.

| Rank | Score | Resolução | Artigos no chunk | Gold | Chunk |
| ---: | ---: | --- | --- | :---: | --- |
| 1 | 0.664378628712059 | 15/2024 | art. 9 | ✓ | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` |
| 2 | 0.643213096116678 | 15/2024 | art. 19 | — | `8fbe9cbcf34797da49fb8ef492fa335cc9960a7390ae2ecd0c3d0f3204d17ae1` |
| 3 | 0.638558672810001 | 15/2024 | art. 9 | ✓ | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` |
| 4 | 0.621499948536407 | 15/2024 | art. 10 | — | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` |
| 5 | 0.609542159085909 | 15/2024 | art. 6 | — | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` |
| 6 | 0.606998735877429 | 15/2024 | art. 9 | ✓ | `4f5c0e3c29b7bd4912aba51fbc60d99a914a73fcc794cfe4e1a934fef02f8db2` |
| 7 | 0.600155661797768 | 15/2024 | art. 19 | — | `9d52bb7bf50a9fbe2f1050143991fdce2f7e79dac1f7386bced1a01bff0f7385` |
| 8 | 0.599054353117344 | 15/2024 | art. 6 | — | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` |
| 9 | 0.593702422263785 | 15/2024 | art. 9 | ✓ | `37ce4b4838dd479c5fa8a296a822c333f5b58dcc5f54903f152c693a241b5f85` |
| 10 | 0.580023651961249 | 15/2024 | art. 4 | — | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` |
| 11 | 0.572913359677721 | 15/2024 | art. 6 | — | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` |
| 12 | 0.570801479572642 | 15/2024 | art. 6 | — | `90249032f0f07d2ad6d9af97f02fdb262f29129abdd703fea1b991e0cb3204bc` |
| 13 | 0.566239114430078 | 15/2024 | art. 19 | — | `80b5f41ac039445e14648e3d3b296c06de27d19b33bbf2e5efbcf2390cb7d1c5` |
| 14 | 0.5647716210909 | 15/2024 | art. 15 | — | `eb629bbc5669048591f84c450b58fa6cfcc446186ddde87f50c3948baa0cc08a` |
| 15 | 0.564631704955333 | 15/2024 | — | — | `efbacaeae8fe7d6a69b00e08569245469ed044e15f94f5e8df2558f6624542b2` |
| 16 | 0.555811560996823 | 15/2024 | art. 17 | — | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` |
| 17 | 0.555478252342948 | 15/2024 | art. 5 | — | `c34e158b2ce4f4a076f04eb4829c66e9fee8edc46ac98c198ef3e2fb1576c696` |
| 18 | 0.55287111792496 | 15/2024 | art. 7 | — | `57baf57b3810136c035ee2f6990a20a2913f9328e8e7b5105c5fb5e00caf0a08` |
| 19 | 0.548797072657428 | 15/2024 | art. 8 | — | `a7139b35e991fb5f396c7e66cfb2cc75fb969f6144ebcac1ae1be25a762b4c37` |
| 20 | 0.546148263450783 | 15/2024 | art. 21 | — | `a72c59c0291bf08b448f7ebe43a1af72c4455361dbf33b9aba2cda2afaee57ca` |

### anpd15-04

Artigos esperados. Res. 15/2024, art. 10. Embedding reportado de 37 tokens. Latência no cliente de 8,86 s.

| Rank | Score | Resolução | Artigos no chunk | Gold | Chunk |
| ---: | ---: | --- | --- | :---: | --- |
| 1 | 0.762598457149174 | 15/2024 | art. 10 | ✓ | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` |
| 2 | 0.726323899830128 | 15/2024 | art. 6 | — | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` |
| 3 | 0.720944694518378 | 15/2024 | art. 6 | — | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` |
| 4 | 0.712023604615711 | 15/2024 | art. 6 | — | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` |
| 5 | 0.707316495336191 | 15/2024 | art. 9 | — | `4f5c0e3c29b7bd4912aba51fbc60d99a914a73fcc794cfe4e1a934fef02f8db2` |
| 6 | 0.704558958093021 | 15/2024 | art. 17 | — | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` |
| 7 | 0.699399927726331 | 15/2024 | art. 4 | — | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` |
| 8 | 0.699047537089759 | 15/2024 | art. 16 | — | `5a02a7a98b6c5529b5047e8450384d2e0bf41e67b467cdcd8e3293898dc87fd1` |
| 9 | 0.694759726746191 | 15/2024 | art. 6 | — | `90249032f0f07d2ad6d9af97f02fdb262f29129abdd703fea1b991e0cb3204bc` |
| 10 | 0.694157929110998 | 15/2024 | art. 9 | — | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` |
| 11 | 0.690064353401087 | 15/2024 | art. 19 | — | `9d52bb7bf50a9fbe2f1050143991fdce2f7e79dac1f7386bced1a01bff0f7385` |
| 12 | 0.68750662514069 | 15/2024 | art. 8 | — | `a7139b35e991fb5f396c7e66cfb2cc75fb969f6144ebcac1ae1be25a762b4c37` |
| 13 | 0.686025216339068 | 15/2024 | art. 9 | — | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` |
| 14 | 0.685310737756974 | 15/2024 | art. 18 | — | `4b11d01e305b4a16fcfb2f0ed116c383d3b4a47416df1c3b80261261d6ed4729` |
| 15 | 0.682945038378283 | 15/2024 | art. 13 | — | `e5ecf991fbccf326c209989528f3cb9631fe2c3dcb2b866cbbd8bb6cd704b493` |
| 16 | 0.682805645846897 | 15/2024 | art. 19 | — | `8fbe9cbcf34797da49fb8ef492fa335cc9960a7390ae2ecd0c3d0f3204d17ae1` |
| 17 | 0.680326329584685 | 15/2024 | art. 14 | — | `a517a074159268178c19532721c648e0ee5d5e358c11ce81029f72eed7c60067` |
| 18 | 0.679961620667895 | 15/2024 | art. 22 | — | `7394e6e3850e1f3a7fb02132d4f47a59607d365355de70557a5ac5e80f0251c3` |
| 19 | 0.678627247295005 | 15/2024 | art. 2 | — | `41e09e59d6ec97d0e750f95176330bd97e11df6811e777a23d350036722d3aae` |
| 20 | 0.678555701798226 | 15/2024 | art. 11 | — | `21bdb5d34d06741046a1f1bb2bca964bfc99b267d5e2a07902600aae2926d64d` |

### multi-01

Artigos esperados. Res. 15/2024, art. 6 · Res. 18/2024, art. 17. Embedding reportado de 56 tokens. Latência no cliente de 8,84 s.

| Rank | Score | Resolução | Artigos no chunk | Gold | Chunk |
| ---: | ---: | --- | --- | :---: | --- |
| 1 | 0.728584564546447 | 15/2024 | art. 6 | ✓ | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` |
| 2 | 0.707957632595447 | 15/2024 | art. 4 | — | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` |
| 3 | 0.704571068093738 | 15/2024 | art. 6 | ✓ | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` |
| 4 | 0.698443169329169 | 15/2024 | art. 17 | — | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` |
| 5 | 0.695887348599339 | 15/2024 | art. 6 | ✓ | `90249032f0f07d2ad6d9af97f02fdb262f29129abdd703fea1b991e0cb3204bc` |
| 6 | 0.692713074994538 | 15/2024 | art. 10 | — | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` |
| 7 | 0.687478149434956 | 15/2024 | art. 19 | — | `80b5f41ac039445e14648e3d3b296c06de27d19b33bbf2e5efbcf2390cb7d1c5` |
| 8 | 0.68446077192165 | 15/2024 | art. 8 | — | `a7139b35e991fb5f396c7e66cfb2cc75fb969f6144ebcac1ae1be25a762b4c37` |
| 9 | 0.682406406496803 | 15/2024 | art. 7 | — | `57baf57b3810136c035ee2f6990a20a2913f9328e8e7b5105c5fb5e00caf0a08` |
| 10 | 0.682061945734863 | 15/2024 | art. 6 | ✓ | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` |
| 11 | 0.68049019690925 | 15/2024 | art. 9 | — | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` |
| 12 | 0.68001530460819 | 15/2024 | art. 21 | — | `a72c59c0291bf08b448f7ebe43a1af72c4455361dbf33b9aba2cda2afaee57ca` |
| 13 | 0.679119258847199 | 15/2024 | art. 9 | — | `37ce4b4838dd479c5fa8a296a822c333f5b58dcc5f54903f152c693a241b5f85` |
| 14 | 0.676156532700756 | 18/2024 | art. 20 | — | `b914b0aa24e3823b37b7fb691ba6b720fdcb407bce732ca87b4eaac3ce5f7f8f` |
| 15 | 0.675971746503709 | 15/2024 | art. 9 | — | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` |
| 16 | 0.674879951026923 | 15/2024 | art. 16 | — | `5a02a7a98b6c5529b5047e8450384d2e0bf41e67b467cdcd8e3293898dc87fd1` |
| 17 | 0.672910515782374 | 18/2024 | art. 15 | — | `4616b080f457adac3b88c69f3eadabe64eb555fe5c160d7ba43cc5744f499841` |
| 18 | 0.67004583157108 | 18/2024 | art. 17 | ✓ | `475fe70f58bfbe5675ebb3259d1d30ac56a4d73cde10e5e8b3fa5ffeb474a291` |
| 19 | 0.669205925725871 | 18/2024 | art. 13 | — | `502d4fd1e50002286bea6146aa38a8b66549e9fb0712a5831f5899ff66e20be6` |
| 20 | 0.667653168928838 | 15/2024 | art. 19 | — | `9d52bb7bf50a9fbe2f1050143991fdce2f7e79dac1f7386bced1a01bff0f7385` |

### multi-02

Artigos esperados. Res. 15/2024, art. 10 · Res. 18/2024, art. 16. Embedding reportado de 43 tokens. Latência no cliente de 9,08 s.

| Rank | Score | Resolução | Artigos no chunk | Gold | Chunk |
| ---: | ---: | --- | --- | :---: | --- |
| 1 | 0.72305919934245 | 15/2024 | art. 10 | ✓ | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` |
| 2 | 0.644154089455171 | 15/2024 | art. 6 | — | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` |
| 3 | 0.636407756065924 | 15/2024 | — | — | `efbacaeae8fe7d6a69b00e08569245469ed044e15f94f5e8df2558f6624542b2` |
| 4 | 0.634721958679573 | 15/2024 | art. 6 | — | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` |
| 5 | 0.618670560599565 | 15/2024 | art. 6 | — | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` |
| 6 | 0.618360777078278 | 15/2024 | art. 9 | — | `4f5c0e3c29b7bd4912aba51fbc60d99a914a73fcc794cfe4e1a934fef02f8db2` |
| 7 | 0.61463010092554 | 15/2024 | art. 9 | — | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` |
| 8 | 0.612641330218885 | 15/2024 | art. 9 | — | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` |
| 9 | 0.599625036385089 | 18/2024 | art. 16 | ✓ | `3beea1af959e440193bb2f09e56d08579ca614031e58e96b3f572de88520f9c9` |
| 10 | 0.595744678162773 | 15/2024 | art. 8 | — | `a7139b35e991fb5f396c7e66cfb2cc75fb969f6144ebcac1ae1be25a762b4c37` |
| 11 | 0.59133046543744 | 15/2024 | art. 6 | — | `90249032f0f07d2ad6d9af97f02fdb262f29129abdd703fea1b991e0cb3204bc` |
| 12 | 0.591189681374546 | 15/2024 | art. 13 | — | `e5ecf991fbccf326c209989528f3cb9631fe2c3dcb2b866cbbd8bb6cd704b493` |
| 13 | 0.590969418426006 | 15/2024 | art. 11 | — | `21bdb5d34d06741046a1f1bb2bca964bfc99b267d5e2a07902600aae2926d64d` |
| 14 | 0.588402111750581 | 15/2024 | art. 14 | — | `a517a074159268178c19532721c648e0ee5d5e358c11ce81029f72eed7c60067` |
| 15 | 0.587897664059594 | 15/2024 | art. 17 | — | `1ca693542a98f4051d0d86d321f98933b5c002466ce3836dbb93d1cffb42282d` |
| 16 | 0.587647590870117 | 15/2024 | art. 9 | — | `37ce4b4838dd479c5fa8a296a822c333f5b58dcc5f54903f152c693a241b5f85` |
| 17 | 0.584651113193017 | 15/2024 | art. 22 | — | `7394e6e3850e1f3a7fb02132d4f47a59607d365355de70557a5ac5e80f0251c3` |
| 18 | 0.580350978042233 | 15/2024 | art. 16 | — | `5a02a7a98b6c5529b5047e8450384d2e0bf41e67b467cdcd8e3293898dc87fd1` |
| 19 | 0.579834703709591 | 15/2024 | art. 19 | — | `8fbe9cbcf34797da49fb8ef492fa335cc9960a7390ae2ecd0c3d0f3204d17ae1` |
| 20 | 0.578158959006081 | 18/2024 | art. 15 | — | `4616b080f457adac3b88c69f3eadabe64eb555fe5c160d7ba43cc5744f499841` |

### multi-03

Artigos esperados. Res. 18/2024, art. 9 · Res. 15/2024, art. 9. Embedding reportado de 51 tokens. Latência no cliente de 8,68 s.

| Rank | Score | Resolução | Artigos no chunk | Gold | Chunk |
| ---: | ---: | --- | --- | :---: | --- |
| 1 | 0.64794465869118 | 15/2024 | art. 9 | ✓ | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` |
| 2 | 0.642027854691354 | 15/2024 | art. 9 | ✓ | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` |
| 3 | 0.634594859370907 | 15/2024 | art. 19 | — | `8fbe9cbcf34797da49fb8ef492fa335cc9960a7390ae2ecd0c3d0f3204d17ae1` |
| 4 | 0.631834746746564 | 15/2024 | — | — | `efbacaeae8fe7d6a69b00e08569245469ed044e15f94f5e8df2558f6624542b2` |
| 5 | 0.630401938184058 | 18/2024 | art. 9 | ✓ | `eda6aabe6e395775834ee848f6fd59526ccb7ebb484de43a93ee7ea3a55777c4` |
| 6 | 0.622426033326449 | 15/2024 | art. 6 | — | `68cd10a45d4dcc7ba776830577cab4c5e10a229e8c6659bb1638750e54e85885` |
| 7 | 0.622366964850237 | 15/2024 | art. 6 | — | `123695eca68a3b2c3492b924f3f39d14f5cfc35f029e7d66aae2c5e04eb214aa` |
| 8 | 0.611969623075074 | 15/2024 | art. 10 | — | `c727417e760e568f40e0aa4c57797451c0a6eac55f8ec2b6d2f539eff1d9fe3a` |
| 9 | 0.601464472941312 | 15/2024 | art. 19 | — | `9d52bb7bf50a9fbe2f1050143991fdce2f7e79dac1f7386bced1a01bff0f7385` |
| 10 | 0.597119853420689 | 15/2024 | art. 20 | — | `82f291b519b371e47ede37e3f078314aac03771193034aad94b1071c5c325286` |
| 11 | 0.593615784628767 | 15/2024 | art. 9 | ✓ | `4f5c0e3c29b7bd4912aba51fbc60d99a914a73fcc794cfe4e1a934fef02f8db2` |
| 12 | 0.592593822974991 | 15/2024 | art. 18 | — | `4b11d01e305b4a16fcfb2f0ed116c383d3b4a47416df1c3b80261261d6ed4729` |
| 13 | 0.59145006212881 | 15/2024 | art. 9 | ✓ | `37ce4b4838dd479c5fa8a296a822c333f5b58dcc5f54903f152c693a241b5f85` |
| 14 | 0.590712047910377 | 15/2024 | art. 13 | — | `e5ecf991fbccf326c209989528f3cb9631fe2c3dcb2b866cbbd8bb6cd704b493` |
| 15 | 0.58769807014924 | 15/2024 | art. 11 | — | `21bdb5d34d06741046a1f1bb2bca964bfc99b267d5e2a07902600aae2926d64d` |
| 16 | 0.583507604552526 | 15/2024 | art. 4 | — | `1cae794cfe02f848bc466543c0e878923f0af9f16de572c89e33d7e7a864daa3` |
| 17 | 0.582737019055704 | 15/2024 | art. 7 | — | `57baf57b3810136c035ee2f6990a20a2913f9328e8e7b5105c5fb5e00caf0a08` |
| 18 | 0.577694462140781 | 15/2024 | art. 6 | — | `e6db9e8c08fc27f8d71d8f1a2da95426e2e4336c54efdfc7a22d729e938daacf` |
| 19 | 0.577282524617756 | 15/2024 | art. 8 | — | `a7139b35e991fb5f396c7e66cfb2cc75fb969f6144ebcac1ae1be25a762b4c37` |
| 20 | 0.576210757194764 | 18/2024 | art. 8 | — | `d64c53b9080ec809c4333b31cca2da1a8bd14b1c1ac49982bc2a26973df77764` |

### anpd18-09

Artigos esperados. Nenhum. Embedding reportado de 19 tokens. Latência no cliente de 8,85 s.

| Rank | Score | Resolução | Artigos no chunk | Gold | Chunk |
| ---: | ---: | --- | --- | :---: | --- |
| 1 | 0.296285636994884 | 18/2024 | — | — | `6aff0a8465fc1620821b23e864fe31f3d8bf50123892d1a1df240a8fdabc8b5f` |
| 2 | 0.288296280349281 | 18/2024 | art. 5 | — | `13de8ad1e39bcd95410d66fff67613fa3ec28ad9c536af9b4f8a331ef6ce0a01` |
| 3 | 0.277820712028627 | 18/2024 | — | — | `9bd87d6c8c03dae84faa6abffba46fc59de0e4bd8a5389d7c0ddfa71fd336831` |
| 4 | 0.27496073101339 | 18/2024 | art. 2 | — | `6505a2ee84329e5dca88d3810ef5075ba06dc09f70c2f95aa87a08789bc51233` |
| 5 | 0.266914811379989 | 18/2024 | art. 19 | — | `af56d2f27bb15c8cce22f493160d7295fdff5366d2ce22d442d3d74bc6db94fe` |
| 6 | 0.265254979818294 | 15/2024 | art. 5 | — | `c34e158b2ce4f4a076f04eb4829c66e9fee8edc46ac98c198ef3e2fb1576c696` |
| 7 | 0.261349410009372 | 18/2024 | art. 1 | — | `07be581e1fdb8f7062440e4f3dddb6bb0a700ac494e6283725946164a3bac5be` |
| 8 | 0.260925250434545 | 18/2024 | art. 12 | — | `fe4623e2ee98e95d63cc04bbb4c424dba1a9eb606974ea30ea0ccac22181414a` |
| 9 | 0.260208872854794 | 15/2024 | art. 9 | — | `37ce4b4838dd479c5fa8a296a822c333f5b58dcc5f54903f152c693a241b5f85` |
| 10 | 0.259805245999653 | 18/2024 | art. 11 | — | `2f1f37fb0b45c5575ebb1a6c32763c3f9dcf50de15fe5139b5863f30e06ceb88` |
| 11 | 0.257816706370937 | 15/2024 | art. 9 | — | `4f5c0e3c29b7bd4912aba51fbc60d99a914a73fcc794cfe4e1a934fef02f8db2` |
| 12 | 0.256251640187033 | 18/2024 | art. 9 | — | `eda6aabe6e395775834ee848f6fd59526ccb7ebb484de43a93ee7ea3a55777c4` |
| 13 | 0.255709550329738 | 15/2024 | art. 3 | — | `b0c112487f6854e13ce4b583d4d9d3cbe661830476cf5b59c32bf4e0695918bd` |
| 14 | 0.254927238040687 | 15/2024 | art. 9 | — | `cc271562c88128a374a9005310ff310f18225af48f4ac5842b7ad87d27bfbdda` |
| 15 | 0.253313694573644 | 18/2024 | art. 20 | — | `b914b0aa24e3823b37b7fb691ba6b720fdcb407bce732ca87b4eaac3ce5f7f8f` |
| 16 | 0.252450747514465 | 15/2024 | art. 9 | — | `0aad3a54dd63dc5a9c2a95e180838d1f360b787de24099bb5e6374ff3fba59ba` |
| 17 | 0.246018961621252 | 18/2024 | art. 1 | — | `b11ace9aa8d9859649933322556b88d2afbd00be15b157f96454c197237c4411` |
| 18 | 0.245686005546408 | 15/2024 | art. 3 | — | `15e134b18c83db92a3df73eceffb4cd48a701f645196df267a4a423d33f158e7` |
| 19 | 0.244396744464312 | 18/2024 | art. 7 | — | `1e5adc5bc81786dfd2dde8ed392089f0ec6e414b89b3bb95e9fe2d553ac78d86` |
| 20 | 0.241723165864329 | 18/2024 | art. 17 | — | `475fe70f58bfbe5675ebb3259d1d30ac56a4d73cde10e5e8b3fa5ffeb474a291` |

## Integridade e ledger

As leituras antes e depois da rodada confirmaram 65 vetores distintos no namespace `public` e o mesmo vínculo aos 25 chunks publicados da Res. 18 e aos 40 da Res. 15. Os hashes das versões publicadas, o espaço ativo e a impressão digital dos vetores coincidiram com o Step I. O SHA-256 de IDs, embeddings, metadados e namespaces ordenados por ID foi `e47a5feba573a5773b771df3516c7b490f93c1d2b0c24f1a3e6a5c1f20edaf02`.

O ledger de consultas passou de 51 para 63 tentativas bem-sucedidas, e de 1.391 para 1.809 tokens. As 12 novas tentativas fecharam na tentativa 1 e somaram 418 tokens reportados. Permaneceram dois jobs de ingestão concluídos, com 14.897 tokens, zero reservas abertas e zero tentativas pendentes de reconciliação.

## Recomendação

Validar **K=18** como profundidade de recuperação no próximo experimento. Foi o menor prefixo com todos os 16 pares esperados, por causa do rank 18 de `multi-01`. O corte trouxe 28 chunks com artigo esperado e 170 sem artigo esperado nas 11 perguntas pertinentes, para uma precisão de 14,14%. O conteúdo JSON projetado chegou a **2.823 tokens em média**, com máximo de **3.300**, ante 1.021 e 1.643 em K=5. A validação seguinte deve medir se a seleção preserva as evidências adicionais com esse volume de contexto.
