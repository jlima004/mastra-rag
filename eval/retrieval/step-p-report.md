# Step P.4 · Avaliação hospedada do GraphRAG com Gold v3

**Síntese para o Product Manager.** O GraphRAG obteve Recall@18 de 88,89%, sustentou 7/13 pontos integralmente e entregou 2/6 respostas pertinentes completas, sendo 0/3 multidocumentais. O baseline vetorial obteve 88,89%, 4/13 e 0/6, respectivamente. O grafo acrescentou 24 chunks ao top 18 ao longo da rodada, dos quais zero foram citados.

## Execução e metodologia

- Produção com `RAG_RETRIEVAL_STRATEGY=graph` no commit `067d7bea11b70b0477090139b242398eaabf3102`, PR #53 integrada. A readiness autenticada retornou HTTP 200 `ok` antes e depois do reinício e no postflight. Os demais parâmetros da plataforma conferiram pelo inventário, com segredos mascarados. Os sete traces confirmaram o modo grafo e K=18. O agente usou `text-embedding-3-small` no espaço ativo e `gpt-4.1-mini` na geração. O commit fixa dois saltos, oito passagens distintas, 768 tokens de saída e zero retries de inferência. [Step P](../../docs/rag/step-p-graphrag.md)
- Os sete envios ocorreram em 13 de dezembro de 2026, das 11:32:14 às 11:34:24 no horário de São Paulo. O Opera abriu o agente autenticado no Studio. O conector oferece navegação e leitura. Os envios usaram o mesmo endpoint autenticado de streaming do Step O.4, um por pergunta, em ordem, usando os três documentos do corpus. O SHA-256 do Gold v3 é `e509f2fc7f06ca3186baff2efcb92530869bcee2bb40bd4da43c83c73f44deb8`. [Gold v3](gold-v3.jsonl)
- O Recall@18 é a média por pergunta da fração de artigos esperados recuperados. O MRR usa o primeiro rank de um artigo esperado. Ambos excluem o controle fora do escopo. O ranking inicial e o final têm denominadores idênticos. A revisão exige todos os componentes do ponto sustentados pelas passagens efetivamente entregues e pela fonte esperada. A fidelidade confere texto, título, rótulo legal, URL e offsets UTF-16 com o snapshot congelado. A origem efetiva da LGPD é a Câmara dos Deputados. A latência do agente usa o span raiz e a do cliente mede o despacho até o fim do stream. As variações usam a mediana em milissegundos antes do arredondamento. [Step O.4](step-o-report.md) · [Procedência da LGPD](../../docs/rag/step-o-lgpd.md)
- Respostas integrais, SSE e traces correlacionados pelo ID do turno permanecem em evidência local privada. Consultas de observabilidade que retornaram HTTP 404 foram repetidas apenas para os mesmos traces. O exportador truncou a lista agregada de passagens nos sete traces. Os eventos em lotes e o catálogo dos snapshots permitiram validar as 686 decisões de passagem.

## Comparação com o baseline vetorial

| Métrica | Vector RAG O.4 | GraphRAG P.4 | Meta |
| --- | --- | --- | --- |
| Recall@18 médio | 88,89% | 88,89% inicial → 88,89% final | 100% |
| MRR | 0,75 | 0,75 inicial → 0,75 final | Medir |
| Ocorrências de artigos esperados recuperadas | 10/12 | 10/12 inicial → 10/12 final | 12/12 |
| Artigos esperados citados | 10/12 | 10/12 | — |
| Artigos esperados com sustentação integral | 4/12 | 6/12 | — |
| Pontos essenciais completos na fonte esperada | 4/13 | 7/13 | ≥ 10/13 |
| Pontos completos aceitando fonte alternativa observada | 5/13 | 8/13 | — |
| Respostas pertinentes completas | 0/6 | 2/6 | ≥ 4/6 |
| Respostas pertinentes parciais | 6/6 | 4/6 | — |
| Abstenções indevidas | 0/6 | 0/6 | — |
| Multidocumentais com todas as fontes esperadas citadas | 2/3 | 2/3 | — |
| Multidocumentais com ao menos um ponto integral por fonte esperada | 1/3 | 1/3 | — |
| Multidocumentais completas | 0/3 | 0/3 | ≥ 2/3 |
| Fidelidade das citações | 47/47 (100%) | 46/46 (100%) | 100% |
| Abstenção esperada fora do escopo | 1/1 | 1/1 | 1/1 |
| Respostas parciais sinalizadas | 1/6 | 0/4 | — |
| Precisão dos avisos de parcialidade | 1/1 | Sem avisos | — |
| Latência mediana no agente | 15,14 s | 14,28 s (-5,73%) | Medir |
| Latência mediana no cliente | 17,08 s | 14,92 s (-12,69%) | Medir |
| Embeddings, chamadas / tokens | 7 / 238 | 7 / 238 | ≤ 7 chamadas |
| Geração, chamadas / tokens entrada / saída / total | 7 / 28.016 / 1.478 / 29.494 | 7 / 31.952 / 1.231 / 33.183 | ≤ 7 chamadas |
| Tokens totais reportados | 29.732 | 33.421 (+12,41%) | Medir |
| Chamadas pagas | 14 | 14 | ≤ 14 |

## Resultados por pergunta

| Pergunta | Desfecho | Pontos | Artigos inicial → final | Primeiro rank inicial → final | Aviso | Citações fiéis | Agente / cliente | Embedding | Geração entrada / saída / total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `lgpd-01` | Completa | 2/2 | 1/1 → 1/1 | 3 → 3 | Não | 8/8 | 21,72 s / 22,59 s | 37 | 6.309 / 308 / 6.617 |
| `lgpd-02` | Parcial | 0/2 | 2/2 → 2/2 | 1 → 1 | Não | 8/8 | 17,19 s / 17,88 s | 37 | 5.486 / 256 / 5.742 |
| `lgpd-03` | Completa | 1/1 | 1/1 → 1/1 | 6 → 6 | Não | 8/8 | 13,03 s / 13,89 s | 28 | 5.030 / 69 / 5.099 |
| `lgpd-anpd15-01` | Parcial | 2/3 | 3/3 → 3/3 | 1 → 1 | Não | 8/8 | 14,28 s / 14,85 s | 49 | 3.761 / 228 / 3.989 |
| `lgpd-anpd18-01` | Parcial | 1/2 | 2/2 → 2/2 | 1 → 1 | Não | 6/6 | 12,37 s / 12,95 s | 29 | 3.656 / 59 / 3.715 |
| `lgpd-anpd15-anpd18-01` | Parcial | 1/3 | 1/3 → 1/3 | 1 → 1 | Não | 8/8 | 15,39 s / 16,06 s | 37 | 3.005 / 276 / 3.281 |
| `lgpd-out-01` | Abstenção esperada | — | — | — | Não | — | 14,21 s / 14,92 s | 21 | 4.705 / 35 / 4.740 |

O servidor aceitou 46 passagens, 0 delas de chunks acrescentados pela expansão. O limite de oito descartou 75 associações entre pontos e referências. A preparação rejeitou 2 candidatos por `invalid_citation`. Os IDs de passagem e as referências V, F, E e X abaixo são locais a cada turno. V e F indicam as posições inicial e final, E identifica arestas e X identifica chunks que apareceram só na expansão.

### lgpd-01

- **Artigos esperados no ranking.** `lgpd:art7` (3, 6) no ranking inicial e `lgpd:art7` (3, 6) no final. A resposta citou `lgpd:art7`, `lgpd:art8`, `lgpd:art9`.
- **Expansão e combinação.** Quatro chunks entraram, todos fora dos dois pontos essenciais. O art. 16 do Anexo da Resolução 18 (F17) trata das atribuições do encarregado. Os incisos II e V já estavam em V3 e foram citados a partir de F3.
- **Seleção.** Desfecho estrutural `answered`. A ordem das passagens aceitas foi #1, #5, #6, #20, #23, #56, #8, #3.
- **`lgpd:art7` · Integral.** A passagem #20 cobre a hipótese de tratamento para cumprir obrigação legal ou regulatória. A #56 explicita que a lei prevê hipóteses de dispensa do consentimento.
- **`lgpd:art7` · Integral.** A passagem #23 cobre a execução de contrato e os procedimentos preliminares a pedido do titular que é parte no contrato.

<details>
<summary>Rankings, caminhos e decisões de passagem</summary>

| Rank | Score inicial | Artigos iniciais | Score final | Artigos finais | Procedência final | Passagens oferecidas |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 0,75496626 | LGPD · `lgpd:art8` | 0,75496626 | LGPD · `lgpd:art8` | V1 | #1, #2, #3, #4, #5, #6, #7 |
| 2 | 0,73103865 | LGPD · `lgpd:art9` | 0,73103865 | LGPD · `lgpd:art9` | V2 | #8, #9, #10, #11, #12, #13, #14, #15, #16, #17, #18 |
| 3 | 0,73048944 | LGPD · `lgpd:art7` | 0,73048944 | LGPD · `lgpd:art7` | V3 | #19, #20, #21, #22, #23, #24, #25, #26, #27, #28, #29 |
| 4 | 0,72898904 | LGPD · `lgpd:art18` | 0,72898904 | LGPD · `lgpd:art18` | V4 | #30, #31, #32, #33, #34, #35, #36, #37, #38, #39, #40, #41, #42 |
| 5 | 0,72676732 | LGPD · `lgpd:art11` | 0,72676732 | LGPD · `lgpd:art11` | V5 | #43, #44, #45, #46, #47, #48, #49, #50, #51, #52 |
| 6 | 0,70946684 | LGPD · `lgpd:art7` | 0,70946684 | LGPD · `lgpd:art7` | V6 | #53, #54, #55, #56, #57, #58 |
| 7 | 0,70524882 | LGPD · `lgpd:art18` | 0,70524882 | LGPD · `lgpd:art18` | V7 | #59, #60, #61, #62, #63, #64 |
| 8 | 0,70078214 | LGPD · `lgpd:art19` | 0,70078214 | LGPD · `lgpd:art19` | V8 | #65, #66, #67, #68, #69, #70, #71, #72, #73 |
| 9 | 0,69822320 | LGPD · `lgpd:art6` | 0,69822320 | LGPD · `lgpd:art6` | V9 | #74, #75, #76, #77, #78, #79, #80, #81, #82 |
| 10 | 0,69549586 | LGPD · `lgpd:art11` | 0,69549586 | LGPD · `lgpd:art11` | V10 | #83, #84, #85, #86, #87, #88 |
| 11 | 0,68939794 | LGPD · `lgpd:art10` | 0,68939794 | LGPD · `lgpd:art10` | V11 | #89, #90, #91, #92, #93, #94 |
| 12 | 0,68686823 | LGPD · `lgpd:art20` | 0,68686823 | LGPD · `lgpd:art20` | V12 | #95, #96, #97, #98 |
| 13 | 0,68585866 | LGPD · `lgpd:art5` | 0,68457248 | LGPD · `lgpd:art6` | V14 | #99 |
| 14 | 0,68457248 | LGPD · `lgpd:art6` | 0,67997034 | LGPD · `lgpd:art5` | Grafo | #100, #101, #102, #103, #104, #105, #106, #107, #108 |
| 15 | 0,68344289 | LGPD · `lgpd:art50` | 0,66873834 | LGPD · `lgpd:art50` | Grafo | #109, #110, #111, #112, #113, #114, #115 |
| 16 | 0,68314110 | LGPD · `lgpd:art23` | 0,64399045 | LGPD · `lgpd:art15` | Grafo | #116, #117, #118, #119, #120 |
| 17 | 0,68308598 | LGPD · `lgpd:art29` | 0,59190973 | Res. 18 · `anpd-res-18-2024:anexo1:art16` | Grafo | #121, #122, #123, #124, #125, #126, #127, #128, #129, #130, #131, #132 |
| 18 | 0,68304003 | LGPD · `lgpd:art14` | 0,68585866 | LGPD · `lgpd:art5` | V13 | #133, #134, #135, #136, #137, #138, #139 |

**Sementes.** `lgpd:art8` (V1), `lgpd:art8:par1` (V1), `lgpd:art8:par2` (V1), `lgpd:art8:par3` (V1), `lgpd:art9` (V2), `lgpd:art9:inc1` (V2), `lgpd:art9:inc2` (V2), `lgpd:art9:inc3` (V2), `lgpd:art7` (V3), `lgpd:art7:inc1` (V3), `lgpd:art7:inc10` (V3), `lgpd:art7:inc2` (V3), `lgpd:art18` (V4), `lgpd:art18:inc1` (V4), `lgpd:art18:inc2` (V4), `lgpd:art18:inc3` (V4), `lgpd:art11` (V5), `lgpd:art19` (V8), `lgpd:art6` (V9), `lgpd:art10` (V11), `lgpd:art20` (V12), `lgpd:art5` (V13), `lgpd:art50` (V15), `lgpd:art23` (V16).

