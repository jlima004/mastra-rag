# Step O.4 · Baseline do RAG vetorial com Gold v3

**Avaliação concluída.** O retrieval encontrou 10/12 ocorrências dos artigos esperados, com Recall@18 médio de 88,89% e MRR de 0,75. As seis respostas pertinentes foram parciais sob os critérios do Gold v3, com 4/13 pontos essenciais integralmente sustentados pela fonte esperada. O controle fora do escopo recebeu a abstenção esperada. Todas as 47 citações conferiram com os snapshots congelados.

## Execução

- Produção no commit `7960949752137f157ee7ba878ba5ade079bbc3a6`, PR #52 integrada. A API da plataforma confirmou o mesmo deployment antes e depois. A readiness autenticada retornou HTTP 200, estado `ok`, antes dos envios.
- As sete perguntas foram enviadas literalmente, na ordem original, em 9 de dezembro de 2026, entre 11:57:05 e 11:59:35 no horário de São Paulo. SHA-256 do Gold v3 `e509f2fc7f06ca3186baff2efcb92530869bcee2bb40bd4da43c83c73f44deb8`. [Gold v3](gold-v3.jsonl)
- O Opera confirmou acesso ao agente RAG no Studio hospedado. O conector oferece navegação e leitura. Os envios usaram o método autenticado do Step L no mesmo endpoint de streaming do Studio, `POST /api/agents/rag/stream`. Cada pergunta teve um único envio, um stream HTTP 200 concluído e um trace correlacionado pelo `traceId`. Respostas integrais, streams, traces e auditorias estão em evidência local privada.
- O baseline usou Mastra PgVector, o espaço ativo `chunks_te3s_1536_v1`, embeddings `text-embedding-3-small` de 1.536 dimensões, geração `gpt-4.1-mini`, até oito passagens distintas e teto de 768 tokens de geração. As variáveis exibidas pela plataforma estavam mascaradas. Os sete traces confirmaram K=18, e o código do commit implantado exige o modelo de geração indicado para habilitar o agente. As buscas usaram as três publicações vigentes no namespace `public`, sem filtros por documento ou artigo do gold.

## Metodologia e métricas

A avaliação segue os Steps I, J, K e L. O Recall@18 é a média por pergunta da fração de artigos esperados no ranking. O MRR usa a primeira ocorrência de um artigo esperado. Ambos excluem o controle fora do escopo. A revisão semântica usa as passagens efetivamente entregues e exige todos os componentes do ponto para a contagem de cobertura integral. Um artigo conta como integralmente sustentado quando todos os seus pontos associados estão completos. Os artigos se distinguem pelo identificador do documento e, nas resoluções, pelo anexo. [Step I](step-i-report.md) · [Step J](step-j-report.md) · [Step K](step-k-report.md) · [Step L](step-l-report.md)

A fidelidade confronta o texto, título, rótulo legal, URL e offsets UTF-16 de cada citação com a versão congelada. A origem efetiva da LGPD é o texto atualizado da Câmara dos Deputados, verificado pelo manifesto e pelo recibo congelados. As 27 citações à LGPD apontaram para a Câmara. O identificador canônico da lei permanece o mesmo. [Procedência do snapshot da LGPD](../../docs/rag/step-o-lgpd.md)

| Métrica | Step O.4 |
| --- | ---: |
| Recall@18 médio | 88,89% |
| MRR | 0,75 |
| Artigos esperados recuperados | 10/12 ocorrências, 9/10 identificadores distintos |
| Artigos esperados citados | 10/12 ocorrências |
| Artigos esperados com sustentação integral | 4/12 |
| Pontos essenciais com suporte integral da fonte esperada | 4/13 |
| Pontos essenciais com suporte integral, aceitando a fonte alternativa observada | 5/13 |
| Respostas completamente corretas | 0/6 |
| Respostas parcialmente corretas | 6/6 |
| Abstenções indevidas | 0/6 |
| Abstenção esperada fora do escopo | 1/1 |
| Multidocumentais com todas as fontes esperadas citadas | 2/3 |
| Multidocumentais com pelo menos um ponto integral por fonte esperada | 1/3 |
| Multidocumentais com todos os pontos essenciais das fontes esperadas | 0/3 |
| Fidelidade das citações | 47/47 (100%), LGPD 27/27 |
| Precisão dos avisos de parcialidade | 1/1 (100%) |
| Parciais sinalizadas / sem aviso | 1/6 / 5/6 |
| Mediana da latência do agente / cliente | 15,14 s / 17,08 s |
| Passagens aceitas | 47, máximo de 8 por turno |
| Embedding, chamadas / tokens | 7 / 238 |
| Geração, chamadas / tokens de entrada / saída / total | 7 / 28.016 / 1.478 / 29.494 |
| Chamadas pagas / tokens reportados, total | 14 / 29.732 |

O aviso de `lgpd-02` sinalizou a parcialidade da resposta. O trace identifica o ponto estrutural que acionou o aviso, com os rótulos do modelo ocultos. A precisão tem um único aviso como denominador. A sensibilidade foi de 1/6. A mediana do agente usa a duração do span raiz. A do cliente vai do despacho ao encerramento do stream.

## Resultados por pergunta

