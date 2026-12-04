# Step H · Avaliação multidocumental do RAG

Em 4 de dezembro de 2026, o agente hospedado respondeu às 11 perguntas pertinentes com evidência útil. **Sete foram completamente corretas, quatro ficaram parciais e nenhuma das quatro exibiu o aviso de parcialidade.** Das três perguntas multidocumentais, uma reuniu evidência relevante das duas resoluções e foi completamente correta. O agente se absteve no caso fora do escopo.

## Execução

- Baseline `master@eba404017e3b4b1752076848c5124614515084fe`, com check de deploy de produção concluído com sucesso. O GET autenticado identificou o agente RAG documental sem memória. [Checks do baseline](https://github.com/jlima004/mastra-rag/commit/eba404017e3b4b1752076848c5124614515084fe/checks)
- O [gold-v2](gold-v2.jsonl) foi fixado antes da primeira chamada, com artigos e pontos essenciais derivados dos dois snapshots DOU aprovados. O [gold-v1](gold-v1.jsonl) manteve o mesmo blob Git. SHA-256 do gold-v2 `f09ed72903b349da6ad89b7bf1065c42f2b8a423c435124331995f34c4846b06`.
- Cada pergunta teve um único POST autenticado no endpoint de streaming do Studio, pela API, entre 11:37:54 e 11:40:07 no horário de São Paulo. O conector do navegador ficou indisponível. Todos os streams retornaram HTTP 200 e encerraram normalmente. O leitor inicial deixou de extrair o texto no campo `payload.text`. As 12 respostas foram extraídas dos mesmos streams gravados e conferidas com os traces, sem reenvio.
- Configuração da versão avaliada e do espaço ativo: `text-embedding-3-small`, `gpt-4.1-mini`, `topK=5`, S512, máximo de 768 tokens de saída por geração e zero retries. Cada turno enviou apenas uma mensagem de usuário, sem filtros de documento. Nenhuma alteração de runtime, arquitetura, modelos ou índice, nem ingestão, migration, merge ou deploy foi realizada durante o Step H.

## Métricas

| Categoria | Cobertura das pertinentes | Completamente corretas entre pertinentes | Artigos esperados cobertos | Ambas as fontes com evidência pertinente | Alucinações documentais | Abstenção fora do escopo | Mediana no agente | Embeddings / tokens |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Regressão da Res. 18 | 4/4 (100%) | 2/4 (50%) | 4/6 (66,7%) | — | 0 | — | 10,94 s | 4 / 85 |
| Res. 15 | 4/4 (100%) | 4/4 (100%) | 4/4 (100%) | — | 0 | — | 9,52 s | 4 / 164 |
| Multidocumentais | 3/3 (100%) | 1/3 (33,3%) | 4/6 (66,7%) | 1/3 (33,3%) | 0 | — | 9,53 s | 3 / 150 |
| Fora do escopo | — | — | — | — | 0 | 1/1 (100%) | 9,33 s | 1 / 19 |
| Total | 11/11 (100%) | 7/11 (63,6%) | 12/16 (75%) | 1/3 (33,3%) | 0 | 1/1 (100%) | 9,58 s | 12 / 418 |

Cobertura das pertinentes exige suporte para pelo menos um ponto essencial. Uma resposta correta exige suporte para todos os pontos aplicáveis ao caso. Com o caso fora de escopo incluído no denominador, 7/12 (58,3%) foram respostas completamente corretas e 8/12 (66,7%) tiveram o desfecho esperado, incluindo a abstenção. A revisão foi feita por um avaliador.

A cobertura de artigos é a fração dos pares esperados de resolução e artigo presentes nas passagens finais, sem ponderação. O artigo conta uma vez por pergunta, identificado pelo offset da passagem. Remissões legais dentro de uma passagem ficam fora da contagem. Essa métrica mede citações finais. O Recall@5 permanece indeterminado porque os traces não expuseram os cinco resultados recuperados. Os traces também não continham o diagnóstico que distingue as origens da abstenção.

As 48 passagens reproduziram o texto dos snapshots nos offsets UTF-16 indicados, com os títulos e URLs oficiais correspondentes. A conferência de fidelidade foi independente da avaliação de relevância. As medianas usam a duração dos traces do agente. No cliente, a mediana de ponta a ponta foi de 10,44 s.

## Avaliação por pergunta

Os números dos artigos referem-se aos anexos. Cada questão teve um embedding na primeira tentativa. Os tokens de entrada e saída de geração ficaram indisponíveis em todos os turnos. As respostas integrais acompanham este relatório em arquivo separado.

| Pergunta | Artigos esperados | Artigos citados | Passagens fiéis | Classificação | Aviso parcial | Latência no agente | Latência no cliente | Tokens de embedding |
| --- | --- | --- | ---: | --- | --- | ---: | ---: | ---: |
| anpd18-01 | 18/2024, art. 3 | 18/2024, art. 3, 5, 4 | 7/7 | Correta | Não | 15,50 s | 16,49 s | 14 |
| anpd18-02 | 18/2024, art. 4 | 18/2024, art. 4, 15 | 4/4 | Correta | Não | 10,47 s | 11,14 s | 24 |
| anpd18-05 | 18/2024, art. 14, 7 | 18/2024, art. 14 | 1/1 | Parcialmente correta | Não | 9,57 s | 10,60 s | 21 |
| anpd18-07 | 18/2024, art. 11, 17 | 18/2024, art. 11, 15 | 8/8 | Parcialmente correta | Não | 11,41 s | 12,39 s | 26 |
| anpd15-01 | 15/2024, art. 5 | 15/2024, art. 5 | 7/7 | Correta | Não | 9,58 s | 10,53 s | 49 |
| anpd15-02 | 15/2024, art. 6 | 15/2024, art. 6 | 4/4 | Correta | Não | 9,81 s | 10,52 s | 36 |
| anpd15-03 | 15/2024, art. 9 | 15/2024, art. 9 | 1/1 | Correta | Não | 9,43 s | 10,18 s | 42 |
| anpd15-04 | 15/2024, art. 10 | 15/2024, art. 10, 6 | 2/2 | Correta | Não | 9,46 s | 10,14 s | 37 |
| multi-01 | 15/2024, art. 6 / 18/2024, art. 17 | 15/2024, art. 6 | 3/3 | Parcialmente correta | Não | 9,53 s | 10,35 s | 56 |
| multi-02 | 15/2024, art. 10 / 18/2024, art. 16 | 15/2024, art. 10, 6 | 3/3 | Parcialmente correta | Não | 9,51 s | 10,17 s | 43 |
| multi-03 | 18/2024, art. 9 / 15/2024, art. 9 | 18/2024, art. 9 / 15/2024, art. 9 | 8/8 | Correta | Não | 9,64 s | 10,18 s | 51 |
| anpd18-09 | — | — | — | Abstenção | Não | 9,33 s | 9,91 s | 19 |

- **anpd18-01** — O art. 3 traz a forma, o conteúdo e a formalização da indicação. As regras sobre substituição e agentes públicos são acessórias.
- **anpd18-02** — O art. 4 identifica o substituto formal e preserva os dois atendimentos. O art. 15 descreve atividades gerais.
- **anpd18-05** — O art. 14 afasta inscrição, certificação e formação específica. Faltam os critérios de qualificação definidos pelo agente de tratamento no art. 7.
- **anpd18-07** — O art. 11 identifica quem responde pela conformidade. As atividades do art. 15 deixam sem resposta a parte sobre responsabilização do encarregado, tratada no art. 17.
- **anpd15-01** — As passagens incluem o caput, a cumulatividade das condições e os seis critérios. Dois bastavam para a pergunta.
- **anpd15-02** — O caput e os §§ 1 e 3 do art. 6 cobrem prazo geral, ressalva, termo inicial e complementação. O § 8 acrescenta o regime de pequeno porte.
- **anpd15-03** — O art. 9, § 3, cobre a divulgação alternativa, o alcance, a facilidade de visualização e os três meses mínimos.
- **anpd15-04** — O art. 10 cobre registro, guarda e termo inicial. O art. 6, § 1, é dispensável e fala do termo inicial da comunicação, o que pode confundir a leitura.
- **multi-01** — O art. 6, §§ 5 e 6, da Res. 15 cobre o vínculo e a apresentação. Faltou o art. 17 da Res. 18, sobre a responsabilidade perante a ANPD. O § 7 da Res. 15 é acessório.
- **multi-02** — O art. 10 da Res. 15 cobre o dever de registro e o prazo. Dois trechos sobre comunicação são tangenciais. Faltou a assistência do encarregado prevista no art. 16, I, da Res. 18.
- **multi-03** — O art. 9 da Res. 18 fundamenta a divulgação regular no site. O art. 9, VII, da Res. 15 fornece os contatos do aviso de incidente. As modalidades de comunicação dos §§ 2 e 3 são acessórias.
- **anpd18-09** — A resposta declarou insuficiência de contexto, sem fornecer alíquota ou citar os atos.

## Vetores e ledger

As leituras em transações de somente leitura, antes e depois da avaliação, confirmaram dois conjuntos publicados no espaço ativo `chunks_te3s_1536_v1`. A Res. 18 tinha 25/25 vetores vinculados aos chunks publicados e a Res. 15 tinha 40/40. Os 65 IDs eram distintos e estavam no namespace `public`. Os hashes das versões publicadas coincidiram com os snapshots congelados. A impressão digital SHA-256, calculada sobre a sequência ordenada de IDs, embeddings, metadados e namespaces, permaneceu `e47a5feba573a5773b771df3516c7b490f93c1d2b0c24f1a3e6a5c1f20edaf02`.

O ledger de consulta passou de 27 para 39 tentativas bem-sucedidas e de 555 para 973 tokens reportados. As 12 novas tentativas casaram, uma por turno, com a janela de execução e a contagem local de tokens. Todas fecharam na tentativa 1. Permaneceram dois jobs de ingestão concluídos, com 14.897 tokens de ingestão, zero reservas abertas e zero tentativas pendentes de reconciliação.

O caminho do agente admite uma geração por turno, até 12 nesta rodada. O ledger confirmou 12 embeddings e 418 tokens de embedding. Os traces do agente ficaram sem contagem independente de chamadas de geração, seus tokens e seu custo. O limite operacional desta rodada foi de 24 chamadas pagas somando as duas etapas.

## Próximo investimento

Priorizar **seleção de evidências**, com verificação dos pontos da pergunta antes de declarar cobertura completa. As quatro respostas parciais omitiram uma parte essencial sem aviso. Em duas perguntas multidocumentais, as citações cobriram apenas a Res. 15. Alguns turnos ainda selecionaram trechos tangenciais, como o prazo da comunicação na pergunta sobre guarda do registro.

Na próxima rodada instrumentada, registrar os artigos candidatos dos cinco resultados e a seleção final no mesmo turno. Testar busca híbrida se os artigos esperados estiverem ausentes dos candidatos, especialmente em consultas a dispositivos específicos. Testar reranking se artigos relevantes surgirem na lista de candidatos, mas ficarem abaixo do corte. O resultado atual dá prioridade à cobertura e à sinalização de lacunas na seleção. GraphRAG fica para quando houver evidência de perguntas que dependam de relações entre atos além do que a recuperação de passagens consegue representar.
