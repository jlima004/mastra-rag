# Step Q.3 · Avaliação hospedada do GraphRAG refinado

**Síntese para o Product Manager.** O Q.3 obteve Recall@18 de 88,89%, recuperou 10/12 artigos esperados e sustentou 6/13 pontos. Entregou 2/6 respostas pertinentes completas e 0/3 multidocumentais completas. A expansão acrescentou 16 ocorrências de chunks ao ranking final e produziu 0 citações desses acréscimos.

## Preflight e execução

- O Mastra Cloud serviu a branch master no commit `f032a6d7432ec799085205c2fd53fa51f8ded110`. O PR #54 estava integrado, o CI passou e a readiness autenticada respondeu HTTP 200 com estado `ok`. O Opera abriu o Studio autenticado e confirmou no inventário de produção `RAG_RETRIEVAL_STRATEGY=graph` e K=18. [PR #54](https://github.com/jlima004/mastra-rag/pull/54)
- A auditoria em transação somente leitura, com a role `rag_app` e CA e hostname verificados, confirmou três publicações vigentes, 204 vetores válidos e distintos (139 da LGPD, 40 da Res. 15 e 25 da Res. 18), 676 nós, 1.113 arestas, 713 vínculos nó–chunk e zero pendências no ledger. As impressões digitais coincidiam com as listadas no postflight. [Configuração TLS do Supabase](https://supabase.com/docs/guides/platform/ssl-enforcement)
- As sete perguntas originais foram enviadas em ordem, uma vez cada, pelo endpoint autenticado `POST /api/agents/rag/stream`, com o corpus inteiro, em 13 de dezembro de 2026 entre 15:09:30 e 15:11:57 no horário de São Paulo. A primeira pergunta integrou a cota e seu trace confirmou que a expansão estava ativa antes dos seis envios seguintes. Sete streams HTTP 200 foram correlacionados pelo identificador do próprio turno. [Gold v3](gold-v3.jsonl)
- O espaço ativo usou `text-embedding-3-small`. A geração efetiva confirma `gpt-4.1-mini`, único modelo aceito naquele commit quando o segredo de configuração coincide com o valor exigido pelo servidor. Valeram K final 18, dois saltos, oito passagens distintas, 768 tokens de saída e zero retries de inferência. [Retrieval do Step P](../../docs/rag/step-p-graphrag.md) · [Refinamentos offline do Q](step-q-report.md)

## Comparação hospedada

Recall@18 é a média por pergunta da fração de artigos esperados recuperados. O MRR usa o primeiro rank com artigo esperado. Ambos excluem o controle fora do escopo. Cada ponto exige todos os componentes pedidos na fonte esperada. A fidelidade verifica o trecho literal, a procedência efetiva, o título, o rótulo legal e os offsets UTF-16. A latência do agente vem do span raiz e a do cliente mede o intervalo do despacho ao fim do stream. [O.4](step-o-report.md) · [P.4](step-p-report.md) · [Procedência da LGPD](../../docs/rag/step-o-lgpd.md)

| Métrica | O.4 Vector RAG | P.4 GraphRAG | Q.3 GraphRAG refinado | Meta Q.3 | Δ vs. O.4 / P.4 |
| --- | --- | --- | --- | --- | --- |
| Recall@18 médio | 88,89% | 88,89% | 88,89% | 100% | 0,00 p.p. / 0,00 p.p. |
| MRR | 0,75 | 0,75 | 0,79 | ≥ 0,75 | +0,04 / +0,04 |
| Artigos esperados recuperados | 10/12 | 10/12 | 10/12 | 12/12 | 0 / 0 |
| Artigos esperados citados | 10/12 | 10/12 | 10/12 | — | 0 / 0 |
| Artigos esperados com sustentação integral | 4/12 | 6/12 | 5/12 | — | +1 / -1 |
| Pontos essenciais completos | 4/13 | 7/13 | 6/13 | ≥ 10/13 | +2 / -1 |
| Respostas pertinentes completas | 0/6 | 2/6 | 2/6 | ≥ 4/6 | +2 / 0 |
| Abstenções indevidas | 0/6 | 0/6 | 0/6 | — | 0 / 0 |
| Multidocumentais com todas as fontes esperadas citadas | 2/3 | 2/3 | 2/3 | — | 0 / 0 |
| Multidocumentais com ao menos um ponto integral por fonte esperada | 1/3 | 1/3 | 0/3 | — | -1 / -1 |
| Multidocumentais completas | 0/3 | 0/3 | 0/3 | ≥ 2/3 | 0 / 0 |
| Fidelidade das citações | 47/47 (100%) | 46/46 (100%) | 40/40 (100%) | 100% | 0,00 p.p. / 0,00 p.p. |
| Abstenção esperada | 1/1 | 1/1 | 1/1 | 1/1 | 0 / 0 |
| Respostas parciais corretamente sinalizadas | 1/6 | 0/4 | 3/4 | — | +2 / +3 avisos corretos |
| Falsos avisos de parcialidade | 0 | 0 | 1 | — | +1 / +1 |
| Latência mediana no cliente | 17,08 s | 14,92 s | 17,15 s | Medir | +0,37% / +14,96% |
| Latência mediana no agente | 15,14 s | 14,28 s | 16,96 s | Medir | +12,01% / +18,81% |
| Embedding, chamadas / tokens | 7 / 238 | 7 / 238 | 7 / 238 | ≤ 7 chamadas | 0 / 0 tokens |
| Geração, chamadas / entrada / saída | 7 / 28.016 / 1.478 | 7 / 31.952 / 1.231 | 7 / 34.750 / 1.200 | ≤ 7 chamadas | entrada +24,04% / +8,76% · saída -18,81% / -2,52% |
| Tokens totais reportados | 29.732 | 33.421 | 36.188 | Medir | +21,71% / +8,28% |
| Chamadas pagas | 14 | 14 | 14 | ≤ 14 | 0 / 0 |

O ranking diversificado do Q.3, anterior à expansão, obteve Recall@18 de 88,89%, MRR de 0,79 e 10/12 artigos esperados recuperados. O ranking final obteve 88,89%, 0,79 e 10/12, respectivamente. O ranking global bruto do Q.3 ficou indisponível nos traces. O ranking inicial desta rodada incorpora as buscas por publicação e a ordenação complementar. O P.4 partia de uma busca global.

## Resultados individuais

| Pergunta | Resultado | Pontos | Artigos D → F | Primeiro rank D → F | Aviso | Citações fiéis | Agente / cliente | Embedding | Geração entrada / saída / total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `lgpd-01` | Completa | 2/2 | 1/1 → 1/1 | 1 → 1 | Sim | 8/8 | 20,84 s / 21,77 s | 37 | 6.916 / 246 / 7.162 |
| `lgpd-02` | Parcial | 1/2 | 2/2 → 2/2 | 1 → 1 | Sim | 8/8 | 20,00 s / 20,15 s | 37 | 6.390 / 255 / 6.645 |
| `lgpd-03` | Completa | 1/1 | 1/1 → 1/1 | 4 → 4 | Não | 3/3 | 16,14 s / 16,50 s | 28 | 4.556 / 65 / 4.621 |
| `lgpd-anpd15-01` | Parcial | 1/3 | 3/3 → 3/3 | 1 → 1 | Sim | 8/8 | 20,67 s / 20,89 s | 49 | 5.016 / 296 / 5.312 |
| `lgpd-anpd18-01` | Parcial | 1/2 | 2/2 → 2/2 | 1 → 1 | Não | 5/5 | 15,46 s / 15,65 s | 29 | 4.143 / 124 / 4.267 |
| `lgpd-anpd15-anpd18-01` | Parcial | 0/3 | 1/3 → 1/3 | 2 → 2 | Sim | 8/8 | 16,96 s / 17,15 s | 37 | 3.463 / 182 / 3.645 |
| `lgpd-out-01` | Abstenção esperada | — | — | — | Não | — | 13,86 s / 14,14 s | 21 | 4.266 / 32 / 4.298 |

D indica o ranking diversificado pré-expansão e F indica o ranking final. As referências E e # identificam arestas e passagens no turno. Os scores são de similaridade cosseno. A posição final também considera a ordenação complementar e os bônus da expansão.

### lgpd-01

- **Candidatos e sementes por documento.** D tem LGPD 18 / Res. 15 0 / Res. 18 0. Sementes têm LGPD 24 / Res. 15 0 / Res. 18 0. F tem LGPD 18 / Res. 15 0 / Res. 18 0.
- `lgpd:art7` aparece em D 1, 15 e em F 1. Citações #1 (D1 → F1), #2 (D1 → F1), #5 (D1 → F1).
- **Seleção.** Desfecho estrutural `partial`. Passagens aceitas, em ordem de resposta, #1, #2, #5, #19, #12, #17, #14, #29. Citações de chunks acrescentados pelo grafo —.
- `lgpd:art7` · **Integral.** Os incisos I e II apresentados em #1 e #2 distinguem consentimento de cumprimento de obrigação legal ou regulatória pelo controlador.
- `lgpd:art7` · **Integral.** O inciso V (#5) cobre execução de contrato ou procedimentos preliminares e explicita que o titular deve ser parte e ter feito o pedido.
- O aviso foi falso em relação ao Gold. O trace marcou lacunas em pontos mais amplos, mas as duas hipóteses pedidas e suas condições estavam nas citações entregues.

<details>
<summary>Rankings, caminhos e decisões de passagem</summary>

| Rank | D · documento, artigos e score | F · documento, artigos e score | Origem em F | Passagens oferecidas |
| --- | --- | --- | --- | --- |
| 1 | LGPD · `lgpd:art7` · 0,73048944 | LGPD · `lgpd:art7` · 0,73048944 | D1 | #1, #2, #3, #4, #5, #6, #7, #8, #9, #10, #11 |
| 2 | LGPD · `lgpd:art8` · 0,75496626 | LGPD · `lgpd:art8` · 0,75496626 | D2 | #12, #13, #14, #15, #16, #17, #18 |
| 3 | LGPD · `lgpd:art11` · 0,72676732 | LGPD · `lgpd:art11` · 0,72676732 | D3 | #19, #20, #21, #22, #23, #24, #25, #26, #27, #28 |
| 4 | LGPD · `lgpd:art9` · 0,73103865 | LGPD · `lgpd:art9` · 0,73103865 | D4 | #29, #30, #31, #32, #33, #34, #35, #36, #37, #38, #39 |
| 5 | LGPD · `lgpd:art18` · 0,72898904 | LGPD · `lgpd:art18` · 0,72898904 | D5 | #40, #41, #42, #43, #44, #45, #46, #47, #48, #49, #50, #51, #52 |
| 6 | LGPD · `lgpd:art19` · 0,70078214 | LGPD · `lgpd:art19` · 0,70078214 | D6 | #53, #54, #55, #56, #57, #58, #59, #60, #61 |
| 7 | LGPD · `lgpd:art5` · 0,68585866 | LGPD · `lgpd:art5` · 0,68585866 | D7 | #62, #63, #64, #65, #66, #67, #68 |
| 8 | LGPD · `lgpd:art6` · 0,69822320 | LGPD · `lgpd:art6` · 0,69822320 | D8 | #69, #70, #71, #72, #73, #74, #75, #76, #77 |
| 9 | LGPD · `lgpd:art14` · 0,68304003 | LGPD · `lgpd:art14` · 0,68304003 | D9 | #78, #79, #80, #81, #82, #83, #84 |
| 10 | LGPD · `lgpd:art27` · 0,68272209 | LGPD · `lgpd:art27` · 0,68272209 | D10 | #85, #86, #87, #88, #89 |
| 11 | LGPD · `lgpd:art10` · 0,68939794 | LGPD · `lgpd:art10` · 0,68939794 | D11 | #90, #91, #92, #93, #94, #95 |
| 12 | LGPD · `lgpd:art20` · 0,68686823 | LGPD · `lgpd:art20` · 0,68686823 | D12 | #96, #97, #98, #99 |
| 13 | LGPD · `lgpd:art50` · 0,68344289 | LGPD · `lgpd:art50` · 0,68344289 | D13 | #100, #101, #102, #103, #104, #105 |
| 14 | LGPD · `lgpd:art23` · 0,68314110 | LGPD · `lgpd:art23` · 0,68314110 | D14 | #106, #107, #108, #109, #110, #111 |
| 15 | LGPD · `lgpd:art7` · 0,70946684 | LGPD · `lgpd:art26` · 0,65672353 | Grafo | #112, #113, #114, #115, #116, #117, #118, #119 |
| 16 | LGPD · `lgpd:art4` · 0,66829225 | LGPD · `lgpd:art4` · 0,66829225 | D16 | #120, #121, #122, #123, #124, #125, #126, #127, #128, #129, #130, #131, #132 |
| 17 | LGPD · `lgpd:art29` · 0,68308598 | LGPD · `lgpd:art29` · 0,68308598 | D17 | #133 |
| 18 | LGPD · `lgpd:art3` · 0,66797022 | LGPD · `lgpd:art3` · 0,66797022 | D18 | #134, #135, #136, #137, #138, #139 |

**Sementes.** `lgpd:art8` (D2), `lgpd:art7` (D1), `lgpd:art9` (D4), `lgpd:art18` (D5), `lgpd:art11` (D3), `lgpd:art19` (D6), `lgpd:art27` (D10), `lgpd:art23` (D14), `lgpd:art20` (D12), `lgpd:art50` (D13), `lgpd:art6` (D8), `lgpd:art10` (D11), `lgpd:art19:par3` (D6), `lgpd:art7:inc5` (D1), `lgpd:art7:inc9` (D1), `lgpd:art9:par2` (D4), `lgpd:art11:inc2:alig` (D3), `lgpd:art11:par1` (D3), `lgpd:art7:inc4` (D1), `lgpd:art8:par3` (D2), `lgpd:art8:par4` (D2), `lgpd:art8:par6` (D2), `lgpd:art18:inc6` (D5), `lgpd:art11:inc2` (D3)

| Aresta | Salto | Origem | Destino | Relação / sentido | Caminho |
| --- | --- | --- | --- | --- | --- |
| E1 | 1 | `lgpd:art8` | `lgpd:art7:inc1` | remissão / direto | E1 |
| E2 | 1 | `lgpd:art18:inc6` | `lgpd:art16` | remissão / direto | E2 |
| E3 | 1 | `lgpd:art7` | `lgpd:art60` | remissão / inverso | E3 |
| E4 | 1 | `lgpd:art23` | `anpd-res-15-2024:anexo1:art10:par2` | remissão / inverso | E4 |
| E5 | 1 | `lgpd:art18` | `lgpd:art9:par3` | remissão / inverso | E5 |
| E6 | 1 | `lgpd:art6` | `lgpd:art26` | remissão / inverso | E6 |
| E7 | 1 | `lgpd:art9` | `lgpd:art9:par1` | contenção / direto | E7 |
| E8 | 1 | `lgpd:art11` | `lgpd:art11:par4` | contenção / direto | E8 |
| E9 | 1 | `lgpd:art19` | `lgpd:art19:inc2` | contenção / direto | E9 |
| E10 | 1 | `lgpd:art20` | `lgpd:art20:par2` | contenção / direto | E10 |
| E11 | 1 | `lgpd:art11:inc2` | `lgpd:art11:inc2:alic` | contenção / direto | E11 |
| E12 | 1 | `lgpd:art27` | `lgpd:art27:inc2` | contenção / direto | E12 |
| E13 | 1 | `lgpd:art50` | `lgpd:art50:par1` | contenção / direto | E13 |
| E14 | 1 | `lgpd:art10` | `lgpd:art10:par1` | contenção / direto | E14 |
| E15 | 1 | `lgpd:art7` | `lgpd:art7:par5` | contenção / direto | E15 |
| E16 | 1 | `lgpd:art23` | `lgpd:art23:inc1` | contenção / direto | E16 |
| E17 | 1 | `lgpd:art18` | `lgpd:art14:par2` | remissão / inverso | E17 |
| E18 | 1 | `lgpd:art6` | `lgpd:art46:par1` | remissão / inverso | E18 |
| E19 | 1 | `lgpd:art18:inc6` | `lgpd:art8:par5` | remissão / inverso | E19 |
| E20 | 1 | `lgpd:art19` | `lgpd:art19:par1` | contenção / direto | E20 |
| E21 | 1 | `lgpd:art11` | `lgpd:art11:inc1` | contenção / direto | E21 |
| E22 | 1 | `lgpd:art10` | `lgpd:art10:inc2` | contenção / direto | E22 |
| E23 | 1 | `lgpd:art11:inc2` | `lgpd:art11:inc2:alia` | contenção / direto | E23 |
| E24 | 1 | `lgpd:art27` | `lgpd:art27:inc1` | contenção / direto | E24 |
| E25 | 2 | `lgpd:art14:par2` | `lgpd:art14:par1` | remissão / direto | E17 → E25 |
| E26 | 2 | `lgpd:art11:par4` | `lgpd:art11:par5` | remissão / direto | E8 → E26 |
| E27 | 2 | `lgpd:art20:par2` | `lgpd:art20:par1` | remissão / direto | E10 → E27 |
| E28 | 2 | `anpd-res-15-2024:anexo1:art10:par2` | `anpd-res-15-2024:anexo1:art10` | contenção / inverso | E4 → E28 |
| E29 | 2 | `lgpd:art46:par1` | `lgpd:art46` | contenção / inverso | E18 → E29 |
| E30 | 2 | `lgpd:art8:par5` | `lgpd:art15:inc3` | remissão / inverso | E19 → E30 |
| E31 | 2 | `lgpd:art16` | `lgpd:art16:inc2` | contenção / direto | E2 → E31 |
| E32 | 2 | `lgpd:art26` | `lgpd:art26:par1` | contenção / direto | E6 → E32 |
| E33 | 2 | `lgpd:art23:inc1` | `lgpd:art33:inc7` | remissão / inverso | E16 → E33 |
| E34 | 2 | `lgpd:art14:par2` | `lgpd:art14` | contenção / inverso | E17 → E34 |
| E35 | 2 | `lgpd:art23:inc1` | `lgpd:art11:par2` | remissão / inverso | E16 → E35 |
| E36 | 2 | `lgpd:art8:par5` | `lgpd:art18:inc9` | remissão / inverso | E19 → E36 |
| E37 | 2 | `lgpd:art16` | `lgpd:art16:inc1` | contenção / direto | E2 → E37 |
| E38 | 2 | `lgpd:art26` | `lgpd:art26:par2` | contenção / direto | E6 → E38 |
| E39 | 2 | `lgpd:art11:par4` | `lgpd:art11:par4:inc1` | contenção / direto | E8 → E39 |
| E40 | 2 | `lgpd:art16` | `lgpd:art16:inc4` | contenção / direto | E2 → E40 |
| E41 | 2 | `lgpd:art11:par4` | `lgpd:art11:par4:inc2` | contenção / direto | E8 → E41 |
| E42 | 2 | `lgpd:art16` | `lgpd:art16:inc3` | contenção / direto | E2 → E42 |

**Chunks acrescentados ao ranking final.**

| Rank final | Artigos | Cosseno | Cosseno com bônus | Caminho | Passagens aceitas |
| --- | --- | --- | --- | --- | --- |
| F15 | `lgpd:art26` | 0,65672353 | 0,72172353 | E6 | — |

Decisões da expansão por caminho e chunk · selecionadas 1, sobreposição 33, similaridade ou relevância insuficientes 2, limite do ranking 6.

- `not_proposed` (126) #3, #4, #6, #7, #8, #9, #10, #11, #13, #15, #16, #18, #20, #22, #23, #24, #25, #26, #27, #28, #30, #31, #32, #33, #34, #35, #36, #39, #40, #41, #42, #43, #44, #45, #46, #47, #49, #50, #51, #52, #53, #54, #55, #56, #57, #58, #59, #60, #61, #62, #63, #65, #66, #67, #68, #69, #70, #71, #72, #73, #74, #75, #76, #77, #78, #79, #80, #81, #82, #83, #84, #85, #86, #87, #88, #89, #90, #91, #92, #93, #94, #95, #96, #97, #98, #99, #100, #101, #102, #103, #104, #105, #106, #107, #108, #109, #110, #111, #112, #113, #114, #115, #116, #117, #118, #119, #120, #121, #122, #123, #124, #125, #126, #127, #128, #129, #130, #131, #132, #133, #134, #135, #136, #137, #138, #139.
- `selection_limit` (5) #21, #37, #38, #48, #64.
- Associações rejeitadas por ponto estrutural · ponto 1 #21 · ponto 3 #21 · ponto 5 #64 · ponto 6 #48 · ponto 8 #37, #38.

</details>

### lgpd-02

- **Candidatos e sementes por documento.** D tem LGPD 16 / Res. 15 1 / Res. 18 1. Sementes têm LGPD 14 / Res. 15 5 / Res. 18 5. F tem LGPD 15 / Res. 15 2 / Res. 18 1.
- `lgpd:art18` aparece em D 2, 5 e em F 2, 12. Citações #10 (D2 → F2), #19 (D2 → F2).
- `lgpd:art19` aparece em D 1 e em F 1. Citações #1 (D1 → F1), #3 (D1 → F1), #2 (D1 → F1), #4 (D1 → F1).
- **Seleção.** Desfecho estrutural `partial`. Passagens aceitas, em ordem de resposta, #1, #3, #2, #10, #4, #19, #23, #101. Citações de chunks acrescentados pelo grafo —.
- `lgpd:art18` · **Parcial.** #10 comprova a confirmação do tratamento. O inciso II, que assegura o acesso, foi proposto como #11 e rejeitado pelo limite de passagens.
- `lgpd:art19` · **Integral.** #1–#3 cobrem a forma simplificada imediata, a declaração em 15 dias, seu conteúdo e a ressalva de segredo comercial e industrial.

<details>
<summary>Rankings, caminhos e decisões de passagem</summary>

| Rank | D · documento, artigos e score | F · documento, artigos e score | Origem em F | Passagens oferecidas |
| --- | --- | --- | --- | --- |
| 1 | LGPD · `lgpd:art19` · 0,63621002 | LGPD · `lgpd:art19` · 0,63621002 | D1 | #1, #2, #3, #4, #5, #6, #7, #8, #9 |
| 2 | LGPD · `lgpd:art18` · 0,61117343 | LGPD · `lgpd:art18` · 0,61117343 | D2 | #10, #11, #12, #13, #14, #15, #16, #17, #18, #19, #20, #21, #22 |
| 3 | LGPD · `lgpd:art9` · 0,58287403 | LGPD · `lgpd:art9` · 0,58287403 | D3 | #23, #24, #25, #26, #27, #28, #29, #30, #31, #32, #33 |
| 4 | LGPD · `lgpd:art20` · 0,57332049 | LGPD · `lgpd:art20` · 0,57332049 | D4 | #34, #35, #36, #37 |
| 5 | LGPD · `lgpd:art18` · 0,60333832 | Res. 15 · `anpd-res-15-2024:anexo1:art2` · 0,49859018 | D7 | #38, #39, #40, #41, #42, #43, #44, #45 |
| 6 | LGPD · `lgpd:art23` · 0,55052993 | LGPD · `lgpd:art15` · 0,53251750 | D8 | #46, #47, #48, #49, #50 |
| 7 | Res. 15 · `anpd-res-15-2024:anexo1:art2` · 0,49859018 | LGPD · `lgpd:art48` · 0,51713668 | D10 | #51, #52, #53, #54, #55, #56, #57, #58, #59, #60, #61, #62 |
| 8 | LGPD · `lgpd:art15` · 0,53251750 | LGPD · `lgpd:art8` · 0,53155366 | D13 | #63, #64, #65, #66, #67, #68, #69 |
| 9 | LGPD · `lgpd:art55-j` · 0,52126748 | Res. 18 · `anpd-res-18-2024:anexo1:art2` · 0,46910777 | D15 | #70, #71, #72, #73, #74, #75, #76, #77, #78 |
| 10 | LGPD · `lgpd:art48` · 0,51713668 | LGPD · `lgpd:art10` · 0,50851404 | D16 | #79, #80, #81, #82, #83, #84 |
| 11 | LGPD · — · 0,54262999 | LGPD · `lgpd:art11` · 0,50922943 | D18 | #85, #86, #87, #88, #89, #90, #91, #92, #93, #94 |
| 12 | LGPD · `lgpd:art7` · 0,52435983 | LGPD · `lgpd:art18` · 0,60333832 | D5 | #95, #96, #97, #98, #99, #100 |
| 13 | LGPD · `lgpd:art8` · 0,53155366 | LGPD · `lgpd:art23` · 0,55052993 | D6 | #101, #102, #103 |
| 14 | LGPD · — · 0,53823415 | LGPD · `lgpd:art14` · 0,49369010 | Grafo | #104, #105, #106, #107, #108, #109, #110 |
| 15 | Res. 18 · `anpd-res-18-2024:anexo1:art2` · 0,46910777 | LGPD · `lgpd:art7` · 0,52150229 | Grafo | #111, #112, #113, #114, #115, #116 |
| 16 | LGPD · `lgpd:art10` · 0,50851404 | LGPD · `lgpd:art60` · 0,48895535 | Grafo | #117, #118 |
| 17 | LGPD · — · 0,53139102 | Res. 15 · `anpd-res-15-2024:anexo1:art10` · 0,47325381 | Grafo | #119, #120, #121, #122, #123, #124, #125, #126, #127, #128, #129 |
| 18 | LGPD · `lgpd:art11` · 0,50922943 | LGPD · `lgpd:art16` · 0,51454189 | Grafo | #130, #131, #132, #133, #134 |

**Sementes.** `lgpd:art18` (D2), `anpd-res-15-2024:anexo1:art2` (D7), `anpd-res-18-2024:anexo1:art2` (D15), `lgpd:art9` (D3), `lgpd:art20` (D4), `lgpd:art23` (D6), `lgpd:art19` (D1), `lgpd:art15` (D8), `lgpd:art48` (D10), `lgpd:art7` (D12), `lgpd:art10` (D16), `lgpd:art55-j` (D9), `lgpd:art19:inc2` (D1), `anpd-res-15-2024:anexo1:art2:inc1` (D7), `anpd-res-18-2024:anexo1:art2:inc6` (D15), `lgpd:art19:par1` (D1), `anpd-res-15-2024:anexo1:art2:inc5` (D7), `anpd-res-18-2024:anexo1:art2:inc7` (D15), `lgpd:art19:par3` (D1), `anpd-res-15-2024:anexo1:art2:inc6` (D7), `anpd-res-18-2024:anexo1:art2:inc3` (D15), `lgpd:art18:inc4` (D2), `anpd-res-15-2024:anexo1:art2:inc7` (D7), `anpd-res-18-2024:anexo1:art2:inc8` (D15)

| Aresta | Salto | Origem | Destino | Relação / sentido | Caminho |
| --- | --- | --- | --- | --- | --- |
| E1 | 1 | `lgpd:art23` | `anpd-res-15-2024:anexo1:art10:par2` | remissão / inverso | E1 |
| E2 | 1 | `lgpd:art48` | `anpd-res-15-2024:anexo1:art1` | remissão / inverso | E2 |
| E3 | 1 | `lgpd:art18` | `lgpd:art14:par2` | remissão / inverso | E3 |
| E4 | 1 | `lgpd:art9` | `lgpd:art11:inc2:alig` | remissão / inverso | E4 |
| E5 | 1 | `lgpd:art7` | `lgpd:art60` | remissão / inverso | E5 |
| E6 | 1 | `lgpd:art55-j` | `lgpd:art55-j:inc4` | contenção / direto | E6 |
| E7 | 1 | `lgpd:art20` | `lgpd:art20:par2` | contenção / direto | E7 |
| E8 | 1 | `lgpd:art15` | `lgpd:art15:inc1` | contenção / direto | E8 |
| E9 | 1 | `lgpd:art10` | `lgpd:art10:par1` | contenção / direto | E9 |
| E10 | 1 | `anpd-res-18-2024:anexo1:art2` | `anpd-res-18-2024:anexo1:art2:inc4` | contenção / direto | E10 |
| E11 | 1 | `lgpd:art19` | `lgpd:art19:par2` | contenção / direto | E11 |
| E12 | 1 | `lgpd:art18` | `lgpd:art9:par3` | remissão / inverso | E12 |
| E13 | 1 | `lgpd:art7` | `lgpd:art7:inc9` | contenção / direto | E13 |
| E14 | 1 | `lgpd:art9` | `lgpd:art8:par6` | remissão / inverso | E14 |
| E15 | 1 | `lgpd:art23` | `lgpd:art23:inc1` | contenção / direto | E15 |
| E16 | 1 | `lgpd:art48` | `lgpd:art48:par3` | contenção / direto | E16 |
| E17 | 1 | `lgpd:art10` | `lgpd:art10:inc2` | contenção / direto | E17 |
| E18 | 1 | `lgpd:art55-j` | `lgpd:art55-j:inc18` | contenção / direto | E18 |
| E19 | 1 | `anpd-res-18-2024:anexo1:art2` | `anpd-res-18-2024:anexo1:art2:inc2` | contenção / direto | E19 |
| E20 | 1 | `lgpd:art20` | `lgpd:art20:par1` | contenção / direto | E20 |
| E21 | 1 | `lgpd:art19` | `lgpd:art19:par4` | contenção / direto | E21 |
| E22 | 1 | `lgpd:art15` | `lgpd:art15:inc3` | contenção / direto | E22 |
| E23 | 1 | `lgpd:art7` | `lgpd:art7:par7` | contenção / direto | E23 |
| E24 | 1 | `lgpd:art18` | `lgpd:art9:inc7` | remissão / inverso | E24 |
| E25 | 2 | `lgpd:art14:par2` | `lgpd:art14:par1` | remissão / direto | E3 → E25 |
| E26 | 2 | `lgpd:art60` | `lgpd:art16` | remissão / direto | E5 → E26 |
| E27 | 2 | `lgpd:art15:inc3` | `lgpd:art8:par5` | remissão / direto | E22 → E27 |
| E28 | 2 | `anpd-res-15-2024:anexo1:art10:par2` | `anpd-res-15-2024:anexo1:art10` | contenção / inverso | E1 → E28 |
| E29 | 2 | `lgpd:art11:inc2:alig` | `lgpd:art11:inc2` | contenção / inverso | E4 → E29 |
| E30 | 2 | `lgpd:art8:par6` | `lgpd:art8` | contenção / inverso | E14 → E30 |
| E31 | 2 | `lgpd:art23:inc1` | `lgpd:art27:inc2` | remissão / inverso | E15 → E31 |
| E32 | 2 | `lgpd:art14:par2` | `lgpd:art14` | contenção / inverso | E3 → E32 |

**Chunks acrescentados ao ranking final.**

| Rank final | Artigos | Cosseno | Cosseno com bônus | Caminho | Passagens aceitas |
| --- | --- | --- | --- | --- | --- |
| F14 | `lgpd:art14` | 0,49369010 | 0,55869010 | E3 | — |
| F15 | `lgpd:art7` | 0,52150229 | 0,55650229 | E23 | — |
| F16 | `lgpd:art60` | 0,48895535 | 0,55395535 | E5 | — |
| F17 | `anpd-res-15-2024:anexo1:art10` | 0,47325381 | 0,53825381 | E1 | — |
| F18 | `lgpd:art16` | 0,51454189 | 0,54704189 | E5 → E26 | — |

Decisões da expansão por caminho e chunk · selecionadas 5, sobreposição 23, similaridade ou relevância insuficientes 0, limite do ranking 4.

- `not_proposed` (107) #20, #24, #25, #26, #27, #28, #29, #31, #32, #33, #34, #35, #36, #37, #38, #39, #40, #41, #42, #43, #44, #45, #46, #47, #48, #49, #50, #51, #52, #53, #54, #55, #56, #57, #58, #59, #60, #61, #62, #63, #64, #65, #66, #67, #68, #69, #70, #71, #72, #73, #74, #75, #76, #77, #78, #79, #80, #81, #82, #83, #84, #85, #86, #87, #88, #89, #90, #91, #92, #93, #94, #98, #99, #100, #102, #103, #104, #105, #106, #107, #108, #109, #110, #111, #112, #113, #114, #115, #116, #117, #118, #119, #120, #121, #122, #123, #124, #125, #126, #127, #128, #129, #130, #131, #132, #133, #134.
- `selection_limit` (19) #5, #6, #7, #8, #9, #11, #12, #13, #14, #15, #16, #17, #18, #21, #22, #30, #95, #96, #97.
- Associações rejeitadas por ponto estrutural · ponto 2 #9 · ponto 3 #11, #21, #97 · ponto 4 #5, #6, #7, #8 · ponto 5 #12, #13, #14, #15, #16, #17, #18 · ponto 6 #22, #95, #96 · ponto 7 #30.

</details>

### lgpd-03

- **Candidatos e sementes por documento.** D tem LGPD 17 / Res. 15 1 / Res. 18 0. Sementes têm LGPD 22 / Res. 15 2 / Res. 18 0. F tem LGPD 17 / Res. 15 1 / Res. 18 0.
- `lgpd:art65` aparece em D 4 e em F 4. Citações #11 (D4 → F4), #14 (D4 → F4), #13 (D4 → F4).
- **Seleção.** Desfecho estrutural `answered`. Passagens aceitas, em ordem de resposta, #11, #14, #13. Citações de chunks acrescentados pelo grafo —.
- `lgpd:art65` · **Integral.** #13 e #14 comparam 1º de agosto de 2021 para os arts. 52 a 54 e a entrada em vigor da regra geral 24 meses após a publicação.

<details>
<summary>Rankings, caminhos e decisões de passagem</summary>

| Rank | D · documento, artigos e score | F · documento, artigos e score | Origem em F | Passagens oferecidas |
| --- | --- | --- | --- | --- |
| 1 | LGPD · `lgpd:art60` · 0,69579953 | LGPD · `lgpd:art60` · 0,69579953 | D1 | #1, #2 |
| 2 | LGPD · `lgpd:art52` · 0,69739257 | LGPD · `lgpd:art52` · 0,69739257 | D2 | #3, #4, #5, #6, #7, #8 |
| 3 | LGPD · `lgpd:art55-k` · 0,67890267 | LGPD · `lgpd:art55-k` · 0,67890267 | D3 | #9, #10 |
| 4 | LGPD · `lgpd:art65` · 0,66142135 | LGPD · `lgpd:art65` · 0,66142135 | D4 | #11, #12, #13, #14, #15, #16, #17, #18, #19, #20, #21, #22, #23, #24, #25, #26, #27 |
| 5 | LGPD · `lgpd:art55-j` · 0,64093658 | LGPD · `lgpd:art63` · 0,63560181 | D7 | #28 |
| 6 | LGPD · `lgpd:art52` · 0,67362655 | LGPD · `lgpd:art55-b` · 0,65383069 | D9 | #29 |
| 7 | LGPD · `lgpd:art63` · 0,63560181 | LGPD · `lgpd:art44` · 0,63289102 | D10 | #30, #31, #32, #33, #34 |
| 8 | LGPD · `lgpd:art7` · 0,63548141 | LGPD · `lgpd:art53` · 0,62012553 | D11 | #35, #36, #37 |
| 9 | LGPD · `lgpd:art55-b` · 0,65383069 | LGPD · `lgpd:art1` · 0,64661246 | D13 | #38, #39 |
| 10 | LGPD · `lgpd:art44` · 0,63289102 | LGPD · `lgpd:art55-f` · 0,64055967 | D14 | #40, #41 |
| 11 | LGPD · `lgpd:art53` · 0,62012553 | LGPD · `lgpd:art6` · 0,63624566 | D15 | #42 |
| 12 | LGPD · `lgpd:art50` · 0,61903701 | LGPD · `lgpd:art14-a` · 0,63602836 | D16 | #43 |
| 13 | LGPD · `lgpd:art1` · 0,64661246 | Res. 15 · `anpd-res-15-2024:art2` · 0,58780191 | D17 | #44, #45, #46, #47, #48 |
| 14 | LGPD · `lgpd:art55-f` · 0,64055967 | LGPD · `lgpd:art50` · 0,61493519 | Grafo | #49, #50, #51, #52, #53, #54, #55 |
| 15 | LGPD · `lgpd:art6` · 0,63624566 | LGPD · `lgpd:art23` · 0,61631849 | Grafo | #56, #57, #58 |
| 16 | LGPD · `lgpd:art14-a` · 0,63602836 | LGPD · `lgpd:art52` · 0,65489007 | Grafo | #59, #60, #61, #62, #63, #64, #65, #66, #67, #68 |
| 17 | Res. 15 · `anpd-res-15-2024:art2` · 0,58780191 | LGPD · `lgpd:art55-j` · 0,64093658 | D5 | #69, #70, #71, #72, #73 |
| 18 | LGPD · `lgpd:art52` · 0,66903217 | LGPD · `lgpd:art16` · 0,57501052 | Grafo | #74, #75, #76, #77, #78 |

**Sementes.** `lgpd:art60` (D1), `anpd-res-15-2024:art2` (D17), `lgpd:art55-k` (D3), `lgpd:art52` (D2), `lgpd:art63` (D7), `lgpd:art53` (D11), `lgpd:art65` (D4), `lgpd:art50` (D12), `lgpd:art55-j` (D5), `lgpd:art44` (D10), `lgpd:art7` (D8), `lgpd:art55-b` (D9), `lgpd:art52:par1:inc11` (D2), `anpd-res-15-2024:art2:inc2` (D17), `lgpd:art52:par2` (D2), `lgpd:art52:inc11` (D6), `lgpd:art52:par1` (D6), `lgpd:art53:par1` (D11), `lgpd:art65:inc1` (D4), `lgpd:art65:inc1-a` (D4), `lgpd:art65:inc2` (D4), `lgpd:art7:par7` (D8), `lgpd:art55-j:par3` (D5), `lgpd:art55-j:par5` (D5)

| Aresta | Salto | Origem | Destino | Relação / sentido | Caminho |
| --- | --- | --- | --- | --- | --- |
| E1 | 1 | `lgpd:art60` | `lgpd:art16` | remissão / direto | E1 |
| E2 | 1 | `anpd-res-15-2024:art2` | `$version` | remissão / direto | E2 |
| E3 | 1 | `lgpd:art52` | `anpd-res-18-2024:anexo1:art19:par2` | remissão / inverso | E3 |
| E4 | 1 | `lgpd:art50` | `anpd-res-18-2024:anexo1:art16:inc9` | remissão / inverso | E4 |
| E5 | 1 | `lgpd:art55-j` | `lgpd:art55-j:inc8` | contenção / direto | E5 |
| E6 | 1 | `lgpd:art44` | `lgpd:art44:parunico` | contenção / direto | E6 |
| E7 | 1 | `lgpd:art7` | `lgpd:art7:inc4` | contenção / direto | E7 |
| E8 | 1 | `lgpd:art53` | `lgpd:art53:par2` | contenção / direto | E8 |
| E9 | 1 | `lgpd:art52:par1` | `lgpd:art52:par1:inc1` | contenção / direto | E9 |
| E10 | 1 | `lgpd:art52` | `lgpd:art52:inc5` | contenção / direto | E10 |
| E11 | 1 | `lgpd:art50` | `lgpd:art50:par1` | contenção / direto | E11 |
| E12 | 1 | `lgpd:art55-j` | `lgpd:art55-j:inc13` | contenção / direto | E12 |
| E13 | 1 | `lgpd:art7` | `lgpd:art7:inc9` | contenção / direto | E13 |
| E14 | 1 | `lgpd:art44` | `lgpd:art44:inc3` | contenção / direto | E14 |
| E15 | 1 | `lgpd:art52` | `lgpd:art52:inc6` | contenção / direto | E15 |
| E16 | 1 | `lgpd:art55-j` | `lgpd:art55-j:inc4` | contenção / direto | E16 |
| E17 | 1 | `lgpd:art50` | `lgpd:art50:par3` | contenção / direto | E17 |
| E18 | 1 | `lgpd:art44` | `lgpd:art44:inc2` | contenção / direto | E18 |
| E19 | 1 | `lgpd:art7` | `lgpd:art7:inc5` | contenção / direto | E19 |
| E20 | 1 | `lgpd:art55-j` | `lgpd:art55-j:inc11` | contenção / direto | E20 |
| E21 | 1 | `lgpd:art52` | `lgpd:art52:inc3` | contenção / direto | E21 |
| E22 | 1 | `lgpd:art50` | `lgpd:art50:par2` | contenção / direto | E22 |
| E23 | 1 | `lgpd:art7` | `lgpd:art7:par6` | contenção / direto | E23 |
| E24 | 2 | `lgpd:art44:parunico` | `lgpd:art46` | remissão / direto | E6 → E24 |
| E25 | 2 | `anpd-res-18-2024:anexo1:art19:par2` | `anpd-res-18-2024:anexo1:art19` | contenção / inverso | E3 → E25 |
| E26 | 2 | `anpd-res-18-2024:anexo1:art16:inc9` | `anpd-res-18-2024:anexo1:art16` | contenção / inverso | E4 → E26 |
| E27 | 2 | `lgpd:art16` | `lgpd:art18:inc6` | remissão / inverso | E1 → E27 |
| E28 | 2 | `$version` | `lgpd:art23` | contenção / direto | E2 → E28 |
| E29 | 2 | `lgpd:art50:par2` | `lgpd:art50:par2:inc1` | contenção / direto | E22 → E29 |
| E30 | 2 | `lgpd:art16` | `lgpd:art16:inc2` | contenção / direto | E1 → E30 |
| E31 | 2 | `$version` | `lgpd:art19` | contenção / direto | E2 → E31 |
| E32 | 2 | `lgpd:art16` | `lgpd:art16:inc4` | contenção / direto | E1 → E32 |
| E33 | 2 | `lgpd:art16` | `lgpd:art16:inc3` | contenção / direto | E1 → E33 |

**Chunks acrescentados ao ranking final.**

| Rank final | Artigos | Cosseno | Cosseno com bônus | Caminho | Passagens aceitas |
| --- | --- | --- | --- | --- | --- |
| F14 | `lgpd:art50` | 0,61493519 | 0,64993519 | E17 | — |
| F15 | `lgpd:art23` | 0,61631849 | 0,63381849 | E2 → E28 | — |
| F16 | `lgpd:art52` | 0,65489007 | 0,68989007 | E21 | — |
| F18 | `lgpd:art16` | 0,57501052 | 0,64001052 | E1 | — |

Decisões da expansão por caminho e chunk · selecionadas 4, sobreposição 19, similaridade ou relevância insuficientes 5, limite do ranking 6.

- `not_proposed` (75) #1, #2, #3, #4, #5, #6, #7, #8, #9, #10, #12, #15, #16, #17, #18, #19, #20, #21, #22, #23, #24, #25, #26, #27, #28, #29, #30, #31, #32, #33, #34, #35, #36, #37, #38, #39, #40, #41, #42, #43, #44, #45, #46, #47, #48, #49, #50, #51, #52, #53, #54, #55, #56, #57, #58, #59, #60, #61, #62, #63, #64, #65, #66, #67, #68, #69, #70, #71, #72, #73, #74, #75, #76, #77, #78.

</details>

### lgpd-anpd15-01

- **Candidatos e sementes por documento.** D tem LGPD 3 / Res. 15 15 / Res. 18 0. Sementes têm LGPD 9 / Res. 15 15 / Res. 18 0. F tem LGPD 3 / Res. 15 15 / Res. 18 0.
- `lgpd:art48` aparece em D 2 e em F 2. Citações #4 (D2 → F2), #12 (D2 → F2).
- `anpd-res-15-2024:anexo1:art6` aparece em D 5, 11 e em F 6, 14. Citações #65 (D5 → F14), #66 (D5 → F14).
- `anpd-res-15-2024:anexo1:art9` aparece em D 1, 7, 16 e em F 1, 13, 17. Citações #93 (D16 → F17), #1 (D1 → F1), #64 (D7 → F13).
- **Seleção.** Desfecho estrutural `partial`. Passagens aceitas, em ordem de resposta, #4, #65, #93, #66, #1, #64, #16, #12. Citações de chunks acrescentados pelo grafo —.
- `lgpd:art48` · **Integral.** O caput em #4 identifica o controlador, os dois destinatários e o critério de risco ou dano relevante.
- `anpd-res-15-2024:anexo1:art6` · **Parcial.** #65 explicita o termo inicial. O caput, que estabelece três dias úteis e a ressalva de legislação específica, ficou fora dos dois rankings, embora ambos contivessem outros chunks do art. 6º.
- `anpd-res-15-2024:anexo1:art9` · **Ausente.** Os trechos do art. 9º tratam de aspectos do procedimento. O caput, que contém o prazo geral de três dias úteis e seu termo inicial, ficou fora dos dois rankings.

<details>
<summary>Rankings, caminhos e decisões de passagem</summary>

| Rank | D · documento, artigos e score | F · documento, artigos e score | Origem em F | Passagens oferecidas |
| --- | --- | --- | --- | --- |
| 1 | Res. 15 · `anpd-res-15-2024:anexo1:art9` · 0,78462267 | Res. 15 · `anpd-res-15-2024:anexo1:art9` · 0,78462267 | D1 | #1, #2, #3 |
| 2 | LGPD · `lgpd:art48` · 0,74121099 | LGPD · `lgpd:art48` · 0,74121099 | D2 | #4, #5, #6, #7, #8, #9, #10, #11, #12, #13, #14, #15 |
| 3 | Res. 15 · `anpd-res-15-2024:anexo1:art10` · 0,75727987 | Res. 15 · `anpd-res-15-2024:anexo1:art10` · 0,75727987 | D3 | #16, #17, #18, #19, #20, #21, #22, #23, #24, #25, #26 |
| 4 | Res. 15 · `anpd-res-15-2024:anexo1:art19` · 0,74352171 | Res. 15 · `anpd-res-15-2024:anexo1:art19` · 0,74352171 | D4 | #27, #28, #29, #30, #31, #32, #33, #34, #35, #36 |
| 5 | Res. 15 · `anpd-res-15-2024:anexo1:art6` · 0,74125845 | Res. 15 · `anpd-res-15-2024:art2` · 0,74008213 | D6 | #37, #38, #39, #40, #41 |
| 6 | Res. 15 · `anpd-res-15-2024:art2` · 0,74008213 | Res. 15 · `anpd-res-15-2024:anexo1:art6` · 0,72049602 | Grafo | #42, #43, #44, #45, #46, #47 |
| 7 | Res. 15 · `anpd-res-15-2024:anexo1:art9` · 0,77401015 | Res. 15 · `anpd-res-15-2024:anexo1:art8` · 0,70534174 | D8 | #48 |
| 8 | Res. 15 · `anpd-res-15-2024:anexo1:art8` · 0,70534174 | Res. 15 · `anpd-res-15-2024:anexo1:art1` · 0,69457036 | D9 | #49 |
| 9 | Res. 15 · `anpd-res-15-2024:anexo1:art1` · 0,69457036 | Res. 15 · `anpd-res-15-2024:anexo1:art4` · 0,68598033 | D10 | #50 |
| 10 | Res. 15 · `anpd-res-15-2024:anexo1:art4` · 0,68598033 | Res. 15 · `anpd-res-15-2024:anexo1:art3` · 0,67141223 | D13 | #51, #52, #53, #54, #55, #56, #57, #58 |
| 11 | Res. 15 · `anpd-res-15-2024:anexo1:art6` · 0,75241560 | Res. 15 · `anpd-res-15-2024:anexo1:art17` · 0,67704699 | D14 | #59, #60, #61 |
| 12 | Res. 15 · `anpd-res-15-2024:anexo1:art19` · 0,74090870 | Res. 15 · `anpd-res-15-2024:anexo1:art11` · 0,67873327 | D15 | #62, #63 |
| 13 | Res. 15 · `anpd-res-15-2024:anexo1:art3` · 0,67141223 | Res. 15 · `anpd-res-15-2024:anexo1:art9` · 0,77401015 | D7 | #64 |
| 14 | Res. 15 · `anpd-res-15-2024:anexo1:art17` · 0,67704699 | Res. 15 · `anpd-res-15-2024:anexo1:art6` · 0,74125845 | D5 | #65, #66, #67, #68, #69, #70, #71, #72, #73, #74, #75, #76, #77 |
| 15 | Res. 15 · `anpd-res-15-2024:anexo1:art11` · 0,67873327 | Res. 15 · `anpd-res-15-2024:anexo1:art19` · 0,74090870 | D12 | #78, #79 |
| 16 | Res. 15 · `anpd-res-15-2024:anexo1:art9` · 0,74352292 | LGPD · `lgpd:art50` · 0,64579384 | Grafo | #80, #81, #82, #83, #84, #85 |
| 17 | LGPD · `lgpd:art50` · 0,66036896 | Res. 15 · `anpd-res-15-2024:anexo1:art9` · 0,74352292 | D16 | #86, #87, #88, #89, #90, #91, #92, #93, #94, #95, #96 |
| 18 | LGPD · `lgpd:art18` · 0,65232890 | LGPD · `lgpd:art18` · 0,65232890 | D18 | #97, #98, #99, #100, #101, #102 |

**Sementes.** `anpd-res-15-2024:anexo1:art9` (D1), `lgpd:art48` (D2), `anpd-res-15-2024:anexo1:art10` (D3), `lgpd:art50` (D17), `anpd-res-15-2024:anexo1:art6` (D5), `lgpd:art18` (D18), `anpd-res-15-2024:anexo1:art4` (D10), `anpd-res-15-2024:anexo1:art19` (D4), `anpd-res-15-2024:anexo1:art8` (D8), `anpd-res-15-2024:anexo1:art1` (D9), `anpd-res-15-2024:anexo1:art17` (D14), `anpd-res-15-2024:art2` (D6), `anpd-res-15-2024:anexo1:art9:par3` (D1), `lgpd:art48:par2` (D2), `anpd-res-15-2024:anexo1:art9:par4` (D1), `lgpd:art48:par3` (D2), `lgpd:art48:par1` (D2), `anpd-res-15-2024:anexo1:art19:par4` (D4), `lgpd:art48:par1:inc2` (D2), `anpd-res-15-2024:anexo1:art6:par1` (D5), `lgpd:art48:par1:inc4` (D2), `anpd-res-15-2024:anexo1:art10:par1:inc2` (D3), `lgpd:art48:par1:inc6` (D2), `anpd-res-15-2024:anexo1:art19:par3` (D4)

| Aresta | Salto | Origem | Destino | Relação / sentido | Caminho |
| --- | --- | --- | --- | --- | --- |
| E1 | 1 | `anpd-res-15-2024:anexo1:art1` | `$version` | remissão / direto | E1 |
| E2 | 1 | `anpd-res-15-2024:anexo1:art10:par1:inc2` | `anpd-res-15-2024:anexo1:art10:par1` | contenção / inverso | E2 |
| E3 | 1 | `anpd-res-15-2024:anexo1:art6` | `anpd-res-15-2024:anexo1:art6:par6` | contenção / direto | E3 |
| E4 | 1 | `lgpd:art18` | `lgpd:art14:par2` | remissão / inverso | E4 |
| E5 | 1 | `anpd-res-15-2024:anexo1:art19` | `anpd-res-15-2024:anexo1:art19:par5` | contenção / direto | E5 |
| E6 | 1 | `anpd-res-15-2024:anexo1:art9` | `anpd-res-15-2024:anexo1:art9:par5` | contenção / direto | E6 |
| E7 | 1 | `anpd-res-15-2024:anexo1:art10` | `anpd-res-15-2024:anexo1:art10:par2` | contenção / direto | E7 |
| E8 | 1 | `lgpd:art50` | `lgpd:art50:par2` | contenção / direto | E8 |
| E9 | 1 | `anpd-res-15-2024:anexo1:art17` | `anpd-res-15-2024:anexo1:art17:par2` | contenção / direto | E9 |
| E10 | 1 | `lgpd:art48:par2` | `lgpd:art48:par2:inc2` | contenção / direto | E10 |
| E11 | 1 | `anpd-res-15-2024:anexo1:art6` | `anpd-res-15-2024:anexo1:art6:par5` | contenção / direto | E11 |
| E12 | 1 | `anpd-res-15-2024:anexo1:art19` | `anpd-res-15-2024:anexo1:art19:par7` | contenção / direto | E12 |
| E13 | 1 | `anpd-res-15-2024:anexo1:art9` | `anpd-res-15-2024:anexo1:art9:par6` | contenção / direto | E13 |
| E14 | 1 | `lgpd:art18` | `lgpd:art18:par8` | contenção / direto | E14 |
| E15 | 1 | `lgpd:art50` | `lgpd:art50:par3` | contenção / direto | E15 |
| E16 | 1 | `anpd-res-15-2024:anexo1:art6` | `anpd-res-15-2024:anexo1:art18` | remissão / inverso | E16 |
| E17 | 1 | `anpd-res-15-2024:anexo1:art9` | `anpd-res-15-2024:anexo1:art9:inc3` | contenção / direto | E17 |
| E18 | 1 | `lgpd:art18` | `lgpd:art18:par4` | contenção / direto | E18 |
| E19 | 1 | `anpd-res-15-2024:anexo1:art19` | `anpd-res-15-2024:anexo1:art19:par6` | contenção / direto | E19 |
| E20 | 1 | `lgpd:art50` | `lgpd:art50:par1` | contenção / direto | E20 |
| E21 | 1 | `anpd-res-15-2024:art2` | `anpd-res-15-2024:art2:inc2` | contenção / direto | E21 |
| E22 | 1 | `anpd-res-15-2024:anexo1:art9` | `anpd-res-15-2024:anexo1:art9:inc5` | contenção / direto | E22 |
| E23 | 1 | `anpd-res-15-2024:anexo1:art6` | `anpd-res-15-2024:anexo1:art6:par3` | contenção / direto | E23 |
| E24 | 1 | `lgpd:art18` | `lgpd:art18:par7` | contenção / direto | E24 |
| E25 | 2 | `anpd-res-15-2024:anexo1:art10:par2` | `lgpd:art23` | remissão / direto | E7 → E25 |
| E26 | 2 | `lgpd:art14:par2` | `lgpd:art14:par1` | remissão / direto | E4 → E26 |
| E27 | 2 | `lgpd:art18:par8` | `lgpd:art18:par1` | remissão / direto | E14 → E27 |
| E28 | 2 | `lgpd:art18:par4` | `lgpd:art18:par3` | remissão / direto | E18 → E28 |
| E29 | 2 | `lgpd:art18:par7` | `lgpd:art18:inc5` | remissão / direto | E24 → E29 |
| E30 | 2 | `anpd-res-15-2024:anexo1:art6:par3` | `anpd-res-15-2024:anexo1:art6:par8` | remissão / inverso | E23 → E30 |
| E31 | 2 | `anpd-res-15-2024:anexo1:art6:par5` | `anpd-res-15-2024:anexo1:art13:inc2` | remissão / inverso | E11 → E31 |
| E32 | 2 | `anpd-res-15-2024:anexo1:art10:par1` | `anpd-res-15-2024:anexo1:art10:par1:inc7` | contenção / direto | E2 → E32 |
| E33 | 2 | `$version` | `lgpd:art52` | contenção / direto | E1 → E33 |
| E34 | 2 | `lgpd:art14:par2` | `lgpd:art14` | contenção / inverso | E4 → E34 |
| E35 | 2 | `lgpd:art50:par2` | `lgpd:art50:par2:inc1` | contenção / direto | E8 → E35 |
| E36 | 2 | `anpd-res-15-2024:anexo1:art18` | `anpd-res-15-2024:anexo1:art18:parunico` | contenção / direto | E16 → E36 |
| E37 | 2 | `lgpd:art18:par4` | `lgpd:art18:par4:inc1` | contenção / direto | E18 → E37 |
| E38 | 2 | `anpd-res-15-2024:anexo1:art10:par1` | `anpd-res-15-2024:anexo1:art10:par1:inc6` | contenção / direto | E2 → E38 |
| E39 | 2 | `anpd-res-15-2024:anexo1:art10:par1` | `anpd-res-15-2024:anexo1:art10:par1:inc4` | contenção / direto | E2 → E39 |
| E40 | 2 | `lgpd:art18:par4` | `lgpd:art18:par4:inc2` | contenção / direto | E18 → E40 |
| E41 | 2 | `anpd-res-15-2024:anexo1:art10:par1` | `anpd-res-15-2024:anexo1:art10:par1:inc5` | contenção / direto | E2 → E41 |

**Chunks acrescentados ao ranking final.**

| Rank final | Artigos | Cosseno | Cosseno com bônus | Caminho | Passagens aceitas |
| --- | --- | --- | --- | --- | --- |
| F6 | `anpd-res-15-2024:anexo1:art6` | 0,72049602 | 0,75549602 | E11 | — |
| F16 | `lgpd:art50` | 0,64579384 | 0,68079384 | E8 | — |

Decisões da expansão por caminho e chunk · selecionadas 2, sobreposição 31, similaridade ou relevância insuficientes 5, limite do ranking 6.

- `not_proposed` (54) #5, #6, #7, #8, #9, #10, #11, #13, #14, #15, #26, #27, #28, #29, #30, #32, #33, #34, #35, #36, #38, #39, #41, #42, #45, #46, #47, #48, #51, #52, #53, #54, #55, #56, #57, #58, #60, #61, #62, #63, #78, #79, #80, #81, #82, #83, #84, #85, #97, #98, #99, #100, #101, #102.
- `selection_limit` (40) #2, #3, #17, #18, #19, #20, #21, #22, #23, #24, #25, #31, #37, #40, #43, #44, #49, #50, #59, #67, #68, #69, #70, #71, #72, #73, #74, #75, #76, #77, #86, #87, #88, #89, #90, #91, #92, #94, #95, #96.
- Associações rejeitadas por ponto estrutural · ponto 1 #49, #50 · ponto 3 #94, #95, #96, #44 · ponto 4 #67, #68, #69, #70, #71, #72, #73, #74, #75, #76, #77, #86, #87, #88, #89, #90, #91, #92 · ponto 5 #2, #3, #43 · ponto 6 #37, #40 · ponto 7 #17, #18, #19, #20, #21, #22, #23, #24, #25 · ponto 8 #31, #59.

</details>

### lgpd-anpd18-01

- **Candidatos e sementes por documento.** D tem LGPD 11 / Res. 15 0 / Res. 18 7. Sementes têm LGPD 12 / Res. 15 0 / Res. 18 12. F tem LGPD 11 / Res. 15 0 / Res. 18 7.
- `lgpd:art41` aparece em D 2 e em F 2. Citações #5 (D2 → F2).
- `anpd-res-18-2024:anexo1:art3` aparece em D 1 e em F 1. Citações #1 (D1 → F1), #2 (D1 → F1).
- **Seleção.** Desfecho estrutural `answered`. Passagens aceitas, em ordem de resposta, #5, #1, #2, #14, #15. Citações de chunks acrescentados pelo grafo —.
- `lgpd:art41` · **Parcial.** #5 identifica o controlador. O § 3º, sobre normas complementares e hipóteses de dispensa, foi oferecido como #12 e ficou sem proposta. A citação do art. 5º da Res. 18 traz orientação complementar em outra fonte.
- `anpd-res-18-2024:anexo1:art3` · **Integral.** #1 e #2 cobrem o ato formal escrito, datado e assinado, a designação inequívoca e a descrição das formas de atuação e atividades.
- A omissão do § 3º deixou a resposta semanticamente parcial, sem aviso.

<details>
<summary>Rankings, caminhos e decisões de passagem</summary>

| Rank | D · documento, artigos e score | F · documento, artigos e score | Origem em F | Passagens oferecidas |
| --- | --- | --- | --- | --- |
| 1 | Res. 18 · `anpd-res-18-2024:anexo1:art3` · 0,68528147 | Res. 18 · `anpd-res-18-2024:anexo1:art3` · 0,68528147 | D1 | #1, #2, #3, #4 |
| 2 | LGPD · `lgpd:art41` · 0,67897354 | LGPD · `lgpd:art41` · 0,67897354 | D2 | #5, #6, #7, #8, #9, #10, #11, #12, #13 |
| 3 | Res. 18 · `anpd-res-18-2024:anexo1:art5` · 0,67644394 | Res. 18 · `anpd-res-18-2024:anexo1:art5` · 0,67644394 | D3 | #14, #15, #16, #17 |
| 4 | Res. 18 · `anpd-res-18-2024:anexo1:art6` · 0,63604948 | Res. 18 · `anpd-res-18-2024:anexo1:art6` · 0,63604948 | D4 | #18 |
| 5 | LGPD · `lgpd:art55-i` · 0,65278447 | LGPD · `lgpd:art55-i` · 0,65278447 | D5 | #19 |
| 6 | Res. 18 · `anpd-res-18-2024:anexo1:art16` · 0,62231461 | Res. 18 · `anpd-res-18-2024:anexo1:art16` · 0,62231461 | D6 | #20, #21, #22, #23, #24, #25, #26, #27, #28, #29, #30, #31 |
| 7 | Res. 18 · `anpd-res-18-2024:anexo1:art1` · 0,60169684 | Res. 18 · `anpd-res-18-2024:anexo1:art1` · 0,60169684 | D7 | #32 |
| 8 | LGPD · `lgpd:art23` · 0,59932912 | LGPD · `lgpd:art23` · 0,59932912 | D8 | #33, #34, #35, #36, #37, #38 |
| 9 | LGPD · `lgpd:art39` · 0,60410527 | LGPD · `lgpd:art39` · 0,60410527 | D9 | #39 |
| 10 | Res. 18 · `anpd-res-18-2024:anexo1:art7` · 0,60240142 | Res. 18 · `anpd-res-18-2024:anexo1:art7` · 0,60240142 | D10 | #40 |
| 11 | Res. 18 · `anpd-res-18-2024:art1` · 0,60155770 | Res. 18 · `anpd-res-18-2024:art1` · 0,60155770 | D11 | #41 |
| 12 | LGPD · `lgpd:art5` · 0,58592213 | LGPD · `lgpd:art5` · 0,58592213 | D12 | #42, #43, #44, #45, #46, #47, #48, #49, #50 |
| 13 | LGPD · `lgpd:art55-f` · 0,61078620 | LGPD · `lgpd:art55-f` · 0,61078620 | D13 | #51, #52 |
| 14 | LGPD · `lgpd:art55-g` · 0,60896948 | LGPD · `lgpd:art55-g` · 0,60896948 | D14 | #53, #54, #55 |
| 15 | LGPD · `lgpd:art55-c` · 0,60657934 | LGPD · `lgpd:art55-c` · 0,60657934 | D15 | #56, #57, #58, #59, #60, #61 |
| 16 | LGPD · `lgpd:art31` · 0,60404571 | LGPD · `lgpd:art31` · 0,60404571 | D16 | #62 |
| 17 | LGPD · `lgpd:art55-j` · 0,60112080 | LGPD · `lgpd:art55-j` · 0,60112080 | D17 | #63 |
| 18 | LGPD · `lgpd:art58-b` · 0,60065457 | LGPD · `lgpd:art58-b` · 0,60065457 | D18 | #64, #65, #66, #67, #68, #69 |

**Sementes.** `lgpd:art41` (D2), `anpd-res-18-2024:anexo1:art6` (D4), `anpd-res-18-2024:anexo1:art3` (D1), `lgpd:art23` (D8), `anpd-res-18-2024:anexo1:art1` (D7), `lgpd:art39` (D9), `anpd-res-18-2024:anexo1:art5` (D3), `lgpd:art55-i` (D5), `anpd-res-18-2024:anexo1:art16` (D6), `lgpd:art5` (D12), `anpd-res-18-2024:anexo1:art7` (D10), `lgpd:art55-f` (D13), `anpd-res-18-2024:anexo1:art3:par1` (D1), `lgpd:art41:par3` (D2), `lgpd:art41:par1` (D2), `anpd-res-18-2024:anexo1:art5:par2` (D3), `lgpd:art41:par2` (D2), `anpd-res-18-2024:anexo1:art5:par3` (D3), `anpd-res-18-2024:anexo1:art3:par2` (D1), `lgpd:art23:inc1` (D8), `anpd-res-18-2024:anexo1:art3:par3` (D1), `lgpd:art23:inc3` (D8), `anpd-res-18-2024:anexo1:art5:par1` (D3), `lgpd:art23:par2` (D8)

| Aresta | Salto | Origem | Destino | Relação / sentido | Caminho |
| --- | --- | --- | --- | --- | --- |
| E1 | 1 | `anpd-res-18-2024:anexo1:art16` | `anpd-res-18-2024:anexo1:art10:inc2` | remissão / direto | E1 |
| E2 | 1 | `anpd-res-18-2024:anexo1:art6` | `lgpd:art52:par1:inc9` | remissão / direto | E2 |
| E3 | 1 | `anpd-res-18-2024:anexo1:art1` | `$version` | remissão / direto | E3 |
| E4 | 1 | `lgpd:art23` | `anpd-res-15-2024:anexo1:art10:par2` | remissão / inverso | E4 |
| E5 | 1 | `lgpd:art23:inc1` | `lgpd:art27:inc2` | remissão / inverso | E5 |
| E6 | 1 | `lgpd:art5` | `lgpd:art5:inc8` | contenção / direto | E6 |
| E7 | 1 | `lgpd:art23` | `lgpd:art23:par5` | contenção / direto | E7 |
| E8 | 1 | `anpd-res-18-2024:anexo1:art16` | `anpd-res-18-2024:anexo1:art16:inc6` | contenção / direto | E8 |
| E9 | 1 | `lgpd:art5` | `lgpd:art5:inc3` | contenção / direto | E9 |
| E10 | 1 | `anpd-res-18-2024:anexo1:art16` | `anpd-res-18-2024:anexo1:art16:inc7` | contenção / direto | E10 |
| E11 | 1 | `lgpd:art5` | `lgpd:art5:inc5` | contenção / direto | E11 |
| E12 | 1 | `anpd-res-18-2024:anexo1:art16` | `anpd-res-18-2024:anexo1:art16:inc10` | contenção / direto | E12 |
| E13 | 1 | `lgpd:art5` | `lgpd:art5:inc17` | contenção / direto | E13 |
| E14 | 2 | `lgpd:art52:par1:inc9` | `lgpd:art52:par1` | contenção / inverso | E2 → E14 |
| E15 | 2 | `anpd-res-15-2024:anexo1:art10:par2` | `anpd-res-15-2024:anexo1:art10` | contenção / inverso | E4 → E15 |
| E16 | 2 | `anpd-res-18-2024:anexo1:art10:inc2` | `anpd-res-18-2024:anexo1:art10` | contenção / inverso | E1 → E16 |
| E17 | 2 | `lgpd:art27:inc2` | `lgpd:art27` | contenção / inverso | E5 → E17 |

**Chunks acrescentados ao ranking final.**

Nenhum.

Decisões da expansão por caminho e chunk · selecionadas 0, sobreposição 7, similaridade ou relevância insuficientes 8, limite do ranking 1.

- `not_proposed` (64) #3, #4, #6, #7, #8, #9, #10, #11, #12, #13, #16, #17, #18, #19, #20, #21, #22, #23, #24, #25, #26, #27, #28, #29, #30, #31, #32, #33, #34, #35, #36, #37, #38, #39, #40, #41, #42, #43, #44, #45, #46, #47, #48, #49, #50, #51, #52, #53, #54, #55, #56, #57, #58, #59, #60, #61, #62, #63, #64, #65, #66, #67, #68, #69.

</details>

### lgpd-anpd15-anpd18-01

- **Candidatos e sementes por documento.** D tem LGPD 0 / Res. 15 17 / Res. 18 1. Sementes têm LGPD 0 / Res. 15 23 / Res. 18 1. F tem LGPD 0 / Res. 15 17 / Res. 18 1.
- `lgpd:art48` aparece em D — e em F —. Citações ausentes.
- `anpd-res-15-2024:anexo1:art6` aparece em D 2, 13 e em F 2. Citações #3 (D2 → F2), #14 (D2 → F2), #2 (D2 → F2).
- `anpd-res-18-2024:anexo1:art16` aparece em D — e em F —. Citações ausentes.
- **Seleção.** Desfecho estrutural `partial`. Passagens aceitas, em ordem de resposta, #1, #3, #14, #27, #21, #23, #24, #2. Citações de chunks acrescentados pelo grafo —.
- `lgpd:art48` · **Ausente na fonte esperada.** #1 cobre o dever do controlador na fonte alternativa (art. 4º do Anexo da Res. 15). O art. 48 da LGPD ficou fora do contexto final.
- `anpd-res-15-2024:anexo1:art6` · **Ausente.** O § 5º, que especifica envio pelo encarregado com comprovação de vínculo ou por representante com poderes específicos, estava em D13 e ficou fora de F. As citações dos §§ 1º e 2º e de seu inciso XI tratam de outras regras da notificação.
- `anpd-res-18-2024:anexo1:art16` · **Ausente.** #27 usa o art. 13 da Res. 18 sobre comunicação clara e precisa. A regra pedida de assistência e orientação no registro e na comunicação consta do art. 16, que ficou fora dos dois rankings.

<details>
<summary>Rankings, caminhos e decisões de passagem</summary>

| Rank | D · documento, artigos e score | F · documento, artigos e score | Origem em F | Passagens oferecidas |
| --- | --- | --- | --- | --- |
| 1 | Res. 15 · `anpd-res-15-2024:anexo1:art4` · 0,74998324 | Res. 15 · `anpd-res-15-2024:anexo1:art4` · 0,74998324 | D1 | #1 |
| 2 | Res. 15 · `anpd-res-15-2024:anexo1:art6` · 0,74522461 | Res. 15 · `anpd-res-15-2024:anexo1:art6` · 0,74522461 | D2 | #2, #3, #4, #5, #6, #7, #8, #9, #10, #11, #12, #13, #14 |
| 3 | Res. 15 · `anpd-res-15-2024:anexo1:art16` · 0,73903968 | Res. 15 · `anpd-res-15-2024:anexo1:art16` · 0,73903968 | D3 | #15, #16, #17 |
| 4 | Res. 15 · `anpd-res-15-2024:anexo1:art17` · 0,74742882 | Res. 15 · `anpd-res-15-2024:anexo1:art17` · 0,74742882 | D4 | #18, #19, #20 |
| 5 | Res. 15 · `anpd-res-15-2024:anexo1:art18` · 0,74638273 | Res. 15 · `anpd-res-15-2024:anexo1:art18` · 0,74638273 | D5 | #21, #22 |
| 6 | Res. 15 · `anpd-res-15-2024:anexo1:art8` · 0,73923335 | Res. 15 · `anpd-res-15-2024:anexo1:art8` · 0,73923335 | D6 | #23 |
| 7 | Res. 15 · `anpd-res-15-2024:anexo1:art12` · 0,73684359 | Res. 15 · `anpd-res-15-2024:anexo1:art12` · 0,73684359 | D7 | #24 |
| 8 | Res. 15 · `anpd-res-15-2024:anexo1:art11` · 0,71659108 | Res. 15 · `anpd-res-15-2024:anexo1:art11` · 0,71659108 | D8 | #25, #26 |
| 9 | Res. 15 · `anpd-res-15-2024:anexo1:art9` · 0,71382103 | Res. 18 · `anpd-res-18-2024:anexo1:art13` · 0,67991419 | D10 | #27 |
| 10 | Res. 18 · `anpd-res-18-2024:anexo1:art13` · 0,67991419 | Res. 15 · `anpd-res-15-2024:anexo1:art14` · 0,72638026 | D11 | #28 |
| 11 | Res. 15 · `anpd-res-15-2024:anexo1:art14` · 0,72638026 | Res. 15 · `anpd-res-15-2024:anexo1:art1` · 0,69697235 | D14 | #29 |
| 12 | Res. 15 · `anpd-res-15-2024:anexo1:art19` · 0,72370957 | Res. 15 · `anpd-res-15-2024:anexo1:art21` · 0,72510556 | D15 | #30 |
| 13 | Res. 15 · `anpd-res-15-2024:anexo1:art6` · 0,75398483 | Res. 15 · `anpd-res-15-2024:anexo1:art22` · 0,73063207 | D16 | #31 |
| 14 | Res. 15 · `anpd-res-15-2024:anexo1:art1` · 0,69697235 | Res. 15 · `anpd-res-15-2024:anexo1:art7` · 0,72988323 | D17 | #32 |
| 15 | Res. 15 · `anpd-res-15-2024:anexo1:art21` · 0,72510556 | Res. 15 · `anpd-res-15-2024:anexo1:art5` · 0,67550541 | Grafo | #33, #34, #35, #36, #37, #38, #39, #40, #41, #42 |
| 16 | Res. 15 · `anpd-res-15-2024:anexo1:art22` · 0,73063207 | Res. 15 · `anpd-res-15-2024:art2` · 0,67906538 | D18 | #43, #44, #45, #46, #47 |
| 17 | Res. 15 · `anpd-res-15-2024:anexo1:art7` · 0,72988323 | Res. 15 · `anpd-res-15-2024:anexo1:art19` · 0,72033628 | Grafo | #48, #49, #50, #51, #52, #53, #54, #55, #56, #57 |
| 18 | Res. 15 · `anpd-res-15-2024:art2` · 0,67906538 | Res. 15 · `anpd-res-15-2024:anexo1:art13` · 0,70787041 | Grafo | #58, #59, #60 |

**Sementes.** `anpd-res-15-2024:anexo1:art4` (D1), `anpd-res-18-2024:anexo1:art13` (D10), `anpd-res-15-2024:anexo1:art16` (D3), `anpd-res-15-2024:anexo1:art11` (D8), `anpd-res-15-2024:anexo1:art17` (D4), `anpd-res-15-2024:anexo1:art18` (D5), `anpd-res-15-2024:anexo1:art6` (D2), `anpd-res-15-2024:anexo1:art8` (D6), `anpd-res-15-2024:anexo1:art1` (D14), `anpd-res-15-2024:anexo1:art12` (D7), `anpd-res-15-2024:anexo1:art14` (D11), `anpd-res-15-2024:anexo1:art9` (D9), `anpd-res-15-2024:anexo1:art6:par2:inc4` (D2), `anpd-res-15-2024:anexo1:art9:inc3` (D9), `anpd-res-15-2024:anexo1:art6:par1` (D2), `anpd-res-15-2024:anexo1:art6:par2` (D2), `anpd-res-15-2024:anexo1:art6:par2:inc11` (D2), `anpd-res-15-2024:anexo1:art6:par2:inc3` (D2), `anpd-res-15-2024:anexo1:art6:par2:inc6` (D2), `anpd-res-15-2024:anexo1:art6:par2:inc7` (D2), `anpd-res-15-2024:anexo1:art6:par2:inc8` (D2), `anpd-res-15-2024:anexo1:art16:par1` (D3), `anpd-res-15-2024:anexo1:art16:par2` (D3), `anpd-res-15-2024:anexo1:art17:par2` (D4)

| Aresta | Salto | Origem | Destino | Relação / sentido | Caminho |
| --- | --- | --- | --- | --- | --- |
| E1 | 1 | `anpd-res-15-2024:anexo1:art1` | `lgpd:art48` | remissão / direto | E1 |
| E2 | 1 | `anpd-res-15-2024:anexo1:art16:par2` | `anpd-res-15-2024:anexo1:art5` | remissão / direto | E2 |
| E3 | 1 | `anpd-res-15-2024:anexo1:art1` | `$version` | remissão / direto | E3 |
| E4 | 1 | `anpd-res-15-2024:anexo1:art6` | `anpd-res-15-2024:anexo1:art6:par5` | contenção / direto | E4 |
| E5 | 1 | `anpd-res-15-2024:anexo1:art9` | `anpd-res-15-2024:anexo1:art9:par3` | contenção / direto | E5 |
| E6 | 1 | `anpd-res-15-2024:anexo1:art11` | `anpd-res-15-2024:anexo1:art11:parunico` | contenção / direto | E6 |
| E7 | 1 | `anpd-res-15-2024:anexo1:art18` | `anpd-res-15-2024:anexo1:art18:parunico` | contenção / direto | E7 |
| E8 | 1 | `anpd-res-15-2024:anexo1:art6:par2` | `anpd-res-15-2024:anexo1:art6:par2:inc12` | contenção / direto | E8 |
| E9 | 1 | `anpd-res-15-2024:anexo1:art6` | `anpd-res-15-2024:anexo1:art6:par6` | contenção / direto | E9 |
| E10 | 1 | `anpd-res-15-2024:anexo1:art9` | `anpd-res-15-2024:anexo1:art9:par5` | contenção / direto | E10 |
| E11 | 1 | `anpd-res-15-2024:anexo1:art6` | `anpd-res-15-2024:anexo1:art6:par7` | contenção / direto | E11 |
| E12 | 1 | `anpd-res-15-2024:anexo1:art9` | `anpd-res-15-2024:anexo1:art9:inc7` | contenção / direto | E12 |
| E13 | 1 | `anpd-res-15-2024:anexo1:art6` | `anpd-res-15-2024:anexo1:art6:par4` | contenção / direto | E13 |
| E14 | 1 | `anpd-res-15-2024:anexo1:art9` | `anpd-res-15-2024:anexo1:art9:par4` | contenção / direto | E14 |
| E15 | 2 | `anpd-res-15-2024:anexo1:art5` | `anpd-res-15-2024:anexo1:art23:inc2` | remissão / inverso | E2 → E15 |
| E16 | 2 | `anpd-res-15-2024:anexo1:art6:par5` | `anpd-res-15-2024:anexo1:art13:inc2` | remissão / inverso | E4 → E16 |
| E17 | 2 | `anpd-res-15-2024:anexo1:art5` | `anpd-res-15-2024:anexo1:art5:par3` | contenção / direto | E2 → E17 |
| E18 | 2 | `lgpd:art48` | `lgpd:art48:par3` | contenção / direto | E1 → E18 |
| E19 | 2 | `lgpd:art48` | `lgpd:art48:par2` | contenção / direto | E1 → E19 |
| E20 | 2 | `anpd-res-15-2024:anexo1:art5` | `anpd-res-15-2024:anexo1:art19:par1` | remissão / inverso | E2 → E20 |
| E21 | 2 | `anpd-res-15-2024:anexo1:art5` | `anpd-res-15-2024:anexo1:art5:par2` | contenção / direto | E2 → E21 |

**Chunks acrescentados ao ranking final.**

| Rank final | Artigos | Cosseno | Cosseno com bônus | Caminho | Passagens aceitas |
| --- | --- | --- | --- | --- | --- |
| F15 | `anpd-res-15-2024:anexo1:art5` | 0,67550541 | 0,74050541 | E2 | — |
| F17 | `anpd-res-15-2024:anexo1:art19` | 0,72033628 | 0,75283628 | E2 → E20 | — |
| F18 | `anpd-res-15-2024:anexo1:art13` | 0,70787041 | 0,74037041 | E4 → E16 | — |

Decisões da expansão por caminho e chunk · selecionadas 3, sobreposição 12, similaridade ou relevância insuficientes 3, limite do ranking 2.

- `not_proposed` (37) #15, #16, #17, #25, #26, #28, #29, #31, #32, #33, #34, #35, #36, #37, #38, #39, #40, #41, #42, #43, #44, #45, #46, #47, #48, #49, #50, #51, #52, #53, #54, #55, #56, #57, #58, #59, #60.
- `selection_limit` (15) #4, #5, #6, #7, #8, #9, #10, #11, #12, #13, #18, #19, #20, #22, #30.
- Associações rejeitadas por ponto estrutural · ponto 2 #4, #5, #6, #7, #8, #9, #10, #11, #12, #13 · ponto 3 #11 · ponto 4 #22 · ponto 6 #18, #19, #20, #30.

</details>

### lgpd-out-01

- **Candidatos e sementes por documento.** D tem LGPD 15 / Res. 15 3 / Res. 18 0. Sementes têm LGPD 16 / Res. 15 8 / Res. 18 0. F tem LGPD 15 / Res. 15 3 / Res. 18 0.
- **Seleção.** Desfecho estrutural `model_abstained`. Passagens aceitas, em ordem de resposta, —. Citações de chunks acrescentados pelo grafo —.
- O agente sinalizou contexto insuficiente e não citou normas do corpus como resposta à pergunta externa.

<details>
<summary>Rankings, caminhos e decisões de passagem</summary>

| Rank | D · documento, artigos e score | F · documento, artigos e score | Origem em F | Passagens oferecidas |
| --- | --- | --- | --- | --- |
| 1 | Res. 15 · `anpd-res-15-2024:anexo1:art10` · 0,36285590 | Res. 15 · `anpd-res-15-2024:anexo1:art10` · 0,36285590 | D1 | #1, #2, #3, #4, #5, #6, #7, #8, #9, #10, #11 |
| 2 | LGPD · `lgpd:art40` · 0,35805103 | LGPD · `lgpd:art40` · 0,35805103 | D2 | #12 |
| 3 | Res. 15 · `anpd-res-15-2024:anexo1:art9` · 0,36131464 | Res. 15 · `anpd-res-15-2024:anexo1:art9` · 0,36131464 | D3 | #13 |
| 4 | Res. 15 · `anpd-res-15-2024:anexo1:art6` · 0,35579706 | Res. 15 · `anpd-res-15-2024:anexo1:art6` · 0,35579706 | D4 | #14 |
| 5 | LGPD · `lgpd:art19` · 0,35305502 | LGPD · `lgpd:art19` · 0,35305502 | D5 | #15, #16, #17, #18, #19, #20, #21, #22, #23 |
| 6 | LGPD · `lgpd:art55-d` · 0,34225964 | LGPD · `lgpd:art55-d` · 0,34225964 | D6 | #24, #25, #26, #27, #28, #29 |
| 7 | LGPD · `lgpd:art15` · 0,34948383 | LGPD · `lgpd:art15` · 0,34948383 | D7 | #30, #31, #32, #33, #34 |
| 8 | LGPD · `lgpd:art48` · 0,31891735 | LGPD · `lgpd:art48` · 0,31891735 | D8 | #35, #36, #37, #38, #39, #40, #41, #42, #43, #44, #45, #46 |
| 9 | LGPD · `lgpd:art65` · 0,34718203 | LGPD · `lgpd:art65` · 0,34718203 | D9 | #47, #48, #49, #50, #51, #52, #53, #54, #55, #56, #57, #58, #59, #60, #61, #62, #63 |
| 10 | LGPD · `lgpd:art36` · 0,33867075 | LGPD · `lgpd:art36` · 0,33867075 | D10 | #64 |
| 11 | LGPD · `lgpd:art62` · 0,32128407 | LGPD · `lgpd:art62` · 0,32128407 | D11 | #65 |
| 12 | LGPD · — · 0,33520438 | LGPD · `lgpd:art23` · 0,30941884 | D15 | #66, #67, #68 |
| 13 | LGPD · `lgpd:art18` · 0,31097504 | LGPD · `lgpd:art16` · 0,33469831 | D17 | #69, #70, #71, #72, #73 |
| 14 | LGPD · — · 0,33842491 | LGPD · `lgpd:art25` · 0,32953048 | D18 | #74 |
| 15 | LGPD · `lgpd:art23` · 0,30941884 | LGPD · `lgpd:art18` · 0,29707752 | Grafo | #75, #76, #77, #78, #79, #80, #81, #82, #83, #84, #85, #86, #87 |
| 16 | LGPD · — · 0,32355664 | LGPD · — · 0,33520438 | D12 | — |
| 17 | LGPD · `lgpd:art16` · 0,33469831 | LGPD · — · 0,33842491 | D14 | — |
| 18 | LGPD · `lgpd:art25` · 0,32953048 | LGPD · — · 0,32355664 | D16 | — |

**Sementes.** `anpd-res-15-2024:anexo1:art10` (D1), `lgpd:art40` (D2), `anpd-res-15-2024:anexo1:art9` (D3), `lgpd:art48` (D8), `anpd-res-15-2024:anexo1:art6` (D4), `lgpd:art62` (D11), `lgpd:art36` (D10), `lgpd:art19` (D5), `lgpd:art55-d` (D6), `lgpd:art15` (D7), `lgpd:art18` (D13), `lgpd:art65` (D9), `anpd-res-15-2024:anexo1:art10:par2` (D1), `lgpd:art19:par4` (D5), `anpd-res-15-2024:anexo1:art9:par6` (D3), `lgpd:art48:par1` (D8), `anpd-res-15-2024:anexo1:art6:par8` (D4), `lgpd:art19:inc2` (D5), `anpd-res-15-2024:anexo1:art10:par1:inc5` (D1), `lgpd:art19:par3` (D5), `anpd-res-15-2024:anexo1:art10:par1:inc7` (D1), `lgpd:art55-d:par3` (D6), `lgpd:art55-d:par4` (D6), `lgpd:art55-d:par5` (D6)

| Aresta | Salto | Origem | Destino | Relação / sentido | Caminho |
| --- | --- | --- | --- | --- | --- |
| E1 | 1 | `anpd-res-15-2024:anexo1:art6:par8` | `anpd-res-15-2024:anexo1:art6:par3` | remissão / direto | E1 |
| E2 | 1 | `lgpd:art36` | `lgpd:art33:inc2` | remissão / direto | E2 |
| E3 | 1 | `anpd-res-15-2024:anexo1:art10:par2` | `lgpd:art23` | remissão / direto | E3 |
| E4 | 1 | `anpd-res-15-2024:anexo1:art9:par6` | `$version` | remissão / direto | E4 |
| E5 | 1 | `lgpd:art48` | `anpd-res-15-2024:anexo1:art1` | remissão / inverso | E5 |
| E6 | 1 | `anpd-res-15-2024:anexo1:art9` | `anpd-res-15-2024:anexo1:art9:par4` | contenção / direto | E6 |
| E7 | 1 | `lgpd:art18` | `lgpd:art18:par1` | contenção / direto | E7 |
| E8 | 1 | `anpd-res-15-2024:anexo1:art10:par1:inc5` | `anpd-res-15-2024:anexo1:art10:par1` | contenção / inverso | E8 |
| E9 | 1 | `anpd-res-15-2024:anexo1:art6` | `anpd-res-15-2024:anexo1:art6:par1` | contenção / direto | E9 |
| E10 | 1 | `lgpd:art15` | `lgpd:art15:inc4` | contenção / direto | E10 |
| E11 | 1 | `lgpd:art65` | `lgpd:art65:inc2` | contenção / direto | E11 |
| E12 | 1 | `lgpd:art18` | `lgpd:art9:inc7` | remissão / inverso | E12 |
| E13 | 1 | `anpd-res-15-2024:anexo1:art9` | `anpd-res-15-2024:anexo1:art9:par3` | contenção / direto | E13 |
| E14 | 1 | `lgpd:art48` | `lgpd:art48:par2` | contenção / direto | E14 |
| E15 | 1 | `lgpd:art65` | `lgpd:art65:inc1` | contenção / direto | E15 |
| E16 | 1 | `anpd-res-15-2024:anexo1:art9` | `anpd-res-15-2024:anexo1:art9:inc3` | contenção / direto | E16 |
| E17 | 1 | `anpd-res-15-2024:anexo1:art6` | `anpd-res-15-2024:anexo1:art6:par6` | contenção / direto | E17 |
| E18 | 1 | `lgpd:art18` | `lgpd:art18:inc2` | contenção / direto | E18 |
| E19 | 1 | `lgpd:art65` | `lgpd:art65:inc1-a` | contenção / direto | E19 |
| E20 | 1 | `anpd-res-15-2024:anexo1:art9` | `anpd-res-15-2024:anexo1:art9:par1` | contenção / direto | E20 |
| E21 | 1 | `lgpd:art18` | `lgpd:art18:inc5` | contenção / direto | E21 |
| E22 | 2 | `lgpd:art33:inc2` | `lgpd:art35` | remissão / inverso | E2 → E22 |
| E23 | 2 | `lgpd:art9:inc7` | `lgpd:art9` | contenção / inverso | E12 → E23 |
| E24 | 2 | `lgpd:art23` | `lgpd:art23:par5` | contenção / direto | E3 → E24 |
| E25 | 2 | `lgpd:art33:inc2` | `lgpd:art33` | contenção / inverso | E2 → E25 |
| E26 | 2 | `$version` | `lgpd:art13` | contenção / direto | E4 → E26 |
| E27 | 2 | `lgpd:art23` | `lgpd:art23:par1` | contenção / direto | E3 → E27 |
| E28 | 2 | `$version` | `lgpd:art4` | contenção / direto | E4 → E28 |
| E29 | 2 | `lgpd:art23` | `lgpd:art23:par3` | contenção / direto | E3 → E29 |

**Chunks acrescentados ao ranking final.**

| Rank final | Artigos | Cosseno | Cosseno com bônus | Caminho | Passagens aceitas |
| --- | --- | --- | --- | --- | --- |
| F15 | `lgpd:art18` | 0,29707752 | 0,33207752 | E7 | — |

Decisões da expansão por caminho e chunk · selecionadas 1, sobreposição 13, similaridade ou relevância insuficientes 15, limite do ranking 5.

- `not_proposed` (87) #1, #2, #3, #4, #5, #6, #7, #8, #9, #10, #11, #12, #13, #14, #15, #16, #17, #18, #19, #20, #21, #22, #23, #24, #25, #26, #27, #28, #29, #30, #31, #32, #33, #34, #35, #36, #37, #38, #39, #40, #41, #42, #43, #44, #45, #46, #47, #48, #49, #50, #51, #52, #53, #54, #55, #56, #57, #58, #59, #60, #61, #62, #63, #64, #65, #66, #67, #68, #69, #70, #71, #72, #73, #74, #75, #76, #77, #78, #79, #80, #81, #82, #83, #84, #85, #86, #87.
- Candidatos excluídos antes da seleção · F16 `invalid_citation`, F17 `invalid_citation`, F18 `invalid_citation`.

</details>

As respostas integrais, os streams e os traces completos estão em evidência local privada. Os eventos em lotes permitiram verificar 669 decisões de passagem e cruzá-las com o catálogo e os snapshots. As sete consultas de trace recuperaram os registros originais. O maior uso de saída foi de 296 tokens em um turno.

## Contribuição do grafo e decisão para o MVP

- **Contribuição observada.** Os 16 acréscimos ao top 18 se distribuíram por seis turnos. Nenhum acrescentou um artigo esperado ausente em D, e nenhum gerou citação final. O P.4 acrescentou 24 chunks com zero citações desses acréscimos. No Q.3, o grafo reposicionou chunks vetoriais e colocou um segundo chunk do art. 6º da Res. 15 em F6 na pergunta de dois atos sobre incidentes. Esse chunk trazia outros parágrafos do artigo. Os caputs dos arts. 6º e 9º, com os prazos gerais, ficaram ausentes em D e em F nessa pergunta.
- **Caso de três fontes.** D tinha 17 chunks da Res. 15 e um da Res. 18, com 23 sementes da Res. 15 e uma da Res. 18. E1 partiu do art. 1º do Anexo da Res. 15 e alcançou o art. 48 da LGPD por remissão. E1 → E18 e E1 → E19 chegaram aos §§ 3º e 2º. As três associações apontavam para o mesmo chunk da LGPD, com cosseno de 0,57880075 ante o limiar de 0,57906538. Ele ficou fora de F. O art. 16 da Res. 18 ficou ausente em D, nos caminhos percorridos e em F. A citação da Res. 18 foi do art. 13, já presente no D10 e movido para F9. Ela trata da comunicação clara e precisa. O art. 18 citado em F5 é da Res. 15.
- **Efeito da combinação na Res. 15.** No mesmo caso, D2 e D13 continham trechos do art. 6º. O caminho E4 chegou ao § 5º, mas apontou para D13, tratado como sobreposição. Esse chunk saiu na combinação final. F2 preservou outro chunk do art. 6º, sem o § 5º necessário para sustentar as condições de envio pelo encarregado ou representante. A citação do art. 4º da Res. 15 cobre o dever do controlador como fonte alternativa. O caso ficou em 0/3 pontos integrais nas fontes exigidas.
- **Avisos e perdas.** Houve três avisos corretos em quatro respostas semanticamente parciais, ante um em seis no O.4 e zero em quatro no P.4. O falso aviso ocorreu em `lgpd-01`, com as duas hipóteses pedidas devidamente sustentadas. A única parcialidade sem aviso ocorreu em `lgpd-anpd18-01`, com a hipótese de dispensa presente no contexto e omitida na seleção. O limite de oito passagens cortou a referência de acesso em `lgpd-02`.
- **Limites da atribuição.** O Q.3 mudou a recuperação e o prompt de seleção. A comparação tem uma execução por pergunta, e o Q.3 expõe o ranking diversificado pré-expansão e o ranking final da mesma chamada. Isso mede quais chunks entraram, saíram e foram citados. O efeito da expansão ou da reordenação sobre o comportamento do gerador permanece indeterminado, pois a geração com o ranking diversificado isolado ficou fora da rodada.
- **Recomendação ao Product Manager.** Adotar o GraphRAG do P.4 como referência para o MVP assistido. Entre as variantes hospedadas, ele sustentou mais pontos essenciais (7/13) e teve a menor latência mediana no cliente (14,92 s). O Q.3 elevou o MRR do primeiro artigo relevante e a sinalização de respostas parciais, com menos pontos completos, maior latência e mais tokens. As três rodadas tiveram 0/3 respostas multidocumentais completas. A cobertura observada sustenta uso assistido com revisão humana para perguntas que exigem vários atos.

## Postflight

- A readiness autenticada respondeu HTTP 200 com estado `ok` no mesmo deployment. A estratégia `graph` foi reconfirmada no inventário de produção, e os sete traces confirmaram o GraphRAG ativo. As três publicações vigentes e a distribuição de 204 vetores foram preservadas. A comparação dos registros do grafo confirmou 676 nós, 1.113 arestas e 713 vínculos.
- SHA-256 do grafo `019fc3d8571562495dfcab09d4b94575a1e6645fae08d3981d6097273bc77a95`. SHA-256 dos vetores `21b92e94f366fa032d58dcb795bae3bda641b0172b6e1660164d35939804cf3c`.
- O ledger reconciliou sete embeddings com as sete janelas de stream e cada tentativa foi a primeira, bem-sucedida e encerrada. Houve zero novas ingestões, reservas abertas, ambiguidades ou overages pendentes. SSE e traces concordaram no uso das sete gerações. Foram 14 chamadas e 36.188 tokens reportados, dos quais 238 de embeddings e 35.950 de geração. O custo monetário ficou indisponível.