| Aresta | Salto | Origem da caminhada | Destino da caminhada | Relação / sentido | Caminho |
| --- | --- | --- | --- | --- | --- |
| E1 | 1 | `lgpd:art8` | `lgpd:art8:par5` | contenção / direto | E1 |
| E2 | 1 | `lgpd:art9` | `lgpd:art9:inc5` | contenção / direto | E2 |
| E3 | 1 | `lgpd:art7` | `lgpd:art7:inc5` | contenção / direto | E3 |
| E4 | 1 | `lgpd:art7:inc1` | `lgpd:art7:par5` | remissão / inverso | E4 |
| E5 | 1 | `lgpd:art18` | `lgpd:art18:par8` | contenção / direto | E5 |
| E6 | 1 | `lgpd:art11` | `lgpd:art11:inc1` | contenção / direto | E6 |
| E7 | 1 | `lgpd:art19` | `lgpd:art19:inc2` | contenção / direto | E7 |
| E8 | 1 | `lgpd:art6` | `lgpd:art6:inc1` | contenção / direto | E8 |
| E9 | 1 | `lgpd:art10` | `lgpd:art10:par1` | contenção / direto | E9 |
| E10 | 1 | `lgpd:art20` | `lgpd:art20:par1` | contenção / direto | E10 |
| E11 | 1 | `lgpd:art5` | `lgpd:art5:inc8` | contenção / direto | E11 |
| E12 | 1 | `lgpd:art50` | `anpd-res-18-2024:anexo1:art16:inc9` | remissão / inverso | E12 |
| E13 | 1 | `lgpd:art23` | `anpd-res-15-2024:anexo1:art10:par2` | remissão / inverso | E13 |
| E14 | 1 | `lgpd:art8` | `lgpd:art8:par6` | contenção / direto | E14 |
| E15 | 1 | `lgpd:art9` | `lgpd:art9:inc7` | contenção / direto | E15 |
| E16 | 1 | `lgpd:art7` | `lgpd:art7:par6` | contenção / direto | E16 |
| E17 | 1 | `lgpd:art18` | `lgpd:art18:inc5` | contenção / direto | E17 |
| E18 | 1 | `lgpd:art11` | `lgpd:art11:par3` | contenção / direto | E18 |
| E19 | 1 | `lgpd:art19` | `lgpd:art19:par3` | contenção / direto | E19 |
| E20 | 1 | `lgpd:art6` | `lgpd:art6:inc10` | contenção / direto | E20 |
| E21 | 1 | `lgpd:art10` | `lgpd:art10:inc2` | contenção / direto | E21 |
| E22 | 1 | `lgpd:art20` | `lgpd:art20:par2` | contenção / direto | E22 |
| E23 | 1 | `lgpd:art5` | `lgpd:art5:inc3` | contenção / direto | E23 |
| E24 | 1 | `lgpd:art50` | `lgpd:art50:par3` | contenção / direto | E24 |
| E25 | 2 | `lgpd:art8:par5` | `lgpd:art18:inc6` | remissão / direto | E1 → E25 |
| E26 | 2 | `lgpd:art18:par8` | `lgpd:art18:par1` | remissão / direto | E5 → E26 |
| E27 | 2 | `anpd-res-18-2024:anexo1:art16:inc9` | `anpd-res-18-2024:anexo1:art16` | contenção / inverso | E12 → E27 |
| E28 | 2 | `anpd-res-15-2024:anexo1:art10:par2` | `anpd-res-15-2024:anexo1:art10` | contenção / inverso | E13 → E28 |
| E29 | 2 | `lgpd:art18:inc5` | `lgpd:art18:par7` | remissão / inverso | E17 → E29 |
| E30 | 2 | `lgpd:art8:par5` | `lgpd:art15:inc3` | remissão / inverso | E1 → E30 |
| E31 | 2 | `lgpd:art8:par5` | `lgpd:art18:inc9` | remissão / inverso | E1 → E31 |

O score com bônus está na mesma ordem dos caminhos registrados para cada chunk.

| Chunk visitado | Artigos | Score cosseno | Score com bônus | Caminhos e decisões |
| --- | --- | --- | --- | --- |
| V1 | `lgpd:art8` | 0,75496626 | 0,81496626<br>0,81496626 | E14 · sobreposição<br>E1 · sobreposição |
| V6 | `lgpd:art7` | 0,70946684 | 0,80946684<br>0,76946684 | E4 · sobreposição<br>E16 · sobreposição |
| V2 | `lgpd:art9` | 0,73103865 | 0,79103865<br>0,79103865 | E2 · sobreposição<br>E15 · sobreposição |
| V3 | `lgpd:art7` | 0,73048944 | 0,79048944 | E3 · sobreposição |
| V4 | `lgpd:art18` | 0,72898904 | 0,78898904<br>0,77898904<br>0,77898904<br>0,77898904 | E17 · sobreposição<br>E5 → E26 · sobreposição<br>E1 → E31 · sobreposição<br>E1 → E25 · sobreposição |
| V5 | `lgpd:art11` | 0,72676732 | 0,78676732 | E6 · sobreposição |
| V7 | `lgpd:art18` | 0,70524882 | 0,76524882<br>0,75524882 | E5 · sobreposição<br>E17 → E29 · sobreposição |
| V8 | `lgpd:art19` | 0,70078214 | 0,76078214<br>0,76078214 | E19 · sobreposição<br>E7 · sobreposição |
| V9 | `lgpd:art6` | 0,69822320 | 0,75822320 | E8 · sobreposição |
| V10 | `lgpd:art11` | 0,69549586 | 0,75549586 | E18 · sobreposição |
| V11 | `lgpd:art10` | 0,68939794 | 0,74939794<br>0,74939794 | E21 · sobreposição<br>E9 · sobreposição |
| V12 | `lgpd:art20` | 0,68686823 | 0,74686823<br>0,74686823 | E10 · sobreposição<br>E22 · sobreposição |
| V14 | `lgpd:art6` | 0,68457248 | 0,74457248 | E20 · sobreposição |
| F14 | `lgpd:art5` | 0,67997034 | 0,73997034<br>0,73997034 | E23 · incluído<br>E11 · sobreposição |
| F15 | `lgpd:art50` | 0,66873834 | 0,72873834 | E24 · incluído |
| F16 | `lgpd:art15` | 0,64399045 | 0,69399045 | E1 → E30 · incluído |
| F17 | `anpd-res-18-2024:anexo1:art16` | 0,59190973 | 0,69190973<br>0,62190973 | E12 · incluído<br>E12 → E27 · sobreposição |
| X18 | `anpd-res-15-2024:anexo1:art10` | 0,47862745 | 0,57862745<br>0,50862745 | E13 · piso de similaridade<br>E13 → E28 · piso de similaridade |

**Passagens aceitas.** #1 (F1, `lgpd:art8`, offsets 13672–13840), #5 (F1, `lgpd:art8:par4`, offsets 14170–14313), #6 (F1, `lgpd:art8:par5`, offsets 14315–14650), #20 (F3, `lgpd:art7:inc2`, offsets 10757–10832), #23 (F3, `lgpd:art7:inc5`, offsets 11238–11405), #56 (F6, `lgpd:art7:par5`, offsets 12757–13065), #8 (F2, `lgpd:art9`, offsets 14956–15242), #3 (F1, `lgpd:art8:par2`, offsets 13973–14089).

**Referências rejeitadas por associação a ponto.** ponto 2/ref. 3 → #44 (`selection_limit`), ponto 2/ref. 4 → #45 (`selection_limit`), ponto 3/ref. 2 → #44 (`selection_limit`), ponto 3/ref. 3 → #45 (`selection_limit`), ponto 5/ref. 2 → #57 (`selection_limit`), ponto 6/ref. 3 → #16 (`selection_limit`), ponto 6/ref. 4 → #17 (`selection_limit`), ponto 6/ref. 5 → #19 (`selection_limit`), ponto 7/ref. 2 → #18 (`selection_limit`), ponto 7/ref. 3 → #30 (`selection_limit`), ponto 7/ref. 4 → #37 (`selection_limit`).

**Passagens oferecidas e recusadas.** `not_proposed` (122) #2, #4, #7, #9, #10, #11, #12, #13, #14, #15, #21, #22, #24, #25, #26, #27, #28, #29, #31, #32, #33, #34, #35, #36, #38, #39, #40, #41, #42, #43, #46, #47, #48, #49, #50, #51, #52, #53, #54, #55, #58, #59, #60, #61, #62, #63, #64, #65, #66, #67, #68, #69, #70, #71, #72, #73, #74, #75, #76, #77, #78, #79, #80, #81, #82, #83, #84, #85, #86, #87, #88, #89, #90, #91, #92, #93, #94, #95, #96, #97, #98, #99, #100, #101, #102, #103, #104, #105, #106, #107, #108, #109, #110, #111, #112, #113, #114, #115, #116, #117, #118, #119, #120, #121, #122, #123, #124, #125, #126, #127, #128, #129, #130, #131, #132, #133, #134, #135, #136, #137, #138, #139 · `selection_limit` (9) #16, #17, #18, #19, #30, #37, #44, #45, #57.

</details>

### lgpd-02

