import type { RuntimeBindings } from "../types";

interface ProjectionRow {
  id: string;
  projection_key: string;
  source_event_id: string;
  event_type: "UPSERT" | "REMOVE";
  payload_json: string;
  attempt_count: number;
}

const MAX_BATCH_SIZE = 25;

function retryAt(attemptCount: number): string {
  const minutes = Math.min(60, 2 ** Math.min(attemptCount, 6));
  return new Date(Date.now() + minutes * 60_000).toISOString();
}

function configuration(env: RuntimeBindings): { endpoint: string; token: string } | null {
  const siteUrl = env.CONVEX_SITE_URL?.trim();
  const token = env.CONVEX_INGEST_TOKEN?.trim();
  if ((!siteUrl || !token) && !["staging", "production"].includes(env.ENVIRONMENT)) return null;
  if (!siteUrl || !token) {
    throw new Error("CONVEX_SITE_URL and CONVEX_INGEST_TOKEN must be configured together.");
  }
  return {
    endpoint: `${siteUrl.replace(/\/$/u, "")}/api/realtime/public-activity`,
    token,
  };
}

async function markFailure(env: RuntimeBindings, row: ProjectionRow, error: unknown): Promise<void> {
  const message = (error instanceof Error ? error.message : String(error)).slice(0, 500);
  await env.DB.prepare(
    `UPDATE realtime_projection_outbox
     SET attempt_count = attempt_count + 1, available_at = ?, last_error = ?
     WHERE id = ? AND processed_at IS NULL`,
  ).bind(retryAt(row.attempt_count + 1), message, row.id).run();
}

export async function dispatchRealtimeProjections(env: RuntimeBindings): Promise<{ processed: number; failed: number }> {
  const config = configuration(env);
  if (!config) return { processed: 0, failed: 0 };

  const pending = await env.DB.prepare(
    `SELECT id, projection_key, source_event_id, event_type, payload_json, attempt_count
     FROM realtime_projection_outbox
     WHERE processed_at IS NULL AND available_at <= ?
     ORDER BY created_at ASC LIMIT ?`,
  ).bind(new Date().toISOString(), MAX_BATCH_SIZE).all<ProjectionRow>();

  let processed = 0;
  let failed = 0;
  for (const row of pending.results) {
    try {
      const response = await fetch(config.endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          projectionKey: row.projection_key,
          sourceEventId: row.source_event_id,
          eventType: row.event_type,
          payload: JSON.parse(row.payload_json) as Record<string, unknown>,
        }),
      });
      if (!response.ok) throw new Error(`Convex projection request failed with HTTP ${response.status}.`);
      await env.DB.prepare(
        `UPDATE realtime_projection_outbox
         SET processed_at = ?, last_error = NULL
         WHERE id = ? AND processed_at IS NULL`,
      ).bind(new Date().toISOString(), row.id).run();
      processed += 1;
    } catch (error) {
      await markFailure(env, row, error);
      failed += 1;
    }
  }
  return { processed, failed };
}
