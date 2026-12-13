# Step Q · Refinamento da recuperação GraphRAG

O ganho de Recall@18 no ensaio local veio da recuperação diversificada, que passou de 66,67% a 80,56%. O grafo preservou esse resultado e devolveu ao contexto sete passagens que haviam sido propostas no Step P.4. No caso de três fontes, o GraphRAG distribuiu as sementes pelos três atos, mas recuperou apenas um dos três artigos esperados.

## Base e método

- Base `067d7bea11b70b0477090139b242398eaabf3102`. No Step P.4 hospedado, o GraphRAG obteve Recall@18 de 88,89%, MRR de 0,75, 7/13 pontos essenciais completos, 2/6 respostas pertinentes completas e 0/3 multidocumentais completas. A rodada acrescentou 24 chunks ao top 18 pelo grafo e citou zero desses acréscimos. No caso de três fontes, todas as sementes e travessias ficaram na Resolução 15. [Step P.4](step-p-report.md) · [Baseline vetorial hospedado O.4](step-o-report.md)
- A fixture executou PgVector e o grafo em PostgreSQL 17 descartável, com os três snapshots congelados, 204 chunks, 676 nós e 1.113 arestas. A impressão digital da materialização local coincidiu com a histórica do Step P.4. Os vetores reais de chunks e perguntas estavam indisponíveis nos artefatos locais consultados. As três variantes usaram a mesma representação lexical simulada e as mesmas sete perguntas do Gold v3. Os artigos esperados entraram apenas no cálculo das métricas. [Gold v3](gold-v3.jsonl) · [Step P](../../docs/rag/step-p-graphrag.md)
- A variante global usa a ordenação original do PgVector. A diversificada combina a busca global com até oito vizinhos por publicação vigente e aplica ordenação complementar. A variante com grafo parte exatamente do ranking diversificado e acrescenta a expansão. Cada recuperação usa um único embedding da pergunta.
- O replay reaplica propostas dos sete traces privados do Step P.4, inclusive referências com IDs recuperáveis descartadas pelo limite. A correspondência usa documento, versão e offsets UTF-16. A ordem integral das propostas originais é incompleta e passagens ausentes do novo contexto deixam de participar. O replay exercita a seleção local a partir das propostas históricas. O novo prompt e a completude semântica permanecem sem medição com o gerador real.

## Resultados offline com vetores simulados

O Recall@18 é a média por pergunta da fração de artigos esperados recuperados. O MRR usa o primeiro rank de um artigo esperado. O controle fora do escopo fica fora dos denominadores dessas métricas. Artigos reaparecendo em perguntas diferentes contam uma vez por pergunta.

| Métrica | Global | Diversificado | Diversificado + grafo |
| --- | ---: | ---: | ---: |
| Recall@18 médio | 66,67% | 80,56% | 80,56% |
| MRR | 0,361 | 0,608 | 0,608 |
| Ocorrências de artigos esperados | 7/12 | 9/12 | 9/12 |
| Passagens selecionadas no replay histórico | 27 | 32 | 37 |
| Chunks acrescentados pelo grafo ao top 18 | — | — | 9 |
| Passagens selecionadas no replay com span ausente no contexto diversificado | — | — | 7 |
| Abstenção esperada no controle fora do escopo | 1/1 | 1/1 | 1/1 |

| Pergunta | Artigos global → diversificado → grafo | Primeiro rank | Chunks acrescentados pelo grafo | Novas passagens selecionadas no replay |
| --- | --- | --- | ---: | ---: |
| `lgpd-01` | 1/1 → 1/1 → 1/1 | 8 → 1 → 1 | 3 | 5 |
| `lgpd-02` | 1/2 → 2/2 → 2/2 | 2 → 1 → 1 | 3 | 2 |
| `lgpd-03` | 1/1 → 1/1 → 1/1 | 7 → 5 → 5 | 2 | 0 |
| `lgpd-anpd15-01` | 2/3 → 3/3 → 3/3 | 3 → 4 → 4 | 1 | 0 |
| `lgpd-anpd18-01` | 1/2 → 1/2 → 1/2 | 1 → 1 → 1 | 0 | 0 |
| `lgpd-anpd15-anpd18-01` | 1/3 → 1/3 → 1/3 | 16 → 5 → 5 | 0 | 0 |
| `lgpd-out-01` | — | — | 0 | 0 |