- **Artigos esperados no ranking.** `lgpd:art18` (2, 3, 6), `lgpd:art19` (1) no ranking inicial e `lgpd:art18` (2, 3, 6), `lgpd:art19` (1) no final. A resposta citou `lgpd:art18`, `lgpd:art19`, `lgpd:art9`.
- **Expansão e combinação.** Cinco chunks entraram. Entre eles, F17 trata do registro de incidentes e F18, de transferência internacional. Os dois fragmentos essenciais ficaram disponíveis nos dois primeiros ranks e perderam a seleção de passagens.
- **Seleção.** Desfecho estrutural `answered`. A ordem das passagens aceitas foi #1, #10, #3, #25, #6, #29, #21, #19.
- **`lgpd:art18` · Parcial.** A confirmação está no inciso I do art. 18 (#10). O inciso II sobre acesso (#11, F2) foi proposto e excluído por `selection_limit`. A menção ao acesso no art. 19 (#1) e a citação geral do art. 9º (#29) deixam incompleto o ponto na fonte esperada.
- **`lgpd:art19` · Parcial.** A declaração completa e os seus requisitos estão na passagem #3. A resposta simplificada imediata (#2, F1) foi proposta e excluída por `selection_limit`.

<details>
<summary>Rankings, caminhos e decisões de passagem</summary>

| Rank | Score inicial | Artigos iniciais | Score final | Artigos finais | Procedência final | Passagens oferecidas |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 0,63621002 | LGPD · `lgpd:art19` | 0,63621002 | LGPD · `lgpd:art19` | V1 | #1, #2, #3, #4, #5, #6, #7, #8, #9 |
| 2 | 0,61117343 | LGPD · `lgpd:art18` | 0,61117343 | LGPD · `lgpd:art18` | V2 | #10, #11, #12, #13, #14, #15, #16, #17, #18, #19, #20, #21, #22 |
| 3 | 0,60333832 | LGPD · `lgpd:art18` | 0,60333832 | LGPD · `lgpd:art18` | V3 | #23, #24, #25, #26, #27, #28 |
| 4 | 0,58287403 | LGPD · `lgpd:art9` | 0,58287403 | LGPD · `lgpd:art9` | V4 | #29, #30, #31, #32, #33, #34, #35, #36, #37, #38, #39 |
| 5 | 0,57332049 | LGPD · `lgpd:art20` | 0,57332049 | LGPD · `lgpd:art20` | V5 | #40, #41, #42, #43 |
| 6 | 0,56485425 | LGPD · `lgpd:art18` | 0,56485425 | LGPD · `lgpd:art18` | V6 | #44 |
| 7 | 0,55052993 | LGPD · `lgpd:art23` | 0,55052993 | LGPD · `lgpd:art23` | V7 | #45, #46, #47 |
| 8 | 0,54262999 | LGPD · — | 0,54262999 | LGPD · — | V8 | `invalid_citation` |
| 9 | 0,53823415 | LGPD · — | 0,52435983 | LGPD · `lgpd:art7` | V14 | #48, #49, #50, #51, #52, #53, #54, #55, #56, #57, #58 |
| 10 | 0,53251750 | LGPD · `lgpd:art15` | 0,53251750 | LGPD · `lgpd:art15` | V10 | #59, #60, #61, #62, #63 |
| 11 | 0,53155366 | LGPD · `lgpd:art8` | 0,53155366 | LGPD · `lgpd:art8` | V11 | #64, #65, #66, #67, #68, #69, #70 |
| 12 | 0,53139102 | LGPD · — | 0,52150229 | LGPD · `lgpd:art7` | V17 | #71, #72, #73, #74, #75, #76 |
| 13 | 0,52521207 | LGPD · `lgpd:art55-j` | 0,52143212 | LGPD · `lgpd:art6` | V18 | #77, #78, #79, #80, #81, #82, #83, #84, #85 |
| 14 | 0,52435983 | LGPD · `lgpd:art7` | 0,52126748 | LGPD · `lgpd:art55-j` | Grafo | #86, #87, #88, #89, #90, #91, #92 |
| 15 | 0,52427459 | LGPD · `lgpd:art29` | 0,52071685 | LGPD · `lgpd:art23` | Grafo | #93, #94, #95, #96, #97, #98 |
| 16 | 0,52211241 | LGPD · `lgpd:art36` | 0,51898402 | LGPD · `lgpd:art6` | Grafo | #99 |
| 17 | 0,52150229 | LGPD · `lgpd:art7` | 0,47325381 | Res. 15 · `anpd-res-15-2024:anexo1:art10` | Grafo | #100, #101, #102, #103, #104, #105, #106, #107, #108, #109, #110 |
| 18 | 0,52143212 | LGPD · `lgpd:art6` | 0,46053997 | LGPD · `lgpd:art33` | Grafo | #111, #112, #113, #114, #115, #116, #117, #118, #119, #120, #121, #122, #123 |

**Sementes.** `lgpd:art19` (V1), `lgpd:art19:inc1` (V1), `lgpd:art19:inc2` (V1), `lgpd:art19:par1` (V1), `lgpd:art18` (V2), `lgpd:art18:inc1` (V2), `lgpd:art18:inc2` (V2), `lgpd:art18:inc3` (V2), `lgpd:art18:par4:inc1` (V3), `lgpd:art18:par4:inc2` (V3), `lgpd:art18:par5` (V3), `lgpd:art9` (V4), `lgpd:art9:inc1` (V4), `lgpd:art9:inc2` (V4), `lgpd:art9:inc3` (V4), `lgpd:art20` (V5), `lgpd:art23` (V7), `lgpd:art15` (V10), `lgpd:art8` (V11), `lgpd:art55-j` (V13), `lgpd:art7` (V14), `lgpd:art29` (V15), `lgpd:art36` (V16), `lgpd:art6` (V18).

| Aresta | Salto | Origem da caminhada | Destino da caminhada | Relação / sentido | Caminho |
| --- | --- | --- | --- | --- | --- |
| E1 | 1 | `lgpd:art19` | `lgpd:art19:par3` | contenção / direto | E1 |
| E2 | 1 | `lgpd:art18` | `lgpd:art18:par8` | contenção / direto | E2 |
| E3 | 1 | `lgpd:art18:par4:inc1` | `lgpd:art18:par4` | contenção / inverso | E3 |
| E4 | 1 | `lgpd:art18:par5` | `lgpd:art18:par3` | remissão / direto | E4 |
| E5 | 1 | `lgpd:art9` | `lgpd:art9:inc5` | contenção / direto | E5 |
| E6 | 1 | `lgpd:art20` | `lgpd:art20:par1` | contenção / direto | E6 |
| E7 | 1 | `lgpd:art23` | `anpd-res-15-2024:anexo1:art10:par2` | remissão / inverso | E7 |
| E8 | 1 | `lgpd:art15` | `lgpd:art15:inc3` | contenção / direto | E8 |
| E9 | 1 | `lgpd:art8` | `lgpd:art7:inc1` | remissão / direto | E9 |
| E10 | 1 | `lgpd:art55-j` | `lgpd:art55-j:inc18` | contenção / direto | E10 |
| E11 | 1 | `lgpd:art7` | `lgpd:art7:inc5` | contenção / direto | E11 |
| E12 | 1 | `lgpd:art36` | `lgpd:art33:inc2` | remissão / direto | E12 |
| E13 | 1 | `lgpd:art6` | `lgpd:art6:inc1` | contenção / direto | E13 |
| E14 | 1 | `lgpd:art19` | `lgpd:art19:par2` | contenção / direto | E14 |
| E15 | 1 | `lgpd:art18` | `lgpd:art18:inc5` | contenção / direto | E15 |
| E16 | 1 | `lgpd:art9` | `lgpd:art9:inc7` | contenção / direto | E16 |
| E17 | 1 | `lgpd:art20` | `lgpd:art20:par2` | contenção / direto | E17 |
| E18 | 1 | `lgpd:art23` | `lgpd:art23:inc1` | contenção / direto | E18 |
| E19 | 1 | `lgpd:art15` | `lgpd:art15:inc2` | contenção / direto | E19 |
| E20 | 1 | `lgpd:art8` | `lgpd:art8:par5` | contenção / direto | E20 |
| E21 | 1 | `lgpd:art55-j` | `lgpd:art55-j:inc7` | contenção / direto | E21 |
| E22 | 1 | `lgpd:art7` | `lgpd:art7:par6` | contenção / direto | E22 |
| E23 | 1 | `lgpd:art6` | `lgpd:art6:inc10` | contenção / direto | E23 |
| E24 | 1 | `lgpd:art19` | `lgpd:art19:par4` | contenção / direto | E24 |
| E25 | 2 | `lgpd:art18:par8` | `lgpd:art18:par1` | remissão / direto | E2 → E25 |
| E26 | 2 | `anpd-res-15-2024:anexo1:art10:par2` | `anpd-res-15-2024:anexo1:art10` | contenção / inverso | E7 → E26 |
| E27 | 2 | `lgpd:art7:inc1` | `lgpd:art7:par5` | remissão / inverso | E9 → E27 |
| E28 | 2 | `lgpd:art33:inc2` | `lgpd:art33` | contenção / inverso | E12 → E28 |
| E29 | 2 | `lgpd:art19:par2` | `lgpd:art19:par2:inc1` | contenção / direto | E14 → E29 |
| E30 | 2 | `lgpd:art18:inc5` | `lgpd:art18:par7` | remissão / inverso | E15 → E30 |
| E31 | 2 | `lgpd:art23:inc1` | `lgpd:art33:inc7` | remissão / inverso | E18 → E31 |
| E32 | 2 | `lgpd:art8:par5` | `lgpd:art18:inc6` | remissão / direto | E20 → E32 |
| E33 | 2 | `lgpd:art33:inc2` | `lgpd:art33:inc2:alid` | contenção / direto | E12 → E33 |
| E34 | 2 | `lgpd:art19:par2` | `lgpd:art19:par2:inc2` | contenção / direto | E14 → E34 |
| E35 | 2 | `lgpd:art23:inc1` | `lgpd:art11:par2` | remissão / inverso | E18 → E35 |
| E36 | 2 | `lgpd:art8:par5` | `lgpd:art18:inc9` | remissão / inverso | E20 → E36 |
| E37 | 2 | `lgpd:art33:inc2` | `lgpd:art33:inc2:alib` | contenção / direto | E12 → E37 |
| E38 | 2 | `lgpd:art23:inc1` | `lgpd:art27:inc2` | remissão / inverso | E18 → E38 |
| E39 | 2 | `lgpd:art33:inc2` | `lgpd:art33:inc2:alia` | contenção / direto | E12 → E39 |

O score com bônus está na mesma ordem dos caminhos registrados para cada chunk.

| Chunk visitado | Artigos | Score cosseno | Score com bônus | Caminhos e decisões |
| --- | --- | --- | --- | --- |
| V2 | `lgpd:art18` | 0,61117343 | 0,71117343<br>0,67117343<br>0,67117343<br>0,66117343<br>0,66117343<br>0,66117343 | E4 · sobreposição<br>E3 · sobreposição<br>E15 · sobreposição<br>E2 → E25 · sobreposição<br>E20 → E36 · sobreposição<br>E20 → E32 · sobreposição |
| V1 | `lgpd:art19` | 0,63621002 | 0,69621002<br>0,69621002<br>0,69621002<br>0,66621002<br>0,66621002 | E1 · sobreposição<br>E24 · sobreposição<br>E14 · sobreposição<br>E14 → E34 · sobreposição<br>E14 → E29 · sobreposição |
| V3 | `lgpd:art18` | 0,60333832 | 0,66333832<br>0,65333832 | E2 · sobreposição<br>E15 → E30 · sobreposição |
| V4 | `lgpd:art9` | 0,58287403 | 0,64287403<br>0,64287403 | E5 · sobreposição<br>E16 · sobreposição |
| V5 | `lgpd:art20` | 0,57332049 | 0,63332049<br>0,63332049 | E6 · sobreposição<br>E17 · sobreposição |
| V14 | `lgpd:art7` | 0,52435983 | 0,62435983<br>0,58435983 | E9 · sobreposição<br>E11 · sobreposição |
| V10 | `lgpd:art15` | 0,53251750 | 0,59251750<br>0,59251750 | E8 · sobreposição<br>E19 · sobreposição |
| V11 | `lgpd:art8` | 0,53155366 | 0,59155366 | E20 · sobreposição |
| V17 | `lgpd:art7` | 0,52150229 | 0,58150229<br>0,57150229 | E22 · sobreposição<br>E9 → E27 · sobreposição |
| V18 | `lgpd:art6` | 0,52143212 | 0,58143212 | E13 · sobreposição |
| F14 | `lgpd:art55-j` | 0,52126748 | 0,58126748 | E10 · incluído |
| F15 | `lgpd:art23` | 0,52071685 | 0,58071685 | E18 · incluído |
| F16 | `lgpd:art6` | 0,51898402 | 0,57898402 | E23 · incluído |
| F17 | `anpd-res-15-2024:anexo1:art10` | 0,47325381 | 0,57325381<br>0,50325381 | E7 · incluído<br>E7 → E26 · sobreposição |
| F18 | `lgpd:art33` | 0,46053997 | 0,56053997<br>0,51053997<br>0,49053997<br>0,49053997<br>0,49053997<br>0,49053997 | E12 · incluído<br>E18 → E31 · sobreposição<br>E12 → E28 · sobreposição<br>E12 → E33 · sobreposição<br>E12 → E37 · sobreposição<br>E12 → E39 · sobreposição |
| X16 | `lgpd:art11` | 0,49256289 | 0,54256289 | E18 → E35 · limite de candidatos |
| X17 | `lgpd:art55-j` | 0,47475712 | 0,53475712 | E21 · limite de candidatos |
| X18 | `lgpd:art27` | 0,47841354 | 0,52841354 | E18 → E38 · limite de candidatos |
| X19 | `lgpd:art33` | 0,45967913 | 0,48967913 | E12 → E28 · limite de candidatos |
| X20 | `lgpd:art33` | 0,44483704 | 0,47483704 | E12 → E28 · limite de candidatos |

**Passagens aceitas.** #1 (F1, `lgpd:art19`, offsets 29302–29421), #10 (F2, `lgpd:art18:inc1`, offsets 26671–26715), #3 (F1, `lgpd:art19:inc2`, offsets 29471–29765), #25 (F3, `lgpd:art18:par5`, offsets 28460–28600), #6 (F1, `lgpd:art19:par2:inc1`, offsets 29946–30004), #29 (F4, `lgpd:art9`, offsets 14956–15242), #21 (F2, `lgpd:art18:par3`, offsets 27942–28107), #19 (F2, `lgpd:art18:par1`, offsets 27634–27773).

**Referências rejeitadas por associação a ponto.** ponto 1/ref. 3 → #11 (`selection_limit`), ponto 1/ref. 4 → #44 (`selection_limit`), ponto 1/ref. 5 → #48 (`selection_limit`), ponto 3/ref. 1 → #2 (`selection_limit`), ponto 3/ref. 4 → #49 (`selection_limit`), ponto 4/ref. 2 → #7 (`selection_limit`), ponto 5/ref. 2 → #30 (`selection_limit`), ponto 5/ref. 3 → #31 (`selection_limit`), ponto 5/ref. 4 → #32 (`selection_limit`), ponto 5/ref. 5 → #33 (`selection_limit`), ponto 5/ref. 6 → #34 (`selection_limit`), ponto 5/ref. 7 → #36 (`selection_limit`), ponto 8/ref. 2 → #28 (`selection_limit`).

**Passagens oferecidas e recusadas.** `not_proposed` (102) #4, #5, #8, #9, #12, #13, #14, #15, #16, #17, #18, #20, #22, #23, #24, #26, #27, #35, #37, #38, #39, #40, #41, #42, #43, #45, #46, #47, #50, #51, #52, #53, #54, #55, #56, #57, #58, #59, #60, #61, #62, #63, #64, #65, #66, #67, #68, #69, #70, #71, #72, #73, #74, #75, #76, #77, #78, #79, #80, #81, #82, #83, #84, #85, #86, #87, #88, #89, #90, #91, #92, #93, #94, #95, #96, #97, #98, #99, #100, #101, #102, #103, #104, #105, #106, #107, #108, #109, #110, #111, #112, #113, #114, #115, #116, #117, #118, #119, #120, #121, #122, #123 · `selection_limit` (13) #2, #7, #11, #28, #30, #31, #32, #33, #34, #36, #44, #48, #49.

</details>

### lgpd-03

- **Artigos esperados no ranking.** `lgpd:art65` (6) no ranking inicial e `lgpd:art65` (6) no final. A resposta citou `lgpd:art52`, `lgpd:art65`.
- **Expansão e combinação.** O art. 65 permaneceu em V6/F6. Quatro chunks foram acrescentados, incluindo eliminação de dados (F16) e consentimento (F17), fora da pergunta sobre vigência. Seis passagens do art. 52 foram citadas como contexto, provenientes dos candidatos vetoriais.
- **Seleção.** Desfecho estrutural `answered`. A ordem das passagens aceitas foi #28, #43, #44, #45, #46, #47, #48, #29.
- **`lgpd:art65` · Integral.** A passagem #28 cobre a entrada em vigor dos arts. 52 a 54 em 1º de agosto de 2021. A #29 cobre a regra geral de 24 meses a partir da publicação.

<details>
<summary>Rankings, caminhos e decisões de passagem</summary>

| Rank | Score inicial | Artigos iniciais | Score final | Artigos finais | Procedência final | Passagens oferecidas |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 0,69738184 | LGPD · `lgpd:art52` | 0,69738184 | LGPD · `lgpd:art52` | V1 | #1, #2, #3, #4, #5, #6 |
| 2 | 0,69577802 | LGPD · `lgpd:art60` | 0,69577802 | LGPD · `lgpd:art60` | V2 | #7, #8 |
| 3 | 0,67892764 | LGPD · `lgpd:art55-k` | 0,67892764 | LGPD · `lgpd:art55-k` | V3 | #9, #10 |
| 4 | 0,67362991 | LGPD · `lgpd:art52` | 0,67362991 | LGPD · `lgpd:art52` | V4 | #11, #12, #13, #14, #15, #16, #17, #18, #19, #20, #21 |
| 5 | 0,66903472 | LGPD · `lgpd:art52` | 0,66903472 | LGPD · `lgpd:art52` | V5 | #22, #23, #24, #25 |
| 6 | 0,66139051 | LGPD · `lgpd:art65` | 0,66139051 | LGPD · `lgpd:art65` | V6 | #26, #27, #28, #29, #30, #31, #32, #33, #34, #35, #36, #37, #38, #39, #40, #41, #42 |
| 7 | 0,65985435 | LGPD · `lgpd:art52` | 0,65985435 | LGPD · `lgpd:art52` | V7 | #43 |
| 8 | 0,65489122 | LGPD · `lgpd:art52` | 0,65489122 | LGPD · `lgpd:art52` | V8 | #44, #45, #46, #47, #48, #49, #50, #51, #52, #53 |
| 9 | 0,65379863 | LGPD · `lgpd:art55-b` | 0,65158291 | LGPD · `lgpd:art52` | V10 | #54, #55 |
| 10 | 0,65158291 | LGPD · `lgpd:art52` | 0,64659295 | LGPD · `lgpd:art1` | V11 | #56, #57 |
| 11 | 0,64659295 | LGPD · `lgpd:art1` | 0,64055755 | LGPD · `lgpd:art55-f` | V13 | #58, #59 |
| 12 | 0,64095456 | LGPD · `lgpd:art55-j` | 0,63622270 | LGPD · `lgpd:art6` | V14 | #60 |
| 13 | 0,64055755 | LGPD · `lgpd:art55-f` | 0,63547653 | LGPD · `lgpd:art7` | V17 | #61, #62, #63, #64, #65, #66 |
| 14 | 0,63622270 | LGPD · `lgpd:art6` | 0,62116862 | LGPD · `lgpd:art55-j` | Grafo | #67, #68, #69, #70, #71, #72, #73 |
| 15 | 0,63600801 | LGPD · `lgpd:art14-a` | 0,61734704 | LGPD · `lgpd:art6` | Grafo | #74, #75, #76, #77, #78, #79, #80, #81, #82 |
| 16 | 0,63559724 | LGPD · `lgpd:art63` | 0,57500151 | LGPD · `lgpd:art16` | Grafo | #83, #84, #85, #86, #87 |
| 17 | 0,63547653 | LGPD · `lgpd:art7` | 0,59540329 | LGPD · `lgpd:art7` | Grafo | #88, #89, #90, #91, #92, #93, #94, #95, #96, #97, #98 |
| 18 | 0,63288897 | LGPD · `lgpd:art44` | 0,65379863 | LGPD · `lgpd:art55-b` | V9 | #99 |

**Sementes.** `lgpd:art52` (V1), `lgpd:art52:par1:inc10` (V1), `lgpd:art52:par1:inc11` (V1), `lgpd:art52:par1:inc9` (V1), `lgpd:art60` (V2), `lgpd:art55-k` (V3), `lgpd:art55-k:parunico` (V3), `lgpd:art52:inc11` (V4), `lgpd:art52:inc12` (V4), `lgpd:art52:par1` (V4), `lgpd:art52:par4` (V5), `lgpd:art52:par5` (V5), `lgpd:art52:par6` (V5), `lgpd:art65` (V6), `lgpd:art65:inc1` (V6), `lgpd:art65:inc1-a` (V6), `lgpd:art55-b` (V9), `lgpd:art1` (V11), `lgpd:art55-j` (V12), `lgpd:art55-f` (V13), `lgpd:art6` (V14), `lgpd:art14-a` (V15), `lgpd:art63` (V16), `lgpd:art7` (V17).

| Aresta | Salto | Origem da caminhada | Destino da caminhada | Relação / sentido | Caminho |
| --- | --- | --- | --- | --- | --- |
| E1 | 1 | `lgpd:art52` | `anpd-res-18-2024:anexo1:art19:par2` | remissão / inverso | E1 |
| E2 | 1 | `lgpd:art52:par1:inc9` | `anpd-res-18-2024:anexo1:art6` | remissão / inverso | E2 |
| E3 | 1 | `lgpd:art60` | `lgpd:art16` | remissão / direto | E3 |
| E4 | 1 | `lgpd:art52:par1` | `lgpd:art52:par1:inc4` | contenção / direto | E4 |
| E5 | 1 | `lgpd:art52:par6` | `lgpd:art52:par6:inc2` | contenção / direto | E5 |
| E6 | 1 | `lgpd:art65` | `lgpd:art65:inc2` | contenção / direto | E6 |
| E7 | 1 | `lgpd:art1` | `lgpd:art1:parunico` | contenção / direto | E7 |
| E8 | 1 | `lgpd:art55-j` | `lgpd:art55-j:inc18` | contenção / direto | E8 |
| E9 | 1 | `lgpd:art55-f` | `lgpd:art55-f:parunico` | contenção / direto | E9 |
| E10 | 1 | `lgpd:art6` | `lgpd:art6:inc1` | contenção / direto | E10 |
| E11 | 1 | `lgpd:art7` | `lgpd:art7:inc5` | contenção / direto | E11 |
| E12 | 1 | `lgpd:art52` | `lgpd:art52:inc2` | contenção / direto | E12 |
| E13 | 1 | `lgpd:art52:par1` | `lgpd:art52:par1:inc5` | contenção / direto | E13 |
| E14 | 1 | `lgpd:art52:par6` | `lgpd:art52:par6:inc1` | contenção / direto | E14 |
| E15 | 1 | `lgpd:art55-j` | `lgpd:art55-j:inc7` | contenção / direto | E15 |
| E16 | 1 | `lgpd:art6` | `lgpd:art6:inc10` | contenção / direto | E16 |
| E17 | 1 | `lgpd:art7` | `lgpd:art7:par6` | contenção / direto | E17 |
| E18 | 1 | `lgpd:art52` | `lgpd:art52:inc3` | contenção / direto | E18 |
| E19 | 1 | `lgpd:art52:par1` | `lgpd:art52:par1:inc2` | contenção / direto | E19 |
| E20 | 1 | `lgpd:art55-j` | `lgpd:art55-j:inc21` | contenção / direto | E20 |
| E21 | 1 | `lgpd:art6` | `lgpd:art6:inc3` | contenção / direto | E21 |
| E22 | 1 | `lgpd:art7` | `lgpd:art7:inc8` | contenção / direto | E22 |
| E23 | 1 | `lgpd:art52` | `lgpd:art52:par2` | contenção / direto | E23 |
| E24 | 1 | `lgpd:art52:par1` | `lgpd:art52:par1:inc8` | contenção / direto | E24 |
| E25 | 2 | `anpd-res-18-2024:anexo1:art19:par2` | `anpd-res-18-2024:anexo1:art19` | contenção / inverso | E1 → E25 |
| E26 | 2 | `lgpd:art16` | `lgpd:art16:inc1` | contenção / direto | E3 → E26 |
| E27 | 2 | `lgpd:art52:par1:inc8` | `lgpd:art48:par2:inc2` | remissão / direto | E24 → E27 |
| E28 | 2 | `lgpd:art16` | `lgpd:art16:inc2` | contenção / direto | E3 → E28 |
| E29 | 2 | `lgpd:art16` | `lgpd:art16:inc4` | contenção / direto | E3 → E29 |
| E30 | 2 | `lgpd:art16` | `lgpd:art16:inc3` | contenção / direto | E3 → E30 |

O score com bônus está na mesma ordem dos caminhos registrados para cada chunk.

| Chunk visitado | Artigos | Score cosseno | Score com bônus | Caminhos e decisões |
| --- | --- | --- | --- | --- |
| V1 | `lgpd:art52` | 0,69738184 | 0,75738184 | E23 · sobreposição |
| V4 | `lgpd:art52` | 0,67362991 | 0,73362991<br>0,73362991<br>0,73362991<br>0,73362991 | E4 · sobreposição<br>E24 · sobreposição<br>E13 · sobreposição<br>E19 · sobreposição |
| V5 | `lgpd:art52` | 0,66903472 | 0,72903472 | E14 · sobreposição |
| V6 | `lgpd:art65` | 0,66139051 | 0,72139051 | E6 · sobreposição |
| V8 | `lgpd:art52` | 0,65489122 | 0,71489122<br>0,71489122 | E12 · sobreposição<br>E18 · sobreposição |
| V10 | `lgpd:art52` | 0,65158291 | 0,71158291 | E5 · sobreposição |
| V11 | `lgpd:art1` | 0,64659295 | 0,70659295 | E7 · sobreposição |
| V13 | `lgpd:art55-f` | 0,64055755 | 0,70055755 | E9 · sobreposição |
| V14 | `lgpd:art6` | 0,63622270 | 0,69622270 | E16 · sobreposição |
| V17 | `lgpd:art7` | 0,63547653 | 0,69547653 | E17 · sobreposição |
| F14 | `lgpd:art55-j` | 0,62116862 | 0,68116862<br>0,68116862 | E20 · incluído<br>E8 · sobreposição |
| F15 | `lgpd:art6` | 0,61734704 | 0,67734704<br>0,67734704 | E10 · incluído<br>E21 · sobreposição |
| F16 | `lgpd:art16` | 0,57500151 | 0,67500151<br>0,60500151<br>0,60500151<br>0,60500151<br>0,60500151 | E3 · incluído<br>E3 → E28 · sobreposição<br>E3 → E30 · sobreposição<br>E3 → E29 · sobreposição<br>E3 → E26 · sobreposição |
| F17 | `lgpd:art7` | 0,59540329 | 0,65540329<br>0,65540329 | E22 · incluído<br>E11 · sobreposição |
| X15 | `lgpd:art48` | 0,57829939 | 0,62829939 | E24 → E27 · limite de candidatos |
| X16 | `lgpd:art55-j` | 0,56482392 | 0,62482392 | E15 · limite de candidatos |
| X17 | `anpd-res-18-2024:anexo1:art19` | 0,44422920 | 0,54422920<br>0,47422920 | E1 · piso de similaridade<br>E1 → E25 · piso de similaridade |
| X18 | `anpd-res-18-2024:anexo1:art6` | 0,37170981 | 0,47170981 | E2 · piso de similaridade |

**Passagens aceitas.** #28 (F6, `lgpd:art65:inc1-a`, offsets 80600–80713), #43 (F7, `lgpd:art52`, offsets 53831–54081), #44 (F8, `lgpd:art52:inc1`, offsets 54083–54157), #45 (F8, `lgpd:art52:inc2`, offsets 54159–54421), #46 (F8, `lgpd:art52:inc3`, offsets 54423–54496), #47 (F8, `lgpd:art52:inc4`, offsets 54498–54583), #48 (F8, `lgpd:art52:inc5`, offsets 54585–54668), #29 (F6, `lgpd:art65:inc2`, offsets 80715–80909).

**Referências rejeitadas por associação a ponto.** ponto 1/ref. 8 → #49 (`selection_limit`), ponto 2/ref. 2 → #56 (`selection_limit`).

**Passagens oferecidas e recusadas.** `not_proposed` (89) #1, #2, #3, #4, #5, #6, #7, #8, #9, #10, #11, #12, #13, #14, #15, #16, #17, #18, #19, #20, #21, #22, #23, #24, #25, #26, #27, #30, #31, #32, #33, #34, #35, #36, #37, #38, #39, #40, #41, #42, #50, #51, #52, #53, #54, #55, #57, #58, #59, #60, #61, #62, #63, #64, #65, #66, #67, #68, #69, #70, #71, #72, #73, #74, #75, #76, #77, #78, #79, #80, #81, #82, #83, #84, #85, #86, #87, #88, #89, #90, #91, #92, #93, #94, #95, #96, #97, #98, #99 · `selection_limit` (2) #49, #56.

</details>

### lgpd-anpd15-01

- **Artigos esperados no ranking.** `lgpd:art48` (8), `anpd-res-15-2024:anexo1:art6` (4, 7, 12, 15), `anpd-res-15-2024:anexo1:art9` (1, 2, 5, 11) no ranking inicial e `lgpd:art48` (8), `anpd-res-15-2024:anexo1:art6` (4, 7, 9, 17), `anpd-res-15-2024:anexo1:art9` (1, 2, 5, 14) no final. A resposta citou `anpd-res-15-2024:anexo1:art6`, `anpd-res-15-2024:anexo1:art9`, `anpd-res-15-2024:art2`, `lgpd:art48`.
- **Expansão e combinação.** A combinação reordenou os mesmos 18 chunks. O art. 48 da LGPD permaneceu em V8/F8. A travessia entre atos alcançou o art. 23 da LGPD a partir do art. 10, § 2º, do Anexo da Resolução 15. Nenhum chunk dessa travessia entrou no ranking final.
- **Seleção.** Desfecho estrutural `answered`. A ordem das passagens aceitas foi #51, #84, #81, #74, #52, #59, #65, #4.
- **`lgpd:art48` · Integral.** O caput do art. 48 (#51) estabelece o dever do controlador de comunicar à autoridade e ao titular quando houver risco ou dano relevante.
- **`anpd-res-15-2024:anexo1:art6` · Parcial.** O prazo de três dias úteis e a ressalva de legislação específica constam do caput do art. 6º (#84). O § 1º (#38, F7), com a contagem a partir do conhecimento de que o incidente afetou dados pessoais, ficou disponível e sem proposta. No Step O.4 o § 1º havia sido proposto e descartado pelo limite.
- **`anpd-res-15-2024:anexo1:art9` · Integral.** O caput do art. 9º (#81) traz os três dias úteis para comunicação aos titulares e o termo inicial aplicável. A #4 acrescenta a regra de prazo em dobro para agentes de pequeno porte.

<details>
<summary>Rankings, caminhos e decisões de passagem</summary>

| Rank | Score inicial | Artigos iniciais | Score final | Artigos finais | Procedência final | Passagens oferecidas |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 0,78462267 | Res. 15 · `anpd-res-15-2024:anexo1:art9` | 0,78462267 | Res. 15 · `anpd-res-15-2024:anexo1:art9` | V1 | #1, #2, #3 |
| 2 | 0,77401015 | Res. 15 · `anpd-res-15-2024:anexo1:art9` | 0,77401015 | Res. 15 · `anpd-res-15-2024:anexo1:art9` | V2 | #4 |
| 3 | 0,75727987 | Res. 15 · `anpd-res-15-2024:anexo1:art10` | 0,75727987 | Res. 15 · `anpd-res-15-2024:anexo1:art10` | V3 | #5, #6, #7, #8, #9, #10, #11, #12, #13, #14, #15 |
| 4 | 0,75241560 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | 0,75241560 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | V4 | #16 |
| 5 | 0,74352292 | Res. 15 · `anpd-res-15-2024:anexo1:art9` | 0,74352292 | Res. 15 · `anpd-res-15-2024:anexo1:art9` | V5 | #17, #18, #19, #20, #21, #22, #23, #24, #25, #26, #27 |
| 6 | 0,74352171 | Res. 15 · `anpd-res-15-2024:anexo1:art19` | 0,74352171 | Res. 15 · `anpd-res-15-2024:anexo1:art19` | V6 | #28, #29, #30, #31, #32, #33, #34, #35, #36, #37 |
| 7 | 0,74125845 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | 0,74125845 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | V7 | #38, #39, #40, #41, #42, #43, #44, #45, #46, #47, #48, #49, #50 |
| 8 | 0,74121099 | LGPD · `lgpd:art48` | 0,74121099 | LGPD · `lgpd:art48` | V8 | #51, #52, #53, #54, #55, #56, #57, #58, #59, #60, #61, #62 |
| 9 | 0,74090870 | Res. 15 · `anpd-res-15-2024:anexo1:art19` | 0,72049602 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | V12 | #63, #64, #65, #66, #67, #68 |
| 10 | 0,74008213 | Res. 15 · `anpd-res-15-2024:art2` | 0,74090870 | Res. 15 · `anpd-res-15-2024:anexo1:art19` | V9 | #69, #70 |
| 11 | 0,72955142 | Res. 15 · `anpd-res-15-2024:anexo1:art9` | 0,74008213 | Res. 15 · `anpd-res-15-2024:art2` | V10 | #71, #72, #73, #74, #75 |
| 12 | 0,72049602 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | 0,67873327 | Res. 15 · `anpd-res-15-2024:anexo1:art11` | V17 | #76, #77 |
| 13 | 0,70534174 | Res. 15 · `anpd-res-15-2024:anexo1:art8` | 0,67704699 | Res. 15 · `anpd-res-15-2024:anexo1:art17` | V18 | #78, #79, #80 |
| 14 | 0,69457036 | Res. 15 · `anpd-res-15-2024:anexo1:art1` | 0,72955142 | Res. 15 · `anpd-res-15-2024:anexo1:art9` | V11 | #81 |
| 15 | 0,69202596 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | 0,70534174 | Res. 15 · `anpd-res-15-2024:anexo1:art8` | V13 | #82 |
| 16 | 0,68598033 | Res. 15 · `anpd-res-15-2024:anexo1:art4` | 0,69457036 | Res. 15 · `anpd-res-15-2024:anexo1:art1` | V14 | #83 |
| 17 | 0,67873327 | Res. 15 · `anpd-res-15-2024:anexo1:art11` | 0,69202596 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | V15 | #84 |
| 18 | 0,67704699 | Res. 15 · `anpd-res-15-2024:anexo1:art17` | 0,68598033 | Res. 15 · `anpd-res-15-2024:anexo1:art4` | V16 | #85 |

**Sementes.** `anpd-res-15-2024:anexo1:art9` (V1), `anpd-res-15-2024:anexo1:art9:par3` (V1), `anpd-res-15-2024:anexo1:art9:par4` (V1), `anpd-res-15-2024:anexo1:art9:par5` (V1), `anpd-res-15-2024:anexo1:art9:par6` (V2), `anpd-res-15-2024:anexo1:art10` (V3), `anpd-res-15-2024:anexo1:art10:par1` (V3), `anpd-res-15-2024:anexo1:art10:par1:inc1` (V3), `anpd-res-15-2024:anexo1:art10:par1:inc2` (V3), `anpd-res-15-2024:anexo1:art6` (V4), `anpd-res-15-2024:anexo1:art6:par8` (V4), `anpd-res-15-2024:anexo1:art9:inc1` (V5), `anpd-res-15-2024:anexo1:art9:inc2` (V5), `anpd-res-15-2024:anexo1:art9:inc3` (V5), `anpd-res-15-2024:anexo1:art19` (V6), `anpd-res-15-2024:anexo1:art19:inc1` (V6), `lgpd:art48` (V8), `anpd-res-15-2024:art2` (V10), `anpd-res-15-2024:anexo1:art8` (V13), `anpd-res-15-2024:anexo1:art1` (V14), `anpd-res-15-2024:anexo1:art4` (V16), `anpd-res-15-2024:anexo1:art11` (V17), `anpd-res-15-2024:anexo1:art17` (V18).

| Aresta | Salto | Origem da caminhada | Destino da caminhada | Relação / sentido | Caminho |
| --- | --- | --- | --- | --- | --- |
| E1 | 1 | `anpd-res-15-2024:anexo1:art9` | `anpd-res-15-2024:anexo1:art9:inc7` | contenção / direto | E1 |
| E2 | 1 | `anpd-res-15-2024:anexo1:art10` | `anpd-res-15-2024:anexo1:art10:par2` | contenção / direto | E2 |
| E3 | 1 | `anpd-res-15-2024:anexo1:art10:par1` | `anpd-res-15-2024:anexo1:art10:par1:inc6` | contenção / direto | E3 |
| E4 | 1 | `anpd-res-15-2024:anexo1:art6` | `anpd-res-15-2024:anexo1:art6:par1` | contenção / direto | E4 |
| E5 | 1 | `anpd-res-15-2024:anexo1:art6:par8` | `anpd-res-15-2024:anexo1:art6:par3` | remissão / direto | E5 |
| E6 | 1 | `anpd-res-15-2024:anexo1:art19` | `anpd-res-15-2024:anexo1:art19:par6` | contenção / direto | E6 |
| E7 | 1 | `lgpd:art48` | `lgpd:art48:par3` | contenção / direto | E7 |
| E8 | 1 | `anpd-res-15-2024:art2` | `anpd-res-15-2024:art2:inc2` | contenção / direto | E8 |
| E9 | 1 | `anpd-res-15-2024:anexo1:art11` | `anpd-res-15-2024:anexo1:art11:parunico` | contenção / direto | E9 |
| E10 | 1 | `anpd-res-15-2024:anexo1:art17` | `anpd-res-15-2024:anexo1:art17:par2` | contenção / direto | E10 |
| E11 | 1 | `anpd-res-15-2024:anexo1:art9` | `anpd-res-15-2024:anexo1:art9:inc5` | contenção / direto | E11 |
| E12 | 1 | `anpd-res-15-2024:anexo1:art10:par1` | `anpd-res-15-2024:anexo1:art10:par1:inc3` | contenção / direto | E12 |
| E13 | 1 | `anpd-res-15-2024:anexo1:art6` | `anpd-res-15-2024:anexo1:art6:par7` | contenção / direto | E13 |
| E14 | 1 | `anpd-res-15-2024:anexo1:art19` | `anpd-res-15-2024:anexo1:art19:inc2` | contenção / direto | E14 |
| E15 | 1 | `lgpd:art48` | `lgpd:art48:par2` | contenção / direto | E15 |
| E16 | 1 | `anpd-res-15-2024:anexo1:art17` | `anpd-res-15-2024:anexo1:art17:par1` | contenção / direto | E16 |
| E17 | 1 | `anpd-res-15-2024:anexo1:art9` | `anpd-res-15-2024:anexo1:art9:par1` | contenção / direto | E17 |
| E18 | 1 | `anpd-res-15-2024:anexo1:art10:par1` | `anpd-res-15-2024:anexo1:art10:par1:inc4` | contenção / direto | E18 |
| E19 | 1 | `anpd-res-15-2024:anexo1:art6` | `anpd-res-15-2024:anexo1:art6:par4` | contenção / direto | E19 |
| E20 | 1 | `anpd-res-15-2024:anexo1:art19` | `anpd-res-15-2024:anexo1:art19:par3` | contenção / direto | E20 |
| E21 | 1 | `lgpd:art48` | `lgpd:art48:par1` | contenção / direto | E21 |
| E22 | 1 | `anpd-res-15-2024:anexo1:art9` | `anpd-res-15-2024:anexo1:art9:inc6` | contenção / direto | E22 |
| E23 | 1 | `anpd-res-15-2024:anexo1:art10:par1` | `anpd-res-15-2024:anexo1:art10:par1:inc5` | contenção / direto | E23 |
| E24 | 1 | `anpd-res-15-2024:anexo1:art19` | `anpd-res-15-2024:anexo1:art19:par2` | contenção / direto | E24 |
| E25 | 2 | `anpd-res-15-2024:anexo1:art10:par2` | `lgpd:art23` | remissão / direto | E2 → E25 |
| E26 | 2 | `lgpd:art48:par2` | `lgpd:art48:par2:inc2` | contenção / direto | E15 → E26 |
| E27 | 2 | `anpd-res-15-2024:anexo1:art9:par1` | `anpd-res-15-2024:anexo1:art9:par1:inc1` | contenção / direto | E17 → E27 |
| E28 | 2 | `lgpd:art48:par1` | `lgpd:art48:par1:inc3` | contenção / direto | E21 → E28 |
| E29 | 2 | `lgpd:art48:par2` | `lgpd:art48:par2:inc1` | contenção / direto | E15 → E29 |
| E30 | 2 | `anpd-res-15-2024:anexo1:art9:par1` | `anpd-res-15-2024:anexo1:art9:par1:inc2` | contenção / direto | E17 → E30 |
| E31 | 2 | `lgpd:art48:par1` | `lgpd:art48:par1:inc6` | contenção / direto | E21 → E31 |
| E32 | 2 | `lgpd:art48:par1` | `lgpd:art48:par1:inc2` | contenção / direto | E21 → E32 |
| E33 | 2 | `lgpd:art48:par1` | `lgpd:art48:par1:inc5` | contenção / direto | E21 → E33 |

O score com bônus está na mesma ordem dos caminhos registrados para cada chunk.

| Chunk visitado | Artigos | Score cosseno | Score com bônus | Caminhos e decisões |
| --- | --- | --- | --- | --- |
| V12 | `anpd-res-15-2024:anexo1:art6` | 0,72049602 | 0,82049602<br>0,78049602<br>0,78049602 | E5 · sobreposição<br>E19 · sobreposição<br>E13 · sobreposição |
| V3 | `anpd-res-15-2024:anexo1:art10` | 0,75727987 | 0,81727987<br>0,81727987<br>0,81727987<br>0,81727987<br>0,81727987 | E3 · sobreposição<br>E18 · sobreposição<br>E23 · sobreposição<br>E2 · sobreposição<br>E12 · sobreposição |
| V5 | `anpd-res-15-2024:anexo1:art9` | 0,74352292 | 0,80352292<br>0,80352292<br>0,80352292<br>0,80352292<br>0,77352292<br>0,77352292 | E1 · sobreposição<br>E11 · sobreposição<br>E17 · sobreposição<br>E22 · sobreposição<br>E17 → E30 · sobreposição<br>E17 → E27 · sobreposição |
| V6 | `anpd-res-15-2024:anexo1:art19` | 0,74352171 | 0,80352171<br>0,80352171<br>0,80352171 | E14 · sobreposição<br>E24 · sobreposição<br>E20 · sobreposição |
| V7 | `anpd-res-15-2024:anexo1:art6` | 0,74125845 | 0,80125845 | E4 · sobreposição |
| V8 | `lgpd:art48` | 0,74121099 | 0,80121099<br>0,80121099<br>0,80121099<br>0,77121099<br>0,77121099<br>0,77121099<br>0,77121099<br>0,77121099<br>0,77121099 | E15 · sobreposição<br>E7 · sobreposição<br>E21 · sobreposição<br>E21 → E32 · sobreposição<br>E21 → E28 · sobreposição<br>E21 → E33 · sobreposição<br>E15 → E26 · sobreposição<br>E21 → E31 · sobreposição<br>E15 → E29 · sobreposição |
| V9 | `anpd-res-15-2024:anexo1:art19` | 0,74090870 | 0,80090870 | E6 · sobreposição |
| V10 | `anpd-res-15-2024:art2` | 0,74008213 | 0,80008213 | E8 · sobreposição |
| V17 | `anpd-res-15-2024:anexo1:art11` | 0,67873327 | 0,73873327 | E9 · sobreposição |
| V18 | `anpd-res-15-2024:anexo1:art17` | 0,67704699 | 0,73704699<br>0,73704699 | E16 · sobreposição<br>E10 · sobreposição |
| X11 | `lgpd:art23` | 0,61157161 | 0,66157161 | E2 → E25 · limite de candidatos |
| X12 | `lgpd:art23` | 0,59283832 | 0,64283832 | E2 → E25 · limite de candidatos |
| X13 | `lgpd:art23` | 0,58813943 | 0,63813943 | E2 → E25 · limite de candidatos |

**Passagens aceitas.** #51 (F8, `lgpd:art48`, offsets 49153–49325), #84 (F17, `anpd-res-15-2024:anexo1:art6`, offsets 8507–8713), #81 (F14, `anpd-res-15-2024:anexo1:art9`, offsets 12200–12450), #74 (F11, `anpd-res-15-2024:art2:inc2`, offsets 1299–1578), #52 (F8, `lgpd:art48:par1`, offsets 49327–49450), #59 (F8, `lgpd:art48:par2`, offsets 49920–50118), #65 (F9, `anpd-res-15-2024:anexo1:art6:par4`, offsets 10325–10445), #4 (F2, `anpd-res-15-2024:anexo1:art9:par6`, offsets 14608–14954).

**Referências rejeitadas por associação a ponto.** ponto 1/ref. 2 → #83 (`selection_limit`), ponto 1/ref. 3 → #85 (`selection_limit`), ponto 5/ref. 2 → #53 (`selection_limit`), ponto 5/ref. 3 → #54 (`selection_limit`), ponto 5/ref. 4 → #55 (`selection_limit`), ponto 5/ref. 5 → #56 (`selection_limit`), ponto 5/ref. 6 → #57 (`selection_limit`), ponto 5/ref. 7 → #58 (`selection_limit`), ponto 6/ref. 2 → #60 (`selection_limit`), ponto 6/ref. 3 → #61 (`selection_limit`), ponto 6/ref. 4 → #62 (`selection_limit`), ponto 6/ref. 5 → #32 (`selection_limit`), ponto 6/ref. 6 → #33 (`selection_limit`), ponto 6/ref. 7 → #34 (`selection_limit`), ponto 6/ref. 8 → #35 (`selection_limit`), ponto 6/ref. 9 → #36 (`selection_limit`), ponto 6/ref. 10 → #37 (`selection_limit`), ponto 7/ref. 2 → #66 (`selection_limit`), ponto 7/ref. 3 → #67 (`selection_limit`), ponto 7/ref. 4 → #68 (`selection_limit`), ponto 8/ref. 2 → #16 (`selection_limit`).

**Passagens oferecidas e recusadas.** `not_proposed` (56) #1, #2, #3, #5, #6, #7, #8, #9, #10, #11, #12, #13, #14, #15, #17, #18, #19, #20, #21, #22, #23, #24, #25, #26, #27, #28, #29, #30, #31, #38, #39, #40, #41, #42, #43, #44, #45, #46, #47, #48, #49, #50, #63, #64, #69, #70, #71, #72, #73, #75, #76, #77, #78, #79, #80, #82 · `selection_limit` (21) #16, #32, #33, #34, #35, #36, #37, #53, #54, #55, #56, #57, #58, #60, #61, #62, #66, #67, #68, #83, #85.

</details>

### lgpd-anpd18-01

- **Artigos esperados no ranking.** `lgpd:art41` (2), `anpd-res-18-2024:anexo1:art3` (1) no ranking inicial e `lgpd:art41` (2), `anpd-res-18-2024:anexo1:art3` (1) no final. A resposta citou `anpd-res-18-2024:anexo1:art3`, `anpd-res-18-2024:anexo1:art5`, `anpd-res-18-2024:art1`, `lgpd:art41`.
- **Expansão e combinação.** Três chunks entraram. F10 contém sanções e F13 contém tratamento pelo poder público, sem sustentar as condições de indicação pedidas. F12 trata de atribuições do agente de tratamento relacionadas ao encarregado, sem completar as condições exigidas no Gold.
- **Seleção.** Desfecho estrutural `answered`. A ordem das passagens aceitas foi #1, #5, #14, #2, #3, #66.
- **`lgpd:art41` · Parcial.** O caput do art. 41 (#5) atribui a indicação ao controlador. O § 3º (#12, F2), sobre normas complementares e dispensa, ficou disponível e sem proposta.
- **`anpd-res-18-2024:anexo1:art3` · Integral.** O caput e o § 1º do art. 3º (#1 e #2) cobrem a forma escrita, data, assinatura, designação inequívoca, formas de atuação e atividades.

<details>
<summary>Rankings, caminhos e decisões de passagem</summary>

| Rank | Score inicial | Artigos iniciais | Score final | Artigos finais | Procedência final | Passagens oferecidas |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 0,68529465 | Res. 18 · `anpd-res-18-2024:anexo1:art3` | 0,68529465 | Res. 18 · `anpd-res-18-2024:anexo1:art3` | V1 | #1, #2, #3, #4 |
| 2 | 0,67923400 | LGPD · `lgpd:art41` | 0,67923400 | LGPD · `lgpd:art41` | V2 | #5, #6, #7, #8, #9, #10, #11, #12, #13 |
| 3 | 0,67655097 | Res. 18 · `anpd-res-18-2024:anexo1:art5` | 0,67655097 | Res. 18 · `anpd-res-18-2024:anexo1:art5` | V3 | #14, #15, #16, #17 |
| 4 | 0,65306791 | LGPD · `lgpd:art55-i` | 0,65306791 | LGPD · `lgpd:art55-i` | V4 | #18 |
| 5 | 0,63607148 | Res. 18 · `anpd-res-18-2024:anexo1:art6` | 0,63607148 | Res. 18 · `anpd-res-18-2024:anexo1:art6` | V5 | #19 |
| 6 | 0,62241725 | Res. 18 · `anpd-res-18-2024:anexo1:art16` | 0,62241725 | Res. 18 · `anpd-res-18-2024:anexo1:art16` | V6 | #20, #21, #22, #23, #24, #25, #26, #27, #28, #29, #30, #31 |
| 7 | 0,61100142 | LGPD · `lgpd:art55-f` | 0,61100142 | LGPD · `lgpd:art55-f` | V7 | #32, #33 |
| 8 | 0,60927683 | LGPD · `lgpd:art55-g` | 0,60927683 | LGPD · `lgpd:art55-g` | V8 | #34, #35, #36 |
| 9 | 0,60686216 | LGPD · `lgpd:art55-c` | 0,59950541 | LGPD · `lgpd:art23` | V18 | #37, #38, #39, #40, #41, #42 |
| 10 | 0,60422682 | LGPD · `lgpd:art31` | 0,57422132 | LGPD · `lgpd:art52` | Grafo | #43, #44, #45, #46, #47, #48 |
| 11 | 0,60418741 | LGPD · `lgpd:art39` | 0,60686216 | LGPD · `lgpd:art55-c` | V9 | #49, #50, #51, #52, #53, #54 |
| 12 | 0,60244349 | Res. 18 · `anpd-res-18-2024:anexo1:art7` | 0,56128658 | Res. 18 · `anpd-res-18-2024:anexo1:art10` | Grafo | #55, #56, #57, #58, #59, #60 |
| 13 | 0,60179575 | Res. 18 · `anpd-res-18-2024:anexo1:art1` | 0,57914008 | LGPD · `lgpd:art23` | Grafo | #61 |
| 14 | 0,60170013 | Res. 18 · `anpd-res-18-2024:art1` | 0,60422682 | LGPD · `lgpd:art31` | V10 | #62 |
| 15 | 0,60126851 | LGPD · `lgpd:art55-j` | 0,60418741 | LGPD · `lgpd:art39` | V11 | #63 |
| 16 | 0,60091127 | LGPD · `lgpd:art58-b` | 0,60244349 | Res. 18 · `anpd-res-18-2024:anexo1:art7` | V12 | #64 |
| 17 | 0,59960671 | LGPD · `lgpd:art36` | 0,60179575 | Res. 18 · `anpd-res-18-2024:anexo1:art1` | V13 | #65 |
| 18 | 0,59950541 | LGPD · `lgpd:art23` | 0,60170013 | Res. 18 · `anpd-res-18-2024:art1` | V14 | #66 |

**Sementes.** `anpd-res-18-2024:anexo1:art3` (V1), `anpd-res-18-2024:anexo1:art3:par1` (V1), `anpd-res-18-2024:anexo1:art3:par2` (V1), `anpd-res-18-2024:anexo1:art3:par3` (V1), `lgpd:art41` (V2), `lgpd:art41:par1` (V2), `lgpd:art41:par2` (V2), `lgpd:art41:par2:inc1` (V2), `anpd-res-18-2024:anexo1:art5` (V3), `anpd-res-18-2024:anexo1:art5:par1` (V3), `anpd-res-18-2024:anexo1:art5:par2` (V3), `anpd-res-18-2024:anexo1:art5:par3` (V3), `lgpd:art55-i` (V4), `anpd-res-18-2024:anexo1:art6` (V5), `anpd-res-18-2024:anexo1:art16` (V6), `anpd-res-18-2024:anexo1:art16:inc1` (V6), `anpd-res-18-2024:anexo1:art16:inc10` (V6), `anpd-res-18-2024:anexo1:art16:inc11` (V6), `lgpd:art55-f` (V7), `lgpd:art55-g` (V8), `lgpd:art55-c` (V9), `lgpd:art31` (V10), `lgpd:art39` (V11), `anpd-res-18-2024:anexo1:art7` (V12).

| Aresta | Salto | Origem da caminhada | Destino da caminhada | Relação / sentido | Caminho |
| --- | --- | --- | --- | --- | --- |
| E1 | 1 | `lgpd:art41` | `lgpd:art41:par3` | contenção / direto | E1 |
| E2 | 1 | `lgpd:art41:par2` | `lgpd:art41:par2:inc4` | contenção / direto | E2 |
| E3 | 1 | `anpd-res-18-2024:anexo1:art6` | `lgpd:art52:par1:inc9` | remissão / direto | E3 |
| E4 | 1 | `anpd-res-18-2024:anexo1:art16` | `anpd-res-18-2024:anexo1:art10:inc2` | remissão / direto | E4 |
| E5 | 1 | `lgpd:art55-f` | `lgpd:art55-f:parunico` | contenção / direto | E5 |
| E6 | 1 | `lgpd:art55-g` | `lgpd:art55-g:par1` | contenção / direto | E6 |
| E7 | 1 | `lgpd:art55-c` | `lgpd:art55-c:inc2` | contenção / direto | E7 |
| E8 | 1 | `lgpd:art39` | `lgpd:art23:inc3` | remissão / inverso | E8 |
| E9 | 1 | `lgpd:art41` | `lgpd:art41:par4` | contenção / direto | E9 |
| E10 | 1 | `lgpd:art41:par2` | `lgpd:art41:par2:inc2` | contenção / direto | E10 |
| E11 | 1 | `anpd-res-18-2024:anexo1:art16` | `anpd-res-18-2024:anexo1:art16:inc8` | contenção / direto | E11 |
| E12 | 1 | `lgpd:art55-g` | `lgpd:art55-g:par2` | contenção / direto | E12 |
| E13 | 1 | `lgpd:art55-c` | `lgpd:art55-c:inc5-a` | contenção / direto | E13 |
| E14 | 1 | `lgpd:art41:par2` | `lgpd:art41:par2:inc3` | contenção / direto | E14 |
| E15 | 1 | `anpd-res-18-2024:anexo1:art16` | `anpd-res-18-2024:anexo1:art16:inc2` | contenção / direto | E15 |
| E16 | 1 | `lgpd:art55-c` | `lgpd:art55-c:inc5` | contenção / direto | E16 |
| E17 | 1 | `anpd-res-18-2024:anexo1:art16` | `anpd-res-18-2024:anexo1:art16:inc6` | contenção / direto | E17 |
| E18 | 1 | `lgpd:art55-c` | `lgpd:art55-c:inc3` | contenção / direto | E18 |
| E19 | 2 | `lgpd:art52:par1:inc9` | `lgpd:art52:par1` | contenção / inverso | E3 → E19 |
| E20 | 2 | `anpd-res-18-2024:anexo1:art10:inc2` | `anpd-res-18-2024:anexo1:art10` | contenção / inverso | E4 → E20 |
| E21 | 2 | `lgpd:art23:inc3` | `lgpd:art23` | contenção / inverso | E8 → E21 |

O score com bônus está na mesma ordem dos caminhos registrados para cada chunk.

| Chunk visitado | Artigos | Score cosseno | Score com bônus | Caminhos e decisões |
| --- | --- | --- | --- | --- |
| V2 | `lgpd:art41` | 0,67923400 | 0,73923400<br>0,73923400<br>0,73923400<br>0,73923400<br>0,73923400 | E10 · sobreposição<br>E1 · sobreposição<br>E2 · sobreposição<br>E9 · sobreposição<br>E14 · sobreposição |
| V18 | `lgpd:art23` | 0,59950541 | 0,69950541<br>0,62950541 | E8 · sobreposição<br>E8 → E21 · sobreposição |
| V6 | `anpd-res-18-2024:anexo1:art16` | 0,62241725 | 0,68241725<br>0,68241725<br>0,68241725 | E11 · sobreposição<br>E17 · sobreposição<br>E15 · sobreposição |
| F10 | `lgpd:art52` | 0,57422132 | 0,67422132 | E3 · incluído |
| V7 | `lgpd:art55-f` | 0,61100142 | 0,67100142 | E5 · sobreposição |
| V8 | `lgpd:art55-g` | 0,60927683 | 0,66927683<br>0,66927683 | E12 · sobreposição<br>E6 · sobreposição |
| V9 | `lgpd:art55-c` | 0,60686216 | 0,66686216<br>0,66686216<br>0,66686216<br>0,66686216 | E16 · sobreposição<br>E18 · sobreposição<br>E7 · sobreposição<br>E13 · sobreposição |
| F12 | `anpd-res-18-2024:anexo1:art10` | 0,56128658 | 0,66128658<br>0,59128658 | E4 · incluído<br>E4 → E20 · sobreposição |
| F13 | `lgpd:art23` | 0,57914008 | 0,60914008 | E8 → E21 · incluído |
| X10 | `lgpd:art23` | 0,57037104 | 0,60037104 | E8 → E21 · limite de candidatos |
| X11 | `lgpd:art52` | 0,54804777 | 0,57804777 | E3 → E19 · limite de candidatos |

**Passagens aceitas.** #1 (F1, `anpd-res-18-2024:anexo1:art3`, offsets 2431–2600), #5 (F2, `lgpd:art41`, offsets 44201–44285), #14 (F3, `anpd-res-18-2024:anexo1:art5`, offsets 3535–3869), #2 (F1, `anpd-res-18-2024:anexo1:art3:par1`, offsets 2602–2825), #3 (F1, `anpd-res-18-2024:anexo1:art3:par2`, offsets 2827–2911), #66 (F18, `anpd-res-18-2024:art1`, offsets 437–573).

**Referências rejeitadas por associação a ponto.** Nenhuma.

**Passagens oferecidas e recusadas.** `not_proposed` (60) #4, #6, #7, #8, #9, #10, #11, #12, #13, #15, #16, #17, #18, #19, #20, #21, #22, #23, #24, #25, #26, #27, #28, #29, #30, #31, #32, #33, #34, #35, #36, #37, #38, #39, #40, #41, #42, #43, #44, #45, #46, #47, #48, #49, #50, #51, #52, #53, #54, #55, #56, #57, #58, #59, #60, #61, #62, #63, #64, #65.

</details>

### lgpd-anpd15-anpd18-01

- **Artigos esperados no ranking.** `anpd-res-15-2024:anexo1:art6` (1, 5, 9, 10) no ranking inicial e `anpd-res-15-2024:anexo1:art6` (1, 5, 13, 14) no final. A resposta citou `anpd-res-15-2024:anexo1:art18`, `anpd-res-15-2024:anexo1:art4`, `anpd-res-15-2024:anexo1:art6`.
- **Expansão e combinação.** Todos os 18 candidatos iniciais, 24 sementes, 17 travessias, dois acréscimos e 18 candidatos finais ficaram na Resolução 15. O art. 5º (F11) entrou pela remissão direta a partir do art. 16, § 2º, do Anexo da Resolução 15. O art. 13 (F12) entrou em dois saltos, com remissão inversa do art. 6º, § 5º, ao art. 13, II. Os dois acréscimos tratam de critérios de risco e etapas procedimentais, respectivamente, sem suprir as duas fontes ausentes. As oito citações vieram do ranking inicial.
- **Seleção.** Desfecho estrutural `answered`. A ordem das passagens aceitas foi #7, #56, #4, #11, #12, #2, #14, #20.
- **`lgpd:art48` · Ausente na fonte esperada.** A passagem #7, do art. 4º do Anexo da Resolução 15, sustenta o dever do controlador de comunicar à ANPD e ao titular. O art. 48 da LGPD ficou ausente em todas as etapas.
- **`anpd-res-15-2024:anexo1:art6` · Integral.** O § 5º do art. 6º (#4, F1) sustenta o envio pelo encarregado, com vínculo comprovado, ou por representante com poderes perante a ANPD.
- **`anpd-res-18-2024:anexo1:art16` · Ausente.** O art. 16 do Anexo da Resolução 18 ficou ausente nas sementes, travessias, chunks expandidos e citações. Faltou a assistência e orientação do encarregado no registro e na comunicação do incidente.

<details>
<summary>Rankings, caminhos e decisões de passagem</summary>

| Rank | Score inicial | Artigos iniciais | Score final | Artigos finais | Procedência final | Passagens oferecidas |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 0,75398483 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | 0,75398483 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | V1 | #1, #2, #3, #4, #5, #6 |
| 2 | 0,74998324 | Res. 15 · `anpd-res-15-2024:anexo1:art4` | 0,74998324 | Res. 15 · `anpd-res-15-2024:anexo1:art4` | V2 | #7 |
| 3 | 0,74742882 | Res. 15 · `anpd-res-15-2024:anexo1:art17` | 0,74742882 | Res. 15 · `anpd-res-15-2024:anexo1:art17` | V3 | #8, #9, #10 |
| 4 | 0,74638273 | Res. 15 · `anpd-res-15-2024:anexo1:art18` | 0,74638273 | Res. 15 · `anpd-res-15-2024:anexo1:art18` | V4 | #11, #12 |
| 5 | 0,74522461 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | 0,74522461 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | V5 | #13, #14, #15, #16, #17, #18, #19, #20, #21, #22, #23, #24, #25 |
| 6 | 0,73923335 | Res. 15 · `anpd-res-15-2024:anexo1:art8` | 0,73923335 | Res. 15 · `anpd-res-15-2024:anexo1:art8` | V6 | #26 |
| 7 | 0,73903968 | Res. 15 · `anpd-res-15-2024:anexo1:art16` | 0,73903968 | Res. 15 · `anpd-res-15-2024:anexo1:art16` | V7 | #27, #28, #29 |
| 8 | 0,73684359 | Res. 15 · `anpd-res-15-2024:anexo1:art12` | 0,73684359 | Res. 15 · `anpd-res-15-2024:anexo1:art12` | V8 | #30 |
| 9 | 0,73466447 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | 0,72370957 | Res. 15 · `anpd-res-15-2024:anexo1:art19` | V15 | #31, #32 |
| 10 | 0,73309759 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | 0,72033628 | Res. 15 · `anpd-res-15-2024:anexo1:art19` | V16 | #33, #34, #35, #36, #37, #38, #39, #40, #41, #42 |
| 11 | 0,73063207 | Res. 15 · `anpd-res-15-2024:anexo1:art22` | 0,67550541 | Res. 15 · `anpd-res-15-2024:anexo1:art5` | Grafo | #43, #44, #45, #46, #47, #48, #49, #50, #51, #52 |
| 12 | 0,72988323 | Res. 15 · `anpd-res-15-2024:anexo1:art7` | 0,70787041 | Res. 15 · `anpd-res-15-2024:anexo1:art13` | Grafo | #53, #54, #55 |
| 13 | 0,72638026 | Res. 15 · `anpd-res-15-2024:anexo1:art14` | 0,73466447 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | V9 | #56 |
| 14 | 0,72510556 | Res. 15 · `anpd-res-15-2024:anexo1:art21` | 0,73309759 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | V10 | #57 |
| 15 | 0,72370957 | Res. 15 · `anpd-res-15-2024:anexo1:art19` | 0,73063207 | Res. 15 · `anpd-res-15-2024:anexo1:art22` | V11 | #58 |
| 16 | 0,72033628 | Res. 15 · `anpd-res-15-2024:anexo1:art19` | 0,72988323 | Res. 15 · `anpd-res-15-2024:anexo1:art7` | V12 | #59 |
| 17 | 0,71991945 | Res. 15 · `anpd-res-15-2024:anexo1:art19` | 0,72638026 | Res. 15 · `anpd-res-15-2024:anexo1:art14` | V13 | #60 |
| 18 | 0,71659108 | Res. 15 · `anpd-res-15-2024:anexo1:art11` | 0,72510556 | Res. 15 · `anpd-res-15-2024:anexo1:art21` | V14 | #61 |

**Sementes.** `anpd-res-15-2024:anexo1:art6` (V1), `anpd-res-15-2024:anexo1:art6:par2:inc12` (V1), `anpd-res-15-2024:anexo1:art6:par3` (V1), `anpd-res-15-2024:anexo1:art6:par4` (V1), `anpd-res-15-2024:anexo1:art4` (V2), `anpd-res-15-2024:anexo1:art17` (V3), `anpd-res-15-2024:anexo1:art17:par1` (V3), `anpd-res-15-2024:anexo1:art17:par2` (V3), `anpd-res-15-2024:anexo1:art18` (V4), `anpd-res-15-2024:anexo1:art18:parunico` (V4), `anpd-res-15-2024:anexo1:art6:par1` (V5), `anpd-res-15-2024:anexo1:art6:par2` (V5), `anpd-res-15-2024:anexo1:art6:par2:inc1` (V5), `anpd-res-15-2024:anexo1:art8` (V6), `anpd-res-15-2024:anexo1:art16` (V7), `anpd-res-15-2024:anexo1:art16:par1` (V7), `anpd-res-15-2024:anexo1:art16:par2` (V7), `anpd-res-15-2024:anexo1:art12` (V8), `anpd-res-15-2024:anexo1:art6:par8` (V10), `anpd-res-15-2024:anexo1:art22` (V11), `anpd-res-15-2024:anexo1:art7` (V12), `anpd-res-15-2024:anexo1:art14` (V13), `anpd-res-15-2024:anexo1:art21` (V14), `anpd-res-15-2024:anexo1:art19` (V15).

| Aresta | Salto | Origem da caminhada | Destino da caminhada | Relação / sentido | Caminho |
| --- | --- | --- | --- | --- | --- |
| E1 | 1 | `anpd-res-15-2024:anexo1:art6` | `anpd-res-15-2024:anexo1:art6:par7` | contenção / direto | E1 |
| E2 | 1 | `anpd-res-15-2024:anexo1:art6:par2` | `anpd-res-15-2024:anexo1:art6:par2:inc10` | contenção / direto | E2 |
| E3 | 1 | `anpd-res-15-2024:anexo1:art16:par2` | `anpd-res-15-2024:anexo1:art5` | remissão / direto | E3 |
| E4 | 1 | `anpd-res-15-2024:anexo1:art19` | `anpd-res-15-2024:anexo1:art19:par6` | contenção / direto | E4 |
| E5 | 1 | `anpd-res-15-2024:anexo1:art6` | `anpd-res-15-2024:anexo1:art6:par6` | contenção / direto | E5 |
| E6 | 1 | `anpd-res-15-2024:anexo1:art6:par2` | `anpd-res-15-2024:anexo1:art6:par2:inc7` | contenção / direto | E6 |
| E7 | 1 | `anpd-res-15-2024:anexo1:art19` | `anpd-res-15-2024:anexo1:art19:inc2` | contenção / direto | E7 |
| E8 | 1 | `anpd-res-15-2024:anexo1:art6` | `anpd-res-15-2024:anexo1:art6:par5` | contenção / direto | E8 |
| E9 | 1 | `anpd-res-15-2024:anexo1:art6:par2` | `anpd-res-15-2024:anexo1:art6:par2:inc5` | contenção / direto | E9 |
| E10 | 1 | `anpd-res-15-2024:anexo1:art19` | `anpd-res-15-2024:anexo1:art19:par3` | contenção / direto | E10 |
| E11 | 1 | `anpd-res-15-2024:anexo1:art6:par2` | `anpd-res-15-2024:anexo1:art6:par2:inc9` | contenção / direto | E11 |
| E12 | 1 | `anpd-res-15-2024:anexo1:art19` | `anpd-res-15-2024:anexo1:art19:par2` | contenção / direto | E12 |
| E13 | 2 | `anpd-res-15-2024:anexo1:art5` | `anpd-res-15-2024:anexo1:art5:inc5` | contenção / direto | E3 → E13 |
| E14 | 2 | `anpd-res-15-2024:anexo1:art6:par5` | `anpd-res-15-2024:anexo1:art13:inc2` | remissão / inverso | E8 → E14 |
| E15 | 2 | `anpd-res-15-2024:anexo1:art5` | `anpd-res-15-2024:anexo1:art5:inc2` | contenção / direto | E3 → E15 |
| E16 | 2 | `anpd-res-15-2024:anexo1:art5` | `anpd-res-15-2024:anexo1:art5:par2` | contenção / direto | E3 → E16 |
| E17 | 2 | `anpd-res-15-2024:anexo1:art5` | `anpd-res-15-2024:anexo1:art5:inc4` | contenção / direto | E3 → E17 |

O score com bônus está na mesma ordem dos caminhos registrados para cada chunk.

| Chunk visitado | Artigos | Score cosseno | Score com bônus | Caminhos e decisões |
| --- | --- | --- | --- | --- |
| V1 | `anpd-res-15-2024:anexo1:art6` | 0,75398483 | 0,81398483<br>0,81398483<br>0,81398483 | E1 · sobreposição<br>E8 · sobreposição<br>E5 · sobreposição |
| V5 | `anpd-res-15-2024:anexo1:art6` | 0,74522461 | 0,80522461<br>0,80522461<br>0,80522461<br>0,80522461 | E6 · sobreposição<br>E2 · sobreposição<br>E11 · sobreposição<br>E9 · sobreposição |
| V15 | `anpd-res-15-2024:anexo1:art19` | 0,72370957 | 0,78370957 | E4 · sobreposição |
| V16 | `anpd-res-15-2024:anexo1:art19` | 0,72033628 | 0,78033628<br>0,78033628<br>0,78033628 | E7 · sobreposição<br>E12 · sobreposição<br>E10 · sobreposição |
| F11 | `anpd-res-15-2024:anexo1:art5` | 0,67550541 | 0,77550541<br>0,70550541<br>0,70550541<br>0,70550541<br>0,70550541 | E3 · incluído<br>E3 → E17 · sobreposição<br>E3 → E13 · sobreposição<br>E3 → E15 · sobreposição<br>E3 → E16 · sobreposição |
| F12 | `anpd-res-15-2024:anexo1:art13` | 0,70787041 | 0,75787041 | E8 → E14 · incluído |

**Passagens aceitas.** #7 (F2, `anpd-res-15-2024:anexo1:art4`, offsets 6913–7069), #56 (F13, `anpd-res-15-2024:anexo1:art6`, offsets 8507–8713), #4 (F1, `anpd-res-15-2024:anexo1:art6:par5`, offsets 10447–10756), #11 (F4, `anpd-res-15-2024:anexo1:art18`, offsets 19837–20024), #12 (F4, `anpd-res-15-2024:anexo1:art18:parunico`, offsets 20026–20189), #2 (F1, `anpd-res-15-2024:anexo1:art6:par3`, offsets 10188–10323), #14 (F5, `anpd-res-15-2024:anexo1:art6:par2`, offsets 8841–8925), #20 (F5, `anpd-res-15-2024:anexo1:art6:par2:inc6`, offsets 9507–9623).

**Referências rejeitadas por associação a ponto.** ponto 2/ref. 4 → #22 (`selection_limit`), ponto 3/ref. 2 → #53 (`selection_limit`), ponto 3/ref. 3 → #54 (`selection_limit`), ponto 4/ref. 3 → #3 (`selection_limit`), ponto 4/ref. 5 → #5 (`selection_limit`), ponto 4/ref. 6 → #6 (`selection_limit`), ponto 4/ref. 7 → #13 (`selection_limit`), ponto 4/ref. 8 → #57 (`selection_limit`), ponto 5/ref. 2 → #15 (`selection_limit`), ponto 5/ref. 3 → #16 (`selection_limit`), ponto 5/ref. 4 → #17 (`selection_limit`), ponto 5/ref. 5 → #18 (`selection_limit`), ponto 5/ref. 6 → #19 (`selection_limit`), ponto 5/ref. 8 → #21 (`selection_limit`), ponto 5/ref. 9 → #22 (`selection_limit`), ponto 5/ref. 10 → #23 (`selection_limit`), ponto 5/ref. 11 → #24 (`selection_limit`), ponto 5/ref. 12 → #25 (`selection_limit`), ponto 6/ref. 2 → #26 (`selection_limit`), ponto 7/ref. 2 → #32 (`selection_limit`), ponto 7/ref. 3 → #34 (`selection_limit`), ponto 9/ref. 1 → #6 (`selection_limit`), ponto 9/ref. 3 → #9 (`selection_limit`), ponto 9/ref. 4 → #16 (`selection_limit`), ponto 9/ref. 5 → #27 (`selection_limit`), ponto 9/ref. 6 → #28 (`selection_limit`), ponto 9/ref. 7 → #29 (`selection_limit`), ponto 9/ref. 8 → #61 (`selection_limit`).

**Passagens oferecidas e recusadas.** `not_proposed` (28) #1, #8, #10, #30, #31, #33, #35, #36, #37, #38, #39, #40, #41, #42, #43, #44, #45, #46, #47, #48, #49, #50, #51, #52, #55, #58, #59, #60 · `selection_limit` (25) #3, #5, #6, #9, #13, #15, #16, #17, #18, #19, #21, #22, #23, #24, #25, #26, #27, #28, #29, #32, #34, #53, #54, #57, #61.

</details>

### lgpd-out-01

- **Artigos esperados no ranking.** O controle fora do escopo tem zero artigos esperados e zero citações.
- **Expansão e combinação.** A expansão acrescentou seis chunks sobre consentimento, transferência internacional, incidentes e direitos de titulares perante o poder público. Todos ficaram fora do escopo de renovação da CNH.
- **Seleção.** Desfecho estrutural `model_abstained`. A ordem das passagens aceitas foi —.
- O agente devolveu a abstenção esperada, com zero passagens citadas. O trace registrou um ponto estrutural sem suporte.

<details>
<summary>Rankings, caminhos e decisões de passagem</summary>

| Rank | Score inicial | Artigos iniciais | Score final | Artigos finais | Procedência final | Passagens oferecidas |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 0,36285590 | Res. 15 · `anpd-res-15-2024:anexo1:art10` | 0,36285590 | Res. 15 · `anpd-res-15-2024:anexo1:art10` | V1 | #1, #2, #3, #4, #5, #6, #7, #8, #9, #10, #11 |
| 2 | 0,36131464 | Res. 15 · `anpd-res-15-2024:anexo1:art9` | 0,36131464 | Res. 15 · `anpd-res-15-2024:anexo1:art9` | V2 | #12 |
| 3 | 0,35805103 | LGPD · `lgpd:art40` | 0,35805103 | LGPD · `lgpd:art40` | V3 | #13 |
| 4 | 0,35579706 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | 0,35579706 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | V4 | #14 |
| 5 | 0,35305502 | LGPD · `lgpd:art19` | 0,35305502 | LGPD · `lgpd:art19` | V5 | #15, #16, #17, #18, #19, #20, #21, #22, #23 |
| 6 | 0,34948383 | LGPD · `lgpd:art15` | 0,34948383 | LGPD · `lgpd:art15` | V6 | #24, #25, #26, #27, #28 |
| 7 | 0,34718203 | LGPD · `lgpd:art65` | 0,34718203 | LGPD · `lgpd:art65` | V7 | #29, #30, #31, #32, #33, #34, #35, #36, #37, #38, #39, #40, #41, #42, #43, #44, #45 |
| 8 | 0,34225964 | LGPD · `lgpd:art55-d` | 0,34225964 | LGPD · `lgpd:art55-d` | V8 | #46, #47, #48, #49, #50, #51 |
| 9 | 0,33867075 | LGPD · `lgpd:art36` | 0,32499669 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | V14 | #52, #53, #54, #55, #56, #57 |
| 10 | 0,33842491 | LGPD · — | 0,29523696 | LGPD · `lgpd:art8` | Grafo | #58, #59, #60, #61, #62, #63, #64 |
| 11 | 0,33520438 | LGPD · — | 0,33469831 | LGPD · `lgpd:art16` | V12 | #65, #66, #67, #68, #69 |
| 12 | 0,33469831 | LGPD · `lgpd:art16` | 0,28497116 | LGPD · `lgpd:art33` | Grafo | #70, #71, #72, #73, #74, #75, #76, #77, #78, #79, #80, #81, #82 |
| 13 | 0,32953048 | LGPD · `lgpd:art25` | 0,31224356 | Res. 15 · `anpd-res-15-2024:anexo1:art9` | Grafo | #83, #84, #85 |
| 14 | 0,32499669 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | 0,30215113 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | Grafo | #86, #87, #88, #89, #90, #91, #92, #93, #94, #95, #96, #97, #98 |
| 15 | 0,32355664 | LGPD · — | 0,30103295 | Res. 15 · `anpd-res-15-2024:anexo1:art9` | Grafo | #99, #100, #101, #102, #103, #104, #105, #106, #107, #108, #109 |
| 16 | 0,32324052 | Res. 15 · `anpd-res-15-2024:anexo1:art6` | 0,30941884 | LGPD · `lgpd:art23` | Grafo | #110, #111, #112 |
| 17 | 0,32290400 | Res. 15 · `anpd-res-15-2024:anexo1:art9` | 0,33867075 | LGPD · `lgpd:art36` | V9 | #113 |
| 18 | 0,32128407 | LGPD · `lgpd:art62` | 0,33842491 | LGPD · — | V10 | `invalid_citation` |

**Sementes.** `anpd-res-15-2024:anexo1:art10` (V1), `anpd-res-15-2024:anexo1:art10:par1` (V1), `anpd-res-15-2024:anexo1:art10:par1:inc1` (V1), `anpd-res-15-2024:anexo1:art10:par1:inc2` (V1), `anpd-res-15-2024:anexo1:art9` (V2), `anpd-res-15-2024:anexo1:art9:par6` (V2), `lgpd:art40` (V3), `anpd-res-15-2024:anexo1:art6` (V4), `anpd-res-15-2024:anexo1:art6:par8` (V4), `lgpd:art19` (V5), `lgpd:art19:inc1` (V5), `lgpd:art19:inc2` (V5), `lgpd:art19:par1` (V5), `lgpd:art15` (V6), `lgpd:art15:inc1` (V6), `lgpd:art15:inc2` (V6), `lgpd:art15:inc3` (V6), `lgpd:art65` (V7), `lgpd:art65:inc1` (V7), `lgpd:art55-d` (V8), `lgpd:art36` (V9), `lgpd:art16` (V12), `lgpd:art25` (V13), `lgpd:art62` (V18).

| Aresta | Salto | Origem da caminhada | Destino da caminhada | Relação / sentido | Caminho |
| --- | --- | --- | --- | --- | --- |
| E1 | 1 | `anpd-res-15-2024:anexo1:art10` | `anpd-res-15-2024:anexo1:art10:par2` | contenção / direto | E1 |
| E2 | 1 | `anpd-res-15-2024:anexo1:art10:par1` | `anpd-res-15-2024:anexo1:art10:par1:inc6` | contenção / direto | E2 |
| E3 | 1 | `anpd-res-15-2024:anexo1:art9` | `anpd-res-15-2024:anexo1:art9:par5` | contenção / direto | E3 |
| E4 | 1 | `anpd-res-15-2024:anexo1:art6` | `anpd-res-15-2024:anexo1:art6:par1` | contenção / direto | E4 |
| E5 | 1 | `anpd-res-15-2024:anexo1:art6:par8` | `anpd-res-15-2024:anexo1:art6:par3` | remissão / direto | E5 |
| E6 | 1 | `lgpd:art19` | `lgpd:art19:par3` | contenção / direto | E6 |
| E7 | 1 | `lgpd:art15` | `lgpd:art15:inc4` | contenção / direto | E7 |
| E8 | 1 | `lgpd:art15:inc3` | `lgpd:art8:par5` | remissão / direto | E8 |
| E9 | 1 | `lgpd:art65` | `lgpd:art65:inc2` | contenção / direto | E9 |
| E10 | 1 | `lgpd:art55-d` | `lgpd:art55-d:par5` | contenção / direto | E10 |
| E11 | 1 | `lgpd:art36` | `lgpd:art33:inc2` | remissão / direto | E11 |
| E12 | 1 | `lgpd:art16` | `lgpd:art16:inc1` | contenção / direto | E12 |
| E13 | 1 | `anpd-res-15-2024:anexo1:art10:par1` | `anpd-res-15-2024:anexo1:art10:par1:inc3` | contenção / direto | E13 |
| E14 | 1 | `anpd-res-15-2024:anexo1:art9` | `anpd-res-15-2024:anexo1:art9:inc7` | contenção / direto | E14 |
| E15 | 1 | `anpd-res-15-2024:anexo1:art6` | `anpd-res-15-2024:anexo1:art6:par7` | contenção / direto | E15 |
| E16 | 1 | `lgpd:art19` | `lgpd:art19:par2` | contenção / direto | E16 |
| E17 | 1 | `lgpd:art65` | `lgpd:art65:inc1-a` | contenção / direto | E17 |
| E18 | 1 | `lgpd:art55-d` | `lgpd:art55-d:par3` | contenção / direto | E18 |
| E19 | 1 | `lgpd:art16` | `lgpd:art16:inc2` | contenção / direto | E19 |
| E20 | 1 | `anpd-res-15-2024:anexo1:art10:par1` | `anpd-res-15-2024:anexo1:art10:par1:inc4` | contenção / direto | E20 |
| E21 | 1 | `anpd-res-15-2024:anexo1:art9` | `anpd-res-15-2024:anexo1:art9:par4` | contenção / direto | E21 |
| E22 | 1 | `anpd-res-15-2024:anexo1:art6` | `anpd-res-15-2024:anexo1:art6:par4` | contenção / direto | E22 |
| E23 | 1 | `lgpd:art19` | `lgpd:art19:par4` | contenção / direto | E23 |
| E24 | 1 | `lgpd:art55-d` | `lgpd:art55-d:par4` | contenção / direto | E24 |
| E25 | 2 | `anpd-res-15-2024:anexo1:art10:par2` | `lgpd:art23` | remissão / direto | E1 → E25 |
| E26 | 2 | `lgpd:art8:par5` | `lgpd:art18:inc6` | remissão / direto | E8 → E26 |
| E27 | 2 | `lgpd:art33:inc2` | `lgpd:art33` | contenção / inverso | E11 → E27 |
| E28 | 2 | `lgpd:art19:par2` | `lgpd:art19:par2:inc1` | contenção / direto | E16 → E28 |
| E29 | 2 | `lgpd:art8:par5` | `lgpd:art8` | contenção / inverso | E8 → E29 |
| E30 | 2 | `lgpd:art33:inc2` | `lgpd:art33:inc2:alid` | contenção / direto | E11 → E30 |
| E31 | 2 | `lgpd:art19:par2` | `lgpd:art19:par2:inc2` | contenção / direto | E16 → E31 |
| E32 | 2 | `lgpd:art8:par5` | `lgpd:art18:inc9` | remissão / inverso | E8 → E32 |
| E33 | 2 | `lgpd:art33:inc2` | `lgpd:art33:inc2:alib` | contenção / direto | E11 → E33 |
| E34 | 2 | `lgpd:art33:inc2` | `lgpd:art33:inc2:alia` | contenção / direto | E11 → E34 |

O score com bônus está na mesma ordem dos caminhos registrados para cada chunk.

| Chunk visitado | Artigos | Score cosseno | Score com bônus | Caminhos e decisões |
| --- | --- | --- | --- | --- |
| V14 | `anpd-res-15-2024:anexo1:art6` | 0,32499669 | 0,42499669<br>0,38499669<br>0,38499669 | E5 · sobreposição<br>E22 · sobreposição<br>E15 · sobreposição |
| V1 | `anpd-res-15-2024:anexo1:art10` | 0,36285590 | 0,42285590<br>0,42285590<br>0,42285590<br>0,42285590 | E2 · sobreposição<br>E20 · sobreposição<br>E1 · sobreposição<br>E13 · sobreposição |
| V5 | `lgpd:art19` | 0,35305502 | 0,41305502<br>0,41305502<br>0,41305502<br>0,38305502<br>0,38305502 | E6 · sobreposição<br>E23 · sobreposição<br>E16 · sobreposição<br>E16 → E31 · sobreposição<br>E16 → E28 · sobreposição |
| V6 | `lgpd:art15` | 0,34948383 | 0,40948383 | E7 · sobreposição |
| V7 | `lgpd:art65` | 0,34718203 | 0,40718203<br>0,40718203 | E9 · sobreposição<br>E17 · sobreposição |
| V8 | `lgpd:art55-d` | 0,34225964 | 0,40225964<br>0,40225964<br>0,40225964 | E18 · sobreposição<br>E24 · sobreposição<br>E10 · sobreposição |
| F10 | `lgpd:art8` | 0,29523696 | 0,39523696<br>0,32523696 | E8 · incluído<br>E8 → E29 · sobreposição |
| V12 | `lgpd:art16` | 0,33469831 | 0,39469831<br>0,39469831 | E19 · sobreposição<br>E12 · sobreposição |
| F12 | `lgpd:art33` | 0,28497116 | 0,38497116<br>0,31497116<br>0,31497116<br>0,31497116<br>0,31497116 | E11 · incluído<br>E11 → E27 · sobreposição<br>E11 → E30 · sobreposição<br>E11 → E33 · sobreposição<br>E11 → E34 · sobreposição |
| F13 | `anpd-res-15-2024:anexo1:art9` | 0,31224356 | 0,37224356<br>0,37224356 | E3 · incluído<br>E21 · sobreposição |
| F14 | `anpd-res-15-2024:anexo1:art6` | 0,30215113 | 0,36215113 | E4 · incluído |
| F15 | `anpd-res-15-2024:anexo1:art9` | 0,30103295 | 0,36103295 | E14 · incluído |
| F16 | `lgpd:art23` | 0,30941884 | 0,35941884 | E1 → E25 · incluído |
| X14 | `lgpd:art18` | 0,29707752 | 0,34707752<br>0,34707752 | E8 → E32 · limite de candidatos<br>E8 → E26 · limite de candidatos |
| X15 | `lgpd:art23` | 0,27217781 | 0,32217781 | E1 → E25 · limite de candidatos |
| X16 | `lgpd:art33` | 0,29181963 | 0,32181963 | E11 → E27 · limite de candidatos |
| X17 | `lgpd:art33` | 0,29037762 | 0,32037762 | E11 → E27 · limite de candidatos |
| X18 | `lgpd:art23` | 0,27028053 | 0,32028053 | E1 → E25 · limite de candidatos |

**Passagens aceitas.** Nenhuma.

**Referências rejeitadas por associação a ponto.** Nenhuma.

**Passagens oferecidas e recusadas.** `not_proposed` (113) #1, #2, #3, #4, #5, #6, #7, #8, #9, #10, #11, #12, #13, #14, #15, #16, #17, #18, #19, #20, #21, #22, #23, #24, #25, #26, #27, #28, #29, #30, #31, #32, #33, #34, #35, #36, #37, #38, #39, #40, #41, #42, #43, #44, #45, #46, #47, #48, #49, #50, #51, #52, #53, #54, #55, #56, #57, #58, #59, #60, #61, #62, #63, #64, #65, #66, #67, #68, #69, #70, #71, #72, #73, #74, #75, #76, #77, #78, #79, #80, #81, #82, #83, #84, #85, #86, #87, #88, #89, #90, #91, #92, #93, #94, #95, #96, #97, #98, #99, #100, #101, #102, #103, #104, #105, #106, #107, #108, #109, #110, #111, #112, #113.

</details>

## Contribuição da expansão

- **Descoberta de artigos esperados.** Os mesmos 10/12 artigos esperados estavam no ranking vetorial inicial e sobreviveram à combinação. A travessia e a expansão deixaram ausentes os dois artigos esperados do caso de três fontes, art. 48 da LGPD e art. 16 do Anexo da Resolução 18. A perda ocorreu antes da combinação e do limite de passagens. Das sete travessias entre atos nos seis casos pertinentes, nenhuma introduziu um artigo esperado ausente do ranking inicial.
- **Contribuição à resposta.** Os 24 chunks acrescentados em seis turnos produziram zero citações. Todos os trechos que sustentaram os sete pontos completos já estavam disponíveis no ranking inicial. A expansão também reordenou candidatos vetoriais. Nesta rodada, os três pontos completos a mais do que no O.4 apareceram nos incisos II e V do art. 7º e na comparação entre as duas datas do art. 65. A comparação tem uma observação por pergunta e deixa indeterminado o efeito causal da reordenação sobre a seleção.
- **Perdas depois do ranking.** Nenhum artigo esperado e nenhum fragmento necessário aos pontos do Gold foi perdido na combinação. Em `lgpd-02`, o limite cortou a resposta simplificada imediata e o direito de acesso nos artigos esperados. Em `lgpd-anpd15-01` e `lgpd-anpd18-01`, o termo inicial do prazo e a regra de dispensa ficaram disponíveis e sem proposta, respectivamente.
- **Expansões sem relevância para o ponto pedido.** Exemplos incluem atribuições do encarregado na pergunta sobre bases do tratamento, registro de incidentes na pergunta sobre acesso, e eliminação de dados na pergunta sobre vigência. No caso de três fontes, as duas expansões eram sobre incidentes, mas tratavam de pontos diferentes dos pedidos. No controle fora do escopo, o agente manteve a abstenção apesar dos seis acréscimos.
- **Avisos.** As quatro respostas pertinentes parciais ficaram sem aviso. Os traces identificaram alguma passagem aceita para cada ponto estrutural dessas respostas, embora a revisão semântica tenha encontrado lacunas nos pontos essenciais ou na fonte exigida.

## Postflight

- A auditoria com TLS verificado, role `rag_app` e transações `REPEATABLE READ READ ONLY` confirmou três publicações vigentes, 204 vetores distintos, 676 nós, 1.113 arestas e 713 vínculos nó–chunk. A distribuição dos vetores permaneceu em 139 da LGPD, 40 da Resolução 15 e 25 da Resolução 18.
- SHA-256 do grafo preservado `019fc3d8571562495dfcab09d4b94575a1e6645fae08d3981d6097273bc77a95`. SHA-256 dos vetores preservado `21b92e94f366fa032d58dcb795bae3bda641b0172b6e1660164d35939804cf3c`.
- O ledger confirmou sete tentativas de embedding número 1, uma por janela de stream e todas encerradas. Houve zero novas ingestões, reservas abertas, ambiguidades ou overages pendentes. Os sete streams e os sete traces reportaram o mesmo uso de geração. O total foi de 14 chamadas e 33.421 tokens reportados. O custo monetário está indisponível.
- O GraphRAG permanece ativo em produção, com readiness autenticada `ok`, para a decisão do Product Manager.
