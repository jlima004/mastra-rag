# Step P · GraphRAG normativo

## Arquitetura

O workflow autenticado `knowledge-graph-build` materializa o grafo no schema privado `rag`, com RLS e acesso de leitura, inserção e remoção pela role existente `rag_app`. O catálogo E2 continua sendo a autoridade para publicações vigentes, versões, texto normalizado e chunks S512. O grafo usa chaves determinísticas por documento, versão e locator. A raiz documental mantém identidade estável por documento. As referências são direcionadas e registram o intervalo UTF-16 da menção, o identificador procurado e o motivo quando a resolução fica pendente. As relações temáticas conectam termos definidos expressamente em incisos a ocorrências literais em outros artigos, com offsets nos dois dispositivos.

A prévia lista as publicações, as contagens e uma impressão digital. A execução recalcula o mesmo plano, confere a impressão digital e troca a materialização em uma transação. Construções concorrentes são serializadas. Um plano já persistido retorna `no_op`. O grafo reutiliza o catálogo publicado, inclusive quando o arquivo privado da ingestão está indisponível no Studio.

Quando `RAG_RETRIEVAL_STRATEGY=graph`, o agente começa com até 18 candidatos do PgVector. O retrieval escolhe até 12 artigos e 12 dispositivos subordinados como sementes. A caminhada considera contenção nas duas direções sem subir às versões ou documentos, referências resolvidas nos dois sentidos e relações temáticas quando o termo aparece na pergunta. Examina até quatro vizinhos por nó e aceita até 24 novos nós por salto, com profundidade máxima de dois e visita única por nó. Candidatos dos nós alcançados recebem similaridade cosseno usando o mesmo embedding da pergunta e um bônus limitado por tipo de relação e distância. Os oito primeiros candidatos vetoriais vigentes são preservados. A combinação admite até seis candidatos adicionais e mantém o teto de 18. Publicações, nós dos dois lados de cada aresta e chunks finais são revalidados sob uma mesma visão de leitura do catálogo.

O agente mantém a geração existente com `gpt-4.1-mini`, teto de 768 tokens de saída, até oito passagens distintas e zero retries. O modelo continua responsável por propor evidência direta para cada ponto, com abstenção quando ela falta. O servidor continua conferindo citações e offsets e renderizando as passagens literais. A telemetria registra IDs e scores dos candidatos, sementes, arestas e sentidos percorridos, profundidade, destinos e motivos de recusa, sem gravar perguntas ou conteúdo dos trechos nesses eventos. O agente vetorial e a rota interna vetorial permanecem disponíveis.

## Reproduzir e operar

Use um PostgreSQL 17 descartável com pgvector, o setup E1/E2 e a migração de retrieval aplicados. Aplique a migração [20261213120000_rag_knowledge_graph.sql](../../supabase/migrations/20261213120000_rag_knowledge_graph.sql) nesse banco e use a fixture local vazia, com a identificação exigida por `scripts/e2-local.ts`. Informe o diretório privado dos snapshots e, para repetir o replay do Step O, o diretório privado que contém `joined.json`.

```bash
RAG_DOCUMENT_SNAPSHOT_DIR=/caminho/privado/quarentena \
RAG_STEP_O_TRACE_DIR=/caminho/privado/step-o \
node --experimental-strip-types --test scripts/test-knowledge-graph-local.ts
```

Em uma futura janela de operação hospedada autorizada:

1. Confirme as publicações E2 esperadas e revise e aplique a migração ao schema privado pela sessão de operação. Mantenha a estratégia `vector` durante a preparação.
2. No Studio autenticado, inicie `knowledge-graph-build` com `{"mode":"preview"}`. Confira publicações, versões, contagens e referências pendentes.
3. Execute com `{"mode":"execute","expectedFingerprint":"<fingerprint da prévia>"}`. Confira o resultado e repita a prévia após qualquer mudança de publicação. Reexecute a construção após uma substituição para permitir a expansão na nova versão. O retrieval remove a versão anterior assim que ela deixa a publicação vigente.
4. Quando a ativação estiver autorizada, configure `RAG_RETRIEVAL_STRATEGY=graph` no servidor. A configuração `vector` restaura o modo vetorial. As autorizações existentes de embedding e geração continuam em vigor.

## Limitações

O extrator cobre formas explícitas do português jurídico do corpus, incluindo artigo, parágrafo, inciso, alínea, anexos identificados pelo processamento E2 e atos reconhecíveis por tipo e número. Remissões em listas ou com destino ambíguo ficam pendentes quando reconhecidas. Formas fora da gramática podem passar sem detecção. As relações temáticas cobrem termos compostos definidos literalmente, com ativação pela forma textual na pergunta. Variações lexicais, relações implícitas e relevância semântica exigem avaliação adicional.

