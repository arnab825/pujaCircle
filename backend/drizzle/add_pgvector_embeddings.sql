-- Enable pgvector extension (idempotent)
CREATE EXTENSION IF NOT EXISTS vector;

-- Add nullable embedding columns to priest_services
ALTER TABLE priest_services
  ADD COLUMN IF NOT EXISTS embedding vector(384),
  ADD COLUMN IF NOT EXISTS embedding_model varchar(120),
  ADD COLUMN IF NOT EXISTS embedding_content_hash varchar(64);

-- Future HNSW index strategy (run once dataset grows, e.g. > 1,000 rows):
-- CREATE INDEX IF NOT EXISTS priest_services_embedding_hnsw_idx
--   ON priest_services USING hnsw (embedding vector_cosine_ops);
