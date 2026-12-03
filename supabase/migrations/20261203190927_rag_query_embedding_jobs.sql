BEGIN;

-- Query calls get their own ledger parent without referencing a document.
-- Existing reservation, attempt, budget scope and rag_app policies apply.
ALTER TABLE rag.ingestion_job
  DROP CONSTRAINT ingestion_job_kind_check,
  ADD CONSTRAINT ingestion_job_kind_check CHECK (kind IN ('ingest','reindex','delete','gc','query'));

COMMIT;