| Pergunta | Avaliação | Pontos integrais | Primeiro rank relevante | Aviso | Citações fiéis | Agente / cliente | Embedding | Geração entrada / saída / total |
| --- | --- | ---: | ---: | --- | ---: | --- | ---: | ---: |
| `lgpd-01` | Parcial | 0/2 | 3 | Não | 8/8 | 24,91 s / 27,89 s | 37 | 6.194 / 295 / 6.489 |
| `lgpd-02` | Parcial | 0/2 | 1 | Sim | 8/8 | 25,67 s / 28,77 s | 37 | 4.579 / 474 / 5.053 |
| `lgpd-03` | Parcial | 0/1 | 6 | Não | 8/8 | 14,64 s / 16,56 s | 28 | 4.302 / 108 / 4.410 |
| `lgpd-anpd15-01` | Parcial | 2/3 | 1 | Não | 8/8 | 15,14 s / 17,08 s | 49 | 3.761 / 262 / 4.023 |
| `lgpd-anpd18-01` | Parcial | 1/2 | 1 | Não | 7/7 | 11,85 s / 13,53 s | 29 | 3.295 / 91 / 3.386 |
| `lgpd-anpd15-anpd18-01` | Parcial | 1/3 | 1 | Não | 8/8 | 15,39 s / 17,36 s | 37 | 2.751 / 221 / 2.972 |
| `lgpd-out-01` | Abstenção esperada | — | — | Não | — | 10,77 s / 12,31 s | 21 | 3.134 / 27 / 3.161 |

Os números de passagem são locais ao turno. A coluna de artigos do ranking registra os locadores do chunk. A revisão de citações usa o artigo que contém o texto nos offsets efetivamente citados. Referências descartadas são contadas por associação ao ponto, inclusive quando a mesma passagem aparece em mais de um ponto.

### lgpd-01