- No caso de três fontes, o ranking global simulado já continha chunks dos três atos. A variante com grafo usou 13 sementes da Resolução 15, 6 da Resolução 18 e 5 da LGPD. O ranking final ficou com 12, 3 e 3 chunks, respectivamente. Continuaram ausentes o art. 48 da LGPD e o art. 16 do Anexo da Resolução 18. Em `lgpd-anpd18-01`, também faltou um dos dois artigos esperados.
- O controle de concentração restringiu artificialmente só a consulta global à Resolução 15. A busca por publicação recuperou a Resolução 18 e a expansão usou sementes dessa fonte. Em outra pergunta, direcionada ao consentimento na LGPD, o primeiro chunk e pelo menos quatro dos cinco primeiros vieram da LGPD.
- O grafo devolveu ao contexto sete spans históricos ausentes no diversificado, em duas perguntas sobre a LGPD. O replay mede disponibilidade de passagens e reaproveitamento de propostas. Uma passagem pode ser necessária sem cobrir todas as condições, exceções ou fontes de um ponto.

## Implementação e controles

Cada busca por documento usa o embedding da busca global e a publicação vigente do documento. Similaridade cosseno, termos da pergunta e dispositivos mencionados qualificam os candidatos. A ordenação reduz repetições de um mesmo artigo e favorece novidades pertinentes. A seleção das sementes alterna entre publicações qualificadas. O ranking final preserva a cabeça de quatro candidatos diversificados e favorece os chunks vetoriais que representam dispositivos sem outra cobertura no conjunto de candidatos.

O grafo usa o texto do subdispositivo para priorizar vizinhos. Considera remissões diretas, relações temáticas que correspondem a um termo da pergunta e contexto ascendente ou descendente pertinente. Uma remissão à versão pode avançar para até dois artigos qualificados no segundo salto. A expansão revalida as publicações em uma transação de leitura, visita cada nó uma vez e admite até seis chunks do grafo no top 18.

O seletor recebe trechos literais deduplicados por documento, versão e offsets, com identificação da fonte. A instrução prioriza os pontos centrais e pede a indicação de lacunas mesmo quando há sustentação parcial. O formatador mantém a abstenção, limita a oito passagens e sinaliza lacunas declaradas, pontos sem evidência, IDs inválidos e perdas de referências indispensáveis pelo limite no novo formato.

## Validação e limitações

- `npm test` passou com 353 testes. `npm run typecheck` e `npm run build` passaram.
- A integração local do grafo passou com 8 testes. Cobriu autenticação do workflow, procedência, expansão seletiva entre atos e versões, ciclos, relevância documental, exclusão de versões não vigentes, abstenção e limites de inferência. A integração local de retrieval passou com 6 testes e verificou a rota autenticada, as publicações, a concorrência com substituição e o orçamento simulado.
- Para reproduzir, use a fixture PostgreSQL 17 vazia já preparada com o schema do Step P. A variável de traces é opcional. Quando ausente, a comparação de retrieval roda sem os números de replay.

  ```bash
  RAG_DOCUMENT_SNAPSHOT_DIR=/caminho/privado/quarentena \
  RAG_STEP_P4_TRACE_DIR=/caminho/privado/step-p4 \
  node --experimental-strip-types --test scripts/test-knowledge-graph-local.ts
  ```

- Os vetores lexicais simulados têm outra distribuição de scores e ranks. A diversificação acrescenta uma consulta PgVector por publicação quando há mais de uma, e a caminhada lê o texto normalizado das publicações com grafo no escopo. O ensaio local não mede a latência desses passos em produção. Também não mede completude semântica, seleção com o novo prompt, uso de tokens ou custos reais.
- A execução usou zero chamadas pagas, uma chamada simulada de embedding por recuperação e até uma chamada simulada de geração por turno nos controles do agente, com zero retries de inferência. As operações de fixture ocorreram no PostgreSQL 17 local já existente.
