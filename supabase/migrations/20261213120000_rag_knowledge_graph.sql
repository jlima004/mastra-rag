BEGIN;

-- A single materialized graph for the E2 S512 retrieval space.
CREATE TABLE rag.knowledge_graph_publication (
  chunk_set_id text PRIMARY KEY,
  document_id text NOT NULL UNIQUE,
  version_id text NOT NULL,
  fingerprint text NOT NULL CHECK (fingerprint ~ '^[0-9a-f]{64}$'),
  FOREIGN KEY (document_id, chunk_set_id) REFERENCES rag.chunk_set (document_id, chunk_set_id) ON DELETE CASCADE,
  FOREIGN KEY (document_id, version_id) REFERENCES rag.document_version (document_id, version_id) ON DELETE CASCADE
);

CREATE TABLE rag.knowledge_graph_node (
  node_id text PRIMARY KEY CHECK (node_id ~ '^[0-9a-f]{64}$'),
  chunk_set_id text NOT NULL REFERENCES rag.knowledge_graph_publication ON DELETE CASCADE,
  locator text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('document','version','article','paragraph','inciso','alinea')),
  UNIQUE (chunk_set_id, locator),
  UNIQUE (node_id, chunk_set_id)
);

CREATE TABLE rag.knowledge_graph_chunk (
  node_id text NOT NULL,
  chunk_set_id text NOT NULL,
  chunk_id text NOT NULL REFERENCES rag.chunk ON DELETE CASCADE,
  PRIMARY KEY (node_id, chunk_id),
  FOREIGN KEY (node_id, chunk_set_id) REFERENCES rag.knowledge_graph_node (node_id, chunk_set_id) ON DELETE CASCADE
);
CREATE INDEX knowledge_graph_chunk_seed ON rag.knowledge_graph_chunk (chunk_id);

CREATE TABLE rag.knowledge_graph_edge (
  edge_id text PRIMARY KEY CHECK (edge_id ~ '^[0-9a-f]{64}$'),
  from_node_id text NOT NULL REFERENCES rag.knowledge_graph_node ON DELETE CASCADE,
  to_node_id text REFERENCES rag.knowledge_graph_node ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('contains','reference','theme')),
  evidence_start integer,
  evidence_end integer,
  target_start integer,
  target_end integer,
  term text,
  target_hint text,
  unresolved_reason text CHECK (unresolved_reason IN ('unknown_act','missing_locator','ambiguous_locator','unsupported_syntax')),
  CHECK ((to_node_id IS NULL) = (unresolved_reason IS NOT NULL)),
  CHECK (from_node_id <> to_node_id OR kind = 'reference'),
  CHECK ((kind = 'contains' AND evidence_start IS NULL AND evidence_end IS NULL)
    OR (kind <> 'contains' AND evidence_start IS NOT NULL AND evidence_end IS NOT NULL
        AND evidence_start >= 0 AND evidence_end > evidence_start)),
  CHECK ((kind = 'theme' AND term IS NOT NULL AND target_start IS NOT NULL AND target_end IS NOT NULL
            AND target_start >= 0 AND target_end > target_start)
    OR (kind <> 'theme' AND term IS NULL AND target_start IS NULL AND target_end IS NULL)),
  CHECK ((kind = 'reference') = (target_hint IS NOT NULL))
);
CREATE INDEX knowledge_graph_edge_from ON rag.knowledge_graph_edge (from_node_id);
CREATE INDEX knowledge_graph_edge_to ON rag.knowledge_graph_edge (to_node_id) WHERE to_node_id IS NOT NULL;

ALTER TABLE rag.knowledge_graph_publication ENABLE ROW LEVEL SECURITY;
ALTER TABLE rag.knowledge_graph_node ENABLE ROW LEVEL SECURITY;
ALTER TABLE rag.knowledge_graph_chunk ENABLE ROW LEVEL SECURITY;
ALTER TABLE rag.knowledge_graph_edge ENABLE ROW LEVEL SECURITY;
CREATE POLICY rag_app_graph_publication ON rag.knowledge_graph_publication TO rag_app USING (true) WITH CHECK (true);
CREATE POLICY rag_app_graph_node ON rag.knowledge_graph_node TO rag_app USING (true) WITH CHECK (true);
CREATE POLICY rag_app_graph_chunk ON rag.knowledge_graph_chunk TO rag_app USING (true) WITH CHECK (true);
CREATE POLICY rag_app_graph_edge ON rag.knowledge_graph_edge TO rag_app USING (true) WITH CHECK (true);
REVOKE ALL ON rag.knowledge_graph_publication, rag.knowledge_graph_node,
  rag.knowledge_graph_chunk, rag.knowledge_graph_edge FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON rag.knowledge_graph_publication, rag.knowledge_graph_node,
  rag.knowledge_graph_chunk, rag.knowledge_graph_edge TO rag_app;

COMMIT;