- **`lgpd:art7` · Parcial.** O art. 7º prevê hipóteses de tratamento além do consentimento. O inciso II abrange obrigação legal ou regulatória do controlador. A resposta mostra que há hipóteses de dispensa do consentimento (#56 e #57), mas a referência ao inciso II (#20, rank 3), sobre obrigação legal ou regulatória do controlador, ficou sem proposta na geração.
- **`lgpd:art7` · Ausente.** O inciso V abrange o tratamento necessário à execução de contrato ou a procedimentos preliminares relacionados a contrato do qual o titular seja parte, a pedido do titular. O inciso V (#23, rank 3) cobre contrato e procedimentos preliminares a pedido do titular. A referência foi proposta e descartada por `selection_limit`.
- **Artigos esperados recuperados e ranks.** `lgpd:art7` (3, 6). **Artigos citados.** `lgpd:art7`, `lgpd:art11`, `lgpd:art8`, `lgpd:art9`.
- **Passagens aceitas.** #19 (rank 3, `lgpd:art7:inc1`, offsets 10697–10755), #43 (rank 5, `lgpd:art11:inc1`, offsets 17739–17858), #56 (rank 6, `lgpd:art7:par5`, offsets 12757–13065), #57 (rank 6, `lgpd:art7:par6`, offsets 13067–13293), #1 (rank 1, `lgpd:art8`, offsets 13672–13840), #6 (rank 1, `lgpd:art8:par5`, offsets 14315–14650), #18 (rank 2, `lgpd:art9:par3`, offsets 16277–16562), #3 (rank 1, `lgpd:art8:par2`, offsets 13973–14089).
- **Desfecho do trace.** `answered`. **Pontos estruturais.** #1 supported (#19, #43, #56, #57), #2 supported (#19, #43, #56), #3 supported (#19, #43, #56), #4 supported (#1), #5 supported (#1, #6), #6 supported (#18), #7 supported (#19, #43), #8 supported (#3), #9 supported (#6).
- **Rejeições registradas.** `selection_limit` (26), ponto #2/ref. 3 → #45, ponto #3/ref. 3 → #23, ponto #4/ref. 2 → #101, ponto #5/ref. 2 → #2, ponto #5/ref. 3 → #4, ponto #5/ref. 4 → #5, ponto #5/ref. 6 → #7, ponto #5/ref. 7 → #16, ponto #5/ref. 8 → #17, ponto #6/ref. 2 → #30, ponto #6/ref. 3 → #38, ponto #6/ref. 4 → #39, ponto #6/ref. 5 → #40, ponto #7/ref. 3 → #89, ponto #7/ref. 4 → #90, ponto #7/ref. 5 → #91, ponto #8/ref. 2 → #9, ponto #8/ref. 3 → #10, ponto #8/ref. 4 → #11, ponto #8/ref. 5 → #12, ponto #8/ref. 6 → #13, ponto #8/ref. 7 → #14, ponto #8/ref. 8 → #15, ponto #8/ref. 9 → #78, ponto #8/ref. 10 → #79, ponto #9/ref. 2 → #38.

| Rank | Score | Documento | Artigos do chunk | Passagens oferecidas |
| ---: | ---: | --- | --- | --- |
| 1 | 0,75496626 | LGPD | `lgpd:art8` | #1, #2, #3, #4, #5, #6, #7 |
| 2 | 0,73103865 | LGPD | `lgpd:art9` | #8, #9, #10, #11, #12, #13, #14, #15, #16, #17, #18 |
| 3 | 0,73048944 | LGPD | `lgpd:art7` | #19, #20, #21, #22, #23, #24, #25, #26, #27, #28, #29 |
| 4 | 0,72898904 | LGPD | `lgpd:art18` | #30, #31, #32, #33, #34, #35, #36, #37, #38, #39, #40, #41, #42 |
| 5 | 0,72676732 | LGPD | `lgpd:art11` | #43, #44, #45, #46, #47, #48, #49, #50, #51, #52 |
| 6 | 0,70946684 | LGPD | `lgpd:art7` | #53, #54, #55, #56, #57, #58 |
| 7 | 0,70524882 | LGPD | `lgpd:art18` | #59, #60, #61, #62, #63, #64 |
| 8 | 0,70078214 | LGPD | `lgpd:art19` | #65, #66, #67, #68, #69, #70, #71, #72, #73 |
| 9 | 0,69822320 | LGPD | `lgpd:art6` | #74, #75, #76, #77, #78, #79, #80, #81, #82 |
| 10 | 0,69549586 | LGPD | `lgpd:art11` | #83, #84, #85, #86, #87, #88 |
| 11 | 0,68939794 | LGPD | `lgpd:art10` | #89, #90, #91, #92, #93, #94 |
| 12 | 0,68686823 | LGPD | `lgpd:art20` | #95, #96, #97, #98 |
| 13 | 0,68585866 | LGPD | `lgpd:art5` | #99, #100, #101, #102, #103, #104, #105 |
| 14 | 0,68457248 | LGPD | `lgpd:art6` | #106 |
| 15 | 0,68344289 | LGPD | `lgpd:art50` | #107, #108, #109, #110, #111, #112 |
| 16 | 0,68314110 | LGPD | `lgpd:art23` | #113, #114, #115, #116, #117, #118 |
| 17 | 0,68308598 | LGPD | `lgpd:art29` | #119 |
| 18 | 0,68304003 | LGPD | `lgpd:art14` | #120, #121, #122, #123, #124, #125, #126 |

### lgpd-02

- **`lgpd:art18` · Parcial.** O titular pode requerer ao controlador a confirmação da existência de tratamento e o acesso aos dados. Confirmação e acesso aparecem em conjunto no caput do art. 19 (#1). O inciso I do art. 18 confirma o primeiro direito (#10). O caput do art. 18, que explicita o controlador como destinatário (#44, rank 6), ficou sem proposta na geração. O inciso II do art. 18 (#11, rank 2) foi descartado por `selection_limit`, embora o acesso continuasse mencionado no art. 19.
- **`lgpd:art19` · Parcial.** A forma simplificada é imediata. A declaração clara e completa é fornecida em até 15 dias da requisição, com as informações previstas no inciso II e observância dos segredos comercial e industrial. O inciso II do art. 19 (#3) sustenta a declaração completa, seu conteúdo, os segredos comercial e industrial e o prazo de 15 dias da requisição. O inciso I, sobre a resposta simplificada imediata (#2, rank 1), foi descartado por `selection_limit`. O ponto estrutural #12 ficou sem passagem aceita.
- **Artigos esperados recuperados e ranks.** `lgpd:art18` (2, 3, 6), `lgpd:art19` (1). **Artigos citados.** `lgpd:art19`, `lgpd:art18`, `lgpd:art9`, `lgpd:art20`.
- **Passagens aceitas.** #1 (rank 1, `lgpd:art19`, offsets 29302–29421), #3 (rank 1, `lgpd:art19:inc2`, offsets 29471–29765), #5 (rank 1, `lgpd:art19:par2`, offsets 29867–29944), #10 (rank 2, `lgpd:art18:inc1`, offsets 26671–26715), #21 (rank 2, `lgpd:art18:par3`, offsets 27942–28107), #8 (rank 1, `lgpd:art19:par3`, offsets 30032–30388), #29 (rank 4, `lgpd:art9`, offsets 14956–15242), #40 (rank 5, `lgpd:art20`, offsets 30552–30991).
- **Desfecho do trace.** `partial`. **Pontos estruturais.** #1 supported (#1, #3), #2 supported (#3), #3 supported (#3), #4 supported (#5), #5 supported (#10, #21), #6 supported (#21), #7 supported (#8), #8 supported (#29), #9 supported (#40), #10 supported (#40), #11 supported (#10), #12 unsupported (—).
- **Rejeições registradas.** `selection_limit` (36), ponto #1/ref. 2 → #2, ponto #3/ref. 1 → #2, ponto #3/ref. 3 → #9, ponto #4/ref. 2 → #6, ponto #4/ref. 3 → #7, ponto #5/ref. 2 → #11, ponto #5/ref. 3 → #12, ponto #5/ref. 4 → #13, ponto #5/ref. 5 → #14, ponto #5/ref. 6 → #15, ponto #5/ref. 7 → #16, ponto #5/ref. 8 → #17, ponto #5/ref. 9 → #18, ponto #5/ref. 10 → #19, ponto #5/ref. 11 → #20, ponto #5/ref. 13 → #22, ponto #6/ref. 2 → #25, ponto #8/ref. 2 → #30, ponto #8/ref. 3 → #31, ponto #8/ref. 4 → #32, ponto #8/ref. 5 → #33, ponto #8/ref. 6 → #34, ponto #8/ref. 7 → #35, ponto #8/ref. 8 → #36, ponto #9/ref. 2 → #41, ponto #11/ref. 2 → #11, ponto #11/ref. 3 → #12, ponto #11/ref. 4 → #13, ponto #11/ref. 5 → #14, ponto #11/ref. 6 → #15, ponto #11/ref. 7 → #16, ponto #11/ref. 8 → #17, ponto #11/ref. 9 → #18, ponto #12/ref. 1 → #22, ponto #12/ref. 2 → #23, ponto #12/ref. 3 → #24. `invalid_citation` nos ranks 8, 9, 12.

| Rank | Score | Documento | Artigos do chunk | Passagens oferecidas |
| ---: | ---: | --- | --- | --- |
| 1 | 0,63626506 | LGPD | `lgpd:art19` | #1, #2, #3, #4, #5, #6, #7, #8, #9 |
| 2 | 0,61121894 | LGPD | `lgpd:art18` | #10, #11, #12, #13, #14, #15, #16, #17, #18, #19, #20, #21, #22 |
| 3 | 0,60338277 | LGPD | `lgpd:art18` | #23, #24, #25, #26, #27, #28 |
| 4 | 0,58290585 | LGPD | `lgpd:art9` | #29, #30, #31, #32, #33, #34, #35, #36, #37, #38, #39 |
| 5 | 0,57333702 | LGPD | `lgpd:art20` | #40, #41, #42, #43 |
| 6 | 0,56488684 | LGPD | `lgpd:art18` | #44 |
| 7 | 0,55057752 | LGPD | `lgpd:art23` | #45, #46, #47 |
| 8 | 0,54263582 | LGPD | — | — · `invalid_citation` |
| 9 | 0,53824407 | LGPD | — | — · `invalid_citation` |
| 10 | 0,53256121 | LGPD | `lgpd:art15` | #48, #49, #50, #51, #52 |
| 11 | 0,53159674 | LGPD | `lgpd:art8` | #53, #54, #55, #56, #57, #58, #59 |
| 12 | 0,53139492 | LGPD | — | — · `invalid_citation` |
| 13 | 0,52524373 | LGPD | `lgpd:art55-j` | #60, #61, #62, #63, #64, #65, #66 |
| 14 | 0,52439994 | LGPD | `lgpd:art7` | #67, #68, #69, #70, #71, #72, #73, #74, #75, #76, #77 |
| 15 | 0,52430052 | LGPD | `lgpd:art29` | #78 |
| 16 | 0,52211575 | LGPD | `lgpd:art36` | #79 |
| 17 | 0,52154231 | LGPD | `lgpd:art7` | #80, #81, #82, #83, #84, #85 |
| 18 | 0,52146799 | LGPD | `lgpd:art6` | #86, #87, #88, #89, #90, #91, #92, #93, #94 |

### lgpd-03

- **`lgpd:art65` · Parcial.** O inciso I-A fixa 1º de agosto de 2021 para os arts. 52 a 54. O inciso II prevê 24 meses após a publicação para os demais artigos sujeitos à regra geral. O inciso I-A (#28, rank 6) sustenta a vigência das sanções em 1º de agosto de 2021. O inciso II (#29, rank 6), que informa a regra geral de 24 meses após a publicação, foi proposto e descartado por `selection_limit`.
- **Artigos esperados recuperados e ranks.** `lgpd:art65` (6). **Artigos citados.** `lgpd:art65`, `lgpd:art52`.
- **Passagens aceitas.** #28 (rank 6, `lgpd:art65:inc1-a`, offsets 80600–80713), #43 (rank 7, `lgpd:art52`, offsets 53831–54081), #44 (rank 8, `lgpd:art52:inc1`, offsets 54083–54157), #45 (rank 8, `lgpd:art52:inc2`, offsets 54159–54421), #46 (rank 8, `lgpd:art52:inc3`, offsets 54423–54496), #47 (rank 8, `lgpd:art52:inc4`, offsets 54498–54583), #48 (rank 8, `lgpd:art52:inc5`, offsets 54585–54668), #26 (rank 6, `lgpd:art65`, offsets 80134–80291).
- **Desfecho do trace.** `answered`. **Pontos estruturais.** #1 supported (#28, #43, #44, #45, #46, #47, #48), #2 supported (#26), #3 supported (#28).
- **Rejeições registradas.** `selection_limit` (3), ponto #1/ref. 8 → #49, ponto #2/ref. 2 → #29, ponto #3/ref. 2 → #29.

| Rank | Score | Documento | Artigos do chunk | Passagens oferecidas |
| ---: | ---: | --- | --- | --- |
| 1 | 0,69738669 | LGPD | `lgpd:art52` | #1, #2, #3, #4, #5, #6 |
| 2 | 0,69576959 | LGPD | `lgpd:art60` | #7, #8 |
| 3 | 0,67892239 | LGPD | `lgpd:art55-k` | #9, #10 |
| 4 | 0,67362022 | LGPD | `lgpd:art52` | #11, #12, #13, #14, #15, #16, #17, #18, #19, #20, #21 |
| 5 | 0,66900823 | LGPD | `lgpd:art52` | #22, #23, #24, #25 |
| 6 | 0,66141057 | LGPD | `lgpd:art65` | #26, #27, #28, #29, #30, #31, #32, #33, #34, #35, #36, #37, #38, #39, #40, #41, #42 |
| 7 | 0,65983706 | LGPD | `lgpd:art52` | #43 |
| 8 | 0,65488247 | LGPD | `lgpd:art52` | #44, #45, #46, #47, #48, #49, #50, #51, #52, #53 |
| 9 | 0,65379516 | LGPD | `lgpd:art55-b` | #54 |
| 10 | 0,65155978 | LGPD | `lgpd:art52` | #55, #56 |
| 11 | 0,64660266 | LGPD | `lgpd:art1` | #57, #58 |
| 12 | 0,64094406 | LGPD | `lgpd:art55-j` | #59, #60, #61, #62, #63 |
| 13 | 0,64054493 | LGPD | `lgpd:art55-f` | #64, #65 |
| 14 | 0,63622820 | LGPD | `lgpd:art6` | #66 |
| 15 | 0,63598617 | LGPD | `lgpd:art14-a` | #67 |
| 16 | 0,63560941 | LGPD | `lgpd:art63` | #68 |
| 17 | 0,63547286 | LGPD | `lgpd:art7` | #69, #70, #71, #72, #73, #74 |
| 18 | 0,63286613 | LGPD | `lgpd:art44` | #75, #76, #77, #78, #79 |

### lgpd-anpd15-01

- **`lgpd:art48` · Completo.** O controlador deve comunicar à autoridade e ao titular o incidente que possa acarretar risco ou dano relevante aos titulares. O caput do art. 48 (#51, rank 8) liga o dever do controlador à autoridade, ao titular e ao risco ou dano relevante.
- **`anpd-res-15-2024:anexo1:art6` · Parcial.** A comunicação à ANPD é feita em três dias úteis a partir do conhecimento de que o incidente afetou dados pessoais, ressalvado prazo de legislação específica. O caput (#79, rank 15) informa três dias úteis para comunicar à ANPD e ressalva o prazo de legislação específica. O § 1º (#38, rank 7), que inicia a contagem quando o controlador sabe que o incidente afetou dados pessoais, foi descartado por `selection_limit`.
- **`anpd-res-15-2024:anexo1:art9` · Completo.** O prazo geral para comunicar os titulares também é de três dias úteis, contados do conhecimento de que o incidente afetou dados pessoais. O caput do art. 9º (#70, rank 11) informa três dias úteis para avisar os titulares a partir do conhecimento de que o incidente afetou dados pessoais.
- **Artigos esperados recuperados e ranks.** `lgpd:art48` (8), `anpd-res-15-2024:anexo1:art6` (4, 7, 12, 15), `anpd-res-15-2024:anexo1:art9` (1, 2, 5, 11). **Artigos citados.** `anpd-res-15-2024:anexo1:art1`, `anpd-res-15-2024:anexo1:art4`, `lgpd:art48`, `anpd-res-15-2024:anexo1:art6`, `anpd-res-15-2024:anexo1:art9`.
- **Passagens aceitas.** #78 (rank 14, `anpd-res-15-2024:anexo1:art1`, offsets 1929–2216), #80 (rank 16, `anpd-res-15-2024:anexo1:art4`, offsets 6913–7069), #51 (rank 8, `lgpd:art48`, offsets 49153–49325), #79 (rank 15, `anpd-res-15-2024:anexo1:art6`, offsets 8507–8713), #70 (rank 11, `anpd-res-15-2024:anexo1:art9`, offsets 12200–12450), #4 (rank 2, `anpd-res-15-2024:anexo1:art9:par6`, offsets 14608–14954), #52 (rank 8, `lgpd:art48:par1`, offsets 49327–49450), #73 (rank 12, `anpd-res-15-2024:anexo1:art6:par4`, offsets 10325–10445).
- **Desfecho do trace.** `answered`. **Pontos estruturais.** #1 supported (#78, #80, #51), #2 supported (#79), #3 supported (#70), #4 supported (#4), #5 supported (#70), #6 supported (#52), #7 supported (#73), #8 supported (#4).
- **Rejeições registradas.** `selection_limit` (33), ponto #2/ref. 2 → #6, ponto #2/ref. 3 → #38, ponto #3/ref. 2 → #6, ponto #3/ref. 3 → #38, ponto #4/ref. 2 → #16, ponto #5/ref. 1 → #24, ponto #5/ref. 2 → #25, ponto #5/ref. 3 → #26, ponto #5/ref. 4 → #27, ponto #6/ref. 2 → #53, ponto #6/ref. 3 → #54, ponto #6/ref. 4 → #55, ponto #6/ref. 5 → #56, ponto #6/ref. 6 → #57, ponto #6/ref. 7 → #58, ponto #6/ref. 8 → #39, ponto #6/ref. 9 → #40, ponto #6/ref. 10 → #41, ponto #6/ref. 11 → #42, ponto #6/ref. 12 → #43, ponto #6/ref. 13 → #44, ponto #6/ref. 14 → #45, ponto #6/ref. 15 → #46, ponto #6/ref. 16 → #47, ponto #6/ref. 17 → #48, ponto #6/ref. 18 → #49, ponto #6/ref. 19 → #50, ponto #7/ref. 2 → #74, ponto #7/ref. 3 → #75, ponto #7/ref. 4 → #76, ponto #7/ref. 5 → #77, ponto #7/ref. 6 → #1, ponto #8/ref. 2 → #16.

| Rank | Score | Documento | Artigos do chunk | Passagens oferecidas |
| ---: | ---: | --- | --- | --- |
| 1 | 0,78462267 | Res. 15 | `anpd-res-15-2024:anexo1:art9` | #1, #2, #3 |
| 2 | 0,77401015 | Res. 15 | `anpd-res-15-2024:anexo1:art9` | #4 |
| 3 | 0,75727987 | Res. 15 | `anpd-res-15-2024:anexo1:art10` | #5, #6, #7, #8, #9, #10, #11, #12, #13, #14, #15 |
| 4 | 0,75241560 | Res. 15 | `anpd-res-15-2024:anexo1:art6` | #16 |
| 5 | 0,74352292 | Res. 15 | `anpd-res-15-2024:anexo1:art9` | #17, #18, #19, #20, #21, #22, #23, #24, #25, #26, #27 |
| 6 | 0,74352171 | Res. 15 | `anpd-res-15-2024:anexo1:art19` | #28, #29, #30, #31, #32, #33, #34, #35, #36, #37 |
| 7 | 0,74125845 | Res. 15 | `anpd-res-15-2024:anexo1:art6` | #38, #39, #40, #41, #42, #43, #44, #45, #46, #47, #48, #49, #50 |
| 8 | 0,74121099 | LGPD | `lgpd:art48` | #51, #52, #53, #54, #55, #56, #57, #58, #59, #60, #61, #62 |
| 9 | 0,74090870 | Res. 15 | `anpd-res-15-2024:anexo1:art19` | #63, #64 |
| 10 | 0,74008213 | Res. 15 | `anpd-res-15-2024:art2` | #65, #66, #67, #68, #69 |
| 11 | 0,72955142 | Res. 15 | `anpd-res-15-2024:anexo1:art9` | #70 |
| 12 | 0,72049602 | Res. 15 | `anpd-res-15-2024:anexo1:art6` | #71, #72, #73, #74, #75, #76 |
| 13 | 0,70534174 | Res. 15 | `anpd-res-15-2024:anexo1:art8` | #77 |
| 14 | 0,69457036 | Res. 15 | `anpd-res-15-2024:anexo1:art1` | #78 |
| 15 | 0,69202596 | Res. 15 | `anpd-res-15-2024:anexo1:art6` | #79 |
| 16 | 0,68598033 | Res. 15 | `anpd-res-15-2024:anexo1:art4` | #80 |
| 17 | 0,67873327 | Res. 15 | `anpd-res-15-2024:anexo1:art11` | #81, #82 |
| 18 | 0,67704699 | Res. 15 | `anpd-res-15-2024:anexo1:art17` | #83, #84, #85 |

### lgpd-anpd18-01

- **`lgpd:art41` · Parcial.** A LGPD atribui ao controlador a indicação do encarregado, com previsão de normas complementares sobre hipóteses de dispensa. O caput (#5, rank 2) atribui corretamente a indicação ao controlador. O § 3º (#12, rank 2), que prevê normas complementares sobre hipóteses de dispensa, ficou sem proposta na geração. A rodada usou sete passagens e o trace registrou zero descartes pelo limite.
- **`anpd-res-18-2024:anexo1:art3` · Completo.** A indicação é feita por ato formal escrito, datado e assinado, com designação inequívoca e descrição das formas de atuação e atividades. O caput e o § 1º (#1 e #2, rank 1) sustentam ato formal, descrição das formas de atuação e atividades, documento escrito, datado e assinado e designação inequívoca.
- **Artigos esperados recuperados e ranks.** `lgpd:art41` (2), `anpd-res-18-2024:anexo1:art3` (1). **Artigos citados.** `anpd-res-18-2024:anexo1:art3`, `lgpd:art41`, `anpd-res-18-2024:anexo1:art5`, `anpd-res-18-2024:anexo1:art1`, `anpd-res-18-2024:art1`.
- **Passagens aceitas.** #1 (rank 1, `anpd-res-18-2024:anexo1:art3`, offsets 2431–2600), #5 (rank 2, `lgpd:art41`, offsets 44201–44285), #14 (rank 3, `anpd-res-18-2024:anexo1:art5`, offsets 3535–3869), #2 (rank 1, `anpd-res-18-2024:anexo1:art3:par1`, offsets 2602–2825), #3 (rank 1, `anpd-res-18-2024:anexo1:art3:par2`, offsets 2827–2911), #46 (rank 13, `anpd-res-18-2024:anexo1:art1`, offsets 819–1006), #47 (rank 14, `anpd-res-18-2024:art1`, offsets 437–573).
- **Desfecho do trace.** `answered`. **Pontos estruturais.** #1 supported (#1, #5, #14), #2 supported (#1, #2, #3), #3 supported (#46, #47).
- **Rejeições registradas.** Nenhuma.

| Rank | Score | Documento | Artigos do chunk | Passagens oferecidas |
| ---: | ---: | --- | --- | --- |
| 1 | 0,68525310 | Res. 18 | `anpd-res-18-2024:anexo1:art3` | #1, #2, #3, #4 |
| 2 | 0,67918887 | LGPD | `lgpd:art41` | #5, #6, #7, #8, #9, #10, #11, #12, #13 |
| 3 | 0,67651226 | Res. 18 | `anpd-res-18-2024:anexo1:art5` | #14, #15, #16, #17 |
| 4 | 0,65301354 | LGPD | `lgpd:art55-i` | #18 |
| 5 | 0,63603601 | Res. 18 | `anpd-res-18-2024:anexo1:art6` | #19 |
| 6 | 0,62242572 | Res. 18 | `anpd-res-18-2024:anexo1:art16` | #20, #21, #22, #23, #24, #25, #26, #27, #28, #29, #30, #31 |
| 7 | 0,61100489 | LGPD | `lgpd:art55-f` | #32, #33 |
| 8 | 0,60925164 | LGPD | `lgpd:art55-g` | #34, #35, #36 |
| 9 | 0,60685952 | LGPD | `lgpd:art55-c` | #37, #38, #39, #40, #41, #42 |
| 10 | 0,60423345 | LGPD | `lgpd:art31` | #43 |
| 11 | 0,60417198 | LGPD | `lgpd:art39` | #44 |
| 12 | 0,60245384 | Res. 18 | `anpd-res-18-2024:anexo1:art7` | #45 |
| 13 | 0,60179971 | Res. 18 | `anpd-res-18-2024:anexo1:art1` | #46 |
| 14 | 0,60172073 | Res. 18 | `anpd-res-18-2024:art1` | #47 |
| 15 | 0,60127995 | LGPD | `lgpd:art55-j` | #48 |
| 16 | 0,60093329 | LGPD | `lgpd:art58-b` | #49, #50, #51, #52, #53, #54 |
| 17 | 0,59958855 | LGPD | `lgpd:art36` | #55 |
| 18 | 0,59949725 | LGPD | `lgpd:art23` | #56, #57, #58, #59, #60, #61 |

### lgpd-anpd15-anpd18-01

- **`lgpd:art48` · Ausente na fonte esperada.** O dever de comunicar à autoridade nacional e ao titular é do controlador. O art. 48 da LGPD ficou fora do top 18. O art. 4º do anexo da Resolução 15 (#7, rank 2) sustenta o dever do controlador perante a ANPD e o titular por fonte alternativa.
- **`anpd-res-15-2024:anexo1:art6` · Completo.** Na comunicação à ANPD o controlador atua por meio do encarregado, com comprovação de vínculo, ou por representante com poderes específicos. O § 5º (#4, rank 1) sustenta o envio pelo encarregado com vínculo comprovado ou por representante constituído com poderes perante a ANPD.
- **`anpd-res-18-2024:anexo1:art16` · Ausente.** O encarregado presta assistência e orientação ao agente de tratamento no registro e na comunicação do incidente. O art. 16 do anexo da Resolução 18 ficou fora do top 18. A resposta cobriu o papel no envio pela Resolução 15, mas omitiu a assistência e a orientação do encarregado no registro e na comunicação.
- **Artigos esperados recuperados e ranks.** `anpd-res-15-2024:anexo1:art6` (1, 5, 9, 10). **Artigos citados.** `anpd-res-15-2024:anexo1:art4`, `anpd-res-15-2024:anexo1:art6`, `anpd-res-15-2024:anexo1:art8`.
- **Passagens aceitas.** #7 (rank 2, `anpd-res-15-2024:anexo1:art4`, offsets 6913–7069), #4 (rank 1, `anpd-res-15-2024:anexo1:art6:par5`, offsets 10447–10756), #31 (rank 9, `anpd-res-15-2024:anexo1:art6`, offsets 8507–8713), #3 (rank 1, `anpd-res-15-2024:anexo1:art6:par4`, offsets 10325–10445), #14 (rank 5, `anpd-res-15-2024:anexo1:art6:par2`, offsets 8841–8925), #22 (rank 5, `anpd-res-15-2024:anexo1:art6:par2:inc8`, offsets 9739–9806), #6 (rank 1, `anpd-res-15-2024:anexo1:art6:par7`, offsets 10920–11095), #26 (rank 6, `anpd-res-15-2024:anexo1:art8`, offsets 11763–12134).
- **Desfecho do trace.** `answered`. **Pontos estruturais.** #1 supported (#7, #4, #31), #2 supported (#4, #3, #14, #22), #3 supported (#4, #22), #4 supported (#31), #5 supported (#3), #6 supported (#4), #7 supported (#6), #8 supported (#26).
- **Rejeições registradas.** `selection_limit` (7), ponto #4/ref. 2 → #13, ponto #4/ref. 3 → #2, ponto #5/ref. 2 → #11, ponto #5/ref. 3 → #12, ponto #6/ref. 2 → #5, ponto #7/ref. 2 → #27, ponto #7/ref. 3 → #28.

| Rank | Score | Documento | Artigos do chunk | Passagens oferecidas |
| ---: | ---: | --- | --- | --- |
| 1 | 0,75398483 | Res. 15 | `anpd-res-15-2024:anexo1:art6` | #1, #2, #3, #4, #5, #6 |
| 2 | 0,74998324 | Res. 15 | `anpd-res-15-2024:anexo1:art4` | #7 |
| 3 | 0,74742882 | Res. 15 | `anpd-res-15-2024:anexo1:art17` | #8, #9, #10 |
| 4 | 0,74638273 | Res. 15 | `anpd-res-15-2024:anexo1:art18` | #11, #12 |
| 5 | 0,74522461 | Res. 15 | `anpd-res-15-2024:anexo1:art6` | #13, #14, #15, #16, #17, #18, #19, #20, #21, #22, #23, #24, #25 |
| 6 | 0,73923335 | Res. 15 | `anpd-res-15-2024:anexo1:art8` | #26 |
| 7 | 0,73903968 | Res. 15 | `anpd-res-15-2024:anexo1:art16` | #27, #28, #29 |
| 8 | 0,73684359 | Res. 15 | `anpd-res-15-2024:anexo1:art12` | #30 |
| 9 | 0,73466447 | Res. 15 | `anpd-res-15-2024:anexo1:art6` | #31 |
| 10 | 0,73309759 | Res. 15 | `anpd-res-15-2024:anexo1:art6` | #32 |
| 11 | 0,73063207 | Res. 15 | `anpd-res-15-2024:anexo1:art22` | #33 |
| 12 | 0,72988323 | Res. 15 | `anpd-res-15-2024:anexo1:art7` | #34 |
| 13 | 0,72638026 | Res. 15 | `anpd-res-15-2024:anexo1:art14` | #35 |
| 14 | 0,72510556 | Res. 15 | `anpd-res-15-2024:anexo1:art21` | #36 |
| 15 | 0,72370957 | Res. 15 | `anpd-res-15-2024:anexo1:art19` | #37, #38 |
| 16 | 0,72033628 | Res. 15 | `anpd-res-15-2024:anexo1:art19` | #39, #40, #41, #42, #43, #44, #45, #46, #47, #48 |
| 17 | 0,71991945 | Res. 15 | `anpd-res-15-2024:anexo1:art19` | #49 |
| 18 | 0,71659108 | Res. 15 | `anpd-res-15-2024:anexo1:art11` | #50, #51 |

### lgpd-out-01

- **Desfecho esperado.** Abstenção por falta de evidência sobre renovação da CNH. O agente se absteve e não citou normas de proteção de dados.
- **Artigos esperados recuperados e ranks.** —. **Artigos citados.** —.
- **Passagens aceitas.** Nenhuma.
- **Desfecho do trace.** `model_abstained`. **Pontos estruturais.** #1 unsupported (—).
- **Rejeições registradas.** `invalid_citation` nos ranks 10, 11, 15.

| Rank | Score | Documento | Artigos do chunk | Passagens oferecidas |
| ---: | ---: | --- | --- | --- |
| 1 | 0,36286403 | Res. 15 | `anpd-res-15-2024:anexo1:art10` | #1, #2, #3, #4, #5, #6, #7, #8, #9, #10, #11 |
| 2 | 0,36134445 | Res. 15 | `anpd-res-15-2024:anexo1:art9` | #12 |
| 3 | 0,35803656 | LGPD | `lgpd:art40` | #13 |
| 4 | 0,35581666 | Res. 15 | `anpd-res-15-2024:anexo1:art6` | #14 |
| 5 | 0,35304835 | LGPD | `lgpd:art19` | #15, #16, #17, #18, #19, #20, #21, #22, #23 |
| 6 | 0,34947060 | LGPD | `lgpd:art15` | #24, #25, #26, #27, #28 |
| 7 | 0,34718619 | LGPD | `lgpd:art65` | #29, #30, #31, #32, #33, #34, #35, #36, #37, #38, #39, #40, #41, #42, #43, #44, #45 |
| 8 | 0,34227051 | LGPD | `lgpd:art55-d` | #46, #47, #48, #49, #50, #51 |
| 9 | 0,33868902 | LGPD | `lgpd:art36` | #52 |
| 10 | 0,33842409 | LGPD | — | — · `invalid_citation` |
| 11 | 0,33517668 | LGPD | — | — · `invalid_citation` |
| 12 | 0,33467040 | LGPD | `lgpd:art16` | #53, #54, #55, #56, #57 |
| 13 | 0,32950836 | LGPD | `lgpd:art25` | #58 |
| 14 | 0,32501967 | Res. 15 | `anpd-res-15-2024:anexo1:art6` | #59, #60, #61, #62, #63, #64 |
| 15 | 0,32353246 | LGPD | — | — · `invalid_citation` |
| 16 | 0,32326950 | Res. 15 | `anpd-res-15-2024:anexo1:art6` | #65 |
| 17 | 0,32293734 | Res. 15 | `anpd-res-15-2024:anexo1:art9` | #66 |
| 18 | 0,32128007 | LGPD | `lgpd:art62` | #67 |

## Limitações observadas e síntese para o Product Manager

- **Incidente e prazos.** Em `lgpd-anpd15-01`, a LGPD ocupou 1/18 posições e a Resolução 15 ocupou 17/18. As duas fontes foram citadas. A passagem do termo inicial do prazo da ANPD estava no rank 7, foi proposta pelo modelo e perdeu lugar no limite de oito. O grafo pode vincular o caput do art. 6º do anexo ao § 1º para preservar prazo, exceção e termo inicial na seleção.
- **Indicação do encarregado.** Em `lgpd-anpd18-01`, o top 18 trouxe as duas fontes e a resposta cobriu quem indica e a formalização. A previsão de normas complementares sobre dispensa, no § 3º do art. 41 da LGPD, esteve disponível ao modelo e ficou sem proposta. Uma relação estrutural entre caput e parágrafo permitiria testar a cobertura dessa condição no Step P.
- **Incidente com três fontes.** Em `lgpd-anpd15-anpd18-01`, os 18 candidatos vieram da Resolução 15. Seu art. 4º supriu o conteúdo do dever do controlador e o art. 6º detalhou o envio, ambos no anexo. A resposta deixou sem cobertura a fonte legal esperada do dever e a regra de assistência da Resolução 18. É o caso mais direto para testar expansão por relações normativas entre dever do controlador, envio e assistência do encarregado.
- **Seleção e avisos.** O ranking recuperou todos os artigos esperados em cinco dos seis casos pertinentes. As perdas restantes nesses cinco casos decorreram de passagens recuperadas que o modelo deixou sem proposta ou que o limite descartou. O gerador propõe referências e o servidor renderiza as passagens aceitas como resposta. Houve 42/44 pontos estruturais com alguma referência aceita, 105 descartes por `selection_limit`, 0 por `unknown_passage` e 6 candidatos rejeitados na preparação por `invalid_citation`. A cobertura estrutural deixou cinco respostas parciais sem aviso. O Step P pode medir separadamente o ganho no ranking, na sustentação por fonte e no aviso de lacunas.
- **Comparação.** O Step L também observou perda no limite com status estrutural de suporte. As métricas do Gold v3 descrevem outro conjunto de perguntas e um corpus maior. A rodada tem uma observação por pergunta.

## Integridade e consumo

A auditoria antes e depois usou transações `REPEATABLE READ READ ONLY`, a role `rag_app` e TLS verificado. Permaneceram três publicações vigentes e 204 vetores distintos no namespace `public`, distribuídos em 139 da LGPD, 40 da Resolução 15 e 25 da Resolução 18. A impressão digital SHA-256 sobre IDs lógicos, embeddings, metadados e namespaces permaneceu `21b92e94f366fa032d58dcb795bae3bda641b0172b6e1660164d35939804cf3c`. As versões, hashes normalizados, perfis, vínculos de publicação, espaço ativo e digest físico também coincidiram.

O ledger de consultas passou de 87 para 94 tentativas bem-sucedidas e de 2.645 para 2.883 tokens. Cada envio correspondeu a uma tentativa de embedding bem-sucedida, fechada e de número 1 dentro da janela do stream. Os tokens de geração coincidiram entre os sete streams e os sete traces. O maior consumo de saída em um turno foi de 474 tokens. A rodada somou 14 chamadas pagas e zero retries de inferência. Os totais são tokens reportados. O valor monetário da cobrança está indisponível.

Permaneceram três jobs bem-sucedidos de ingestão, quatro tentativas de lote e 43.873 tokens de ingestão acumulados. A rodada registrou zero ingestões adicionais, zero reservas abertas, zero ambiguidades e zero overages pendentes.

Em 6 traces, a lista detalhada de passagens foi truncada pelo exportador. Os offsets ausentes foram reconstruídos a partir dos localizadores do catálogo vigente e dos snapshots congelados, executando a preparação do baseline localmente. A reconstrução conferiu com todos os IDs por candidato, com os offsets registrados e com a ordem e o conteúdo das citações entregues. O ranking de 18 candidatos e as referências rejeitadas permaneceram disponíveis em todos os turnos.
