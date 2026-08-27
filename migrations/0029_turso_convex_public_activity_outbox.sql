PRAGMA foreign_keys = ON;

-- Durable bridge from the Turso system of record to the non-authoritative
-- Convex public activity projection. No private application or account data
-- is copied into this table.
CREATE TABLE realtime_projection_outbox (
  id TEXT PRIMARY KEY,
  projection_key TEXT NOT NULL,
  source_event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL CHECK (event_type IN ('UPSERT', 'REMOVE')),
  payload_json TEXT NOT NULL CHECK (json_valid(payload_json)),
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  available_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  processed_at TEXT,
  last_error TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT;

CREATE INDEX realtime_projection_outbox_pending_idx
  ON realtime_projection_outbox(processed_at, available_at, created_at);

CREATE TRIGGER website_content_public_activity_insert
AFTER INSERT ON website_content_items
WHEN NEW.status = 'PUBLISHED'
BEGIN
  INSERT INTO realtime_projection_outbox(
    id, projection_key, source_event_id, event_type, payload_json
  ) VALUES (
    lower(hex(randomblob(16))),
    'content:' || NEW.id,
    'content:' || NEW.id || ':' || NEW.updated_at || ':insert',
    'UPSERT',
    json_object(
      'id', NEW.id,
      'collection', NEW.collection_key,
      'title', COALESCE(json_extract(NEW.data_json, '$.title'), json_extract(NEW.data_json, '$.name'), ''),
      'slug', json_extract(NEW.data_json, '$.slug'),
      'publishedAt', NEW.published_at,
      'updatedAt', NEW.updated_at
    )
  );
END;

CREATE TRIGGER website_content_public_activity_update
AFTER UPDATE OF data_json, status, published_at, updated_at ON website_content_items
WHEN NEW.status = 'PUBLISHED'
BEGIN
  INSERT INTO realtime_projection_outbox(
    id, projection_key, source_event_id, event_type, payload_json
  ) VALUES (
    lower(hex(randomblob(16))),
    'content:' || NEW.id,
    'content:' || NEW.id || ':' || NEW.updated_at || ':update',
    'UPSERT',
    json_object(
      'id', NEW.id,
      'collection', NEW.collection_key,
      'title', COALESCE(json_extract(NEW.data_json, '$.title'), json_extract(NEW.data_json, '$.name'), ''),
      'slug', json_extract(NEW.data_json, '$.slug'),
      'publishedAt', NEW.published_at,
      'updatedAt', NEW.updated_at
    )
  );
END;

CREATE TRIGGER website_content_public_activity_remove
AFTER UPDATE OF status ON website_content_items
WHEN OLD.status = 'PUBLISHED' AND NEW.status != 'PUBLISHED'
BEGIN
  INSERT INTO realtime_projection_outbox(
    id, projection_key, source_event_id, event_type, payload_json
  ) VALUES (
    lower(hex(randomblob(16))),
    'content:' || NEW.id,
    'content:' || NEW.id || ':' || NEW.updated_at || ':remove',
    'REMOVE',
    json_object('id', NEW.id, 'updatedAt', NEW.updated_at)
  );
END;

-- Seed the projection without mutating canonical content records.
INSERT INTO realtime_projection_outbox(
  id, projection_key, source_event_id, event_type, payload_json
)
SELECT
  lower(hex(randomblob(16))),
  'content:' || id,
  'content:' || id || ':' || updated_at || ':backfill',
  'UPSERT',
  json_object(
    'id', id,
    'collection', collection_key,
    'title', COALESCE(json_extract(data_json, '$.title'), json_extract(data_json, '$.name'), ''),
    'slug', json_extract(data_json, '$.slug'),
    'publishedAt', published_at,
    'updatedAt', updated_at
  )
FROM website_content_items
WHERE status = 'PUBLISHED';