O replay offline mantém a ordem dos candidatos e as propostas reconstruíveis do Step O, com similaridade local simulada. Ele mede mudanças de contexto e reordenação e conserva as lacunas em que o modelo histórico deixou de propor um trecho. A avaliação da geração com o contexto expandido fica para uma execução autorizada.

## Resultados locais

O PostgreSQL 17 descartável recebeu uma cópia dos registros S512 dos três snapshots congelados e uma projeção de 204 vetores simulados. A construção, a concorrência e a reconstrução preservaram a impressão digital da projeção local. A prévia e a primeira persistência produziram a mesma impressão digital do grafo. A repetição devolveu `no_op`. Os vínculos e os intervalos de procedência foram conferidos com os blocos dos snapshots originais.

| Nós | Quantidade | Relações e vínculos | Quantidade |
| --- | ---: | --- | ---: |
| Documento | 3 | Contenção | 673 |
| Versão | 3 | Referência explícita | 217 |
| Artigo | 131 | Temática | 223 |
| Parágrafo | 175 | Nó–chunk | 713 |
| Inciso | 339 | | |
| Alínea | 25 | | |
| **Total de nós** | **676** | **Total de arestas** | **1.113** |

Das 217 referências explícitas, 91 foram resolvidas e 126 permaneceram pendentes. As pendências incluem 110 atos sem correspondência no corpus, oito formas fora da gramática de resolução, seis locators ausentes e dois ambíguos. Entre as resolvidas, 26 cruzam documentos. Quatro dessas 26 têm um artigo como alvo e as demais apontam à versão do ato citado como um todo. No controle dirigido, a expansão partiu do art. 1º do Anexo da Resolução ANPD 15, alcançou o art. 48 da LGPD por uma referência explícita e percorreu contenção para alcançar parágrafos em até dois saltos.

### Replay dos traces do Step O

A ordem inicial vem dos sete traces privados. Os vetores da pergunta e dos chunks são representações lexicais simuladas, usadas somente no ensaio offline. Os artigos esperados entram apenas na medição após o ranking. A reconstrução reaplica as propostas históricas identificáveis por chunk e offsets quando o trecho continua disponível, incluindo referências rejeitadas pelo limite. A ordem original de todas as referências dentro de cada ponto está incompleta no trace. O replay reaproveita propostas para os trechos que já estavam no contexto histórico.

| Caso | Fontes iniciais → finais | Chunks acrescentados | Artigos esperados antes → depois |
| --- | --- | ---: | --- |
| `lgpd-01` | LGPD → LGPD, ANPD 15, ANPD 18 | 5 | 1/1 → 1/1 |
| `lgpd-02` | LGPD → LGPD, ANPD 15 | 6 | 2/2 → 2/2 |
| `lgpd-03` | LGPD → LGPD, ANPD 18 | 6 | 1/1 → 1/1 |
| `lgpd-anpd15-01` | LGPD, ANPD 15 → mesmas fontes | 1 | 3/3 → 3/3 |
| `lgpd-anpd18-01` | LGPD, ANPD 18 → mesmas fontes | 4 | 2/2 → 2/2 |
| `lgpd-anpd15-anpd18-01` | ANPD 15 → ANPD 15 | 2 | 1/3 → 1/3 |
| `lgpd-out-01` | LGPD, ANPD 15 → mesmas fontes | 6 | Fora do escopo |

O caso de três fontes permaneceu sem os artigos esperados da LGPD e da Resolução ANPD 18. Nos casos só sobre LGPD, a expansão trouxe atos adicionais sem elevar a cobertura esperada. O replay manteve a abstenção do controle fora do escopo e reproduziu descartes no limite em cinco casos pertinentes. A cobertura observada serve para diagnosticar o ranking e o limite de passagens. A completude semântica com novas propostas do gerador ainda precisa de validação. [Baseline hospedado do Step O](../../eval/retrieval/step-o-report.md)

A suíte `npm test`, `npm run typecheck`, `npm run build` e a integração local do Step P cobriram a autenticação do workflow, prévia, rejeição de plano desatualizado, replay idempotente e concorrente, procedência de todas as arestas, contenção, expansão entre atos, filtros, ciclos, versões não vigentes, preservação do retrieval vetorial, abstenção, oito passagens e uma chamada simulada por etapa de inferência. O teste usou zero chamadas pagas.

Passaram também as integrações locais E2 de ingestão simulada, retenção, orçamento e retrieval vetorial, além do teste de autenticação do workflow no bundle de produção executado localmente.
