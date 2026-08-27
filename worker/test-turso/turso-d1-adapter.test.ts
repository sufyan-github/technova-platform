import { createClient } from "@libsql/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { Client as ServerlessClient } from "@tursodatabase/serverless/compat";
import { createTursoD1DatabaseWithClient } from "../db/turso-d1-adapter";

const client = createClient({ url: ":memory:" });
const database = createTursoD1DatabaseWithClient(client as unknown as ServerlessClient);
const migrationsDirectory = fileURLToPath(new URL("../../migrations", import.meta.url));

beforeAll(async () => {
  const migrations = (await readdir(migrationsDirectory)).filter((name) => name.endsWith(".sql")).sort();
  for (const migration of migrations) {
    await client.executeMultiple(await readFile(`${migrationsDirectory}/${migration}`, "utf8"));
  }
});

afterAll(() => client.close());

describe("Turso D1 compatibility adapter", () => {
  it("replays every forward migration on libSQL", async () => {
    const version = await database.prepare(
      "SELECT value_json FROM platform_settings WHERE setting_key = ?",
    ).bind("platform.foundation.version").first<string>("value_json");
    expect(version).toBe('"0.1.0"');
  });

  it("maps prepared reads and write metadata to the D1 contract", async () => {
    const id = crypto.randomUUID();
    const result = await database.prepare(
      `INSERT INTO realtime_projection_outbox
       (id, projection_key, source_event_id, event_type, payload_json)
       VALUES (?, ?, ?, 'REMOVE', '{}')`,
    ).bind(id, `content:${id}`, `test:${id}`).run();
    expect(result.success).toBe(true);
    expect(result.meta.changes).toBe(1);
    const stored = await database.prepare(
      "SELECT projection_key FROM realtime_projection_outbox WHERE id = ?",
    ).bind(id).first<string>("projection_key");
    expect(stored).toBe(`content:${id}`);
  });

  it("rolls back the entire batch when one statement violates a constraint", async () => {
    const marker = crypto.randomUUID();
    const first = database.prepare(
      `INSERT INTO realtime_projection_outbox
       (id, projection_key, source_event_id, event_type, payload_json)
       VALUES (?, ?, ?, 'REMOVE', '{}')`,
    ).bind(marker, `content:${marker}`, `batch:${marker}`);
    const duplicate = database.prepare(
      `INSERT INTO realtime_projection_outbox
       (id, projection_key, source_event_id, event_type, payload_json)
       VALUES (?, ?, ?, 'REMOVE', '{}')`,
    ).bind(crypto.randomUUID(), `content:${marker}:duplicate`, `batch:${marker}`);
    await expect(database.batch([first, duplicate])).rejects.toThrow();
    expect(await database.prepare(
      "SELECT COUNT(*) AS count FROM realtime_projection_outbox WHERE source_event_id = ?",
    ).bind(`batch:${marker}`).first<number>("count")).toBe(0);
  });

  it("creates only public-content projection events", async () => {
    const publishedId = crypto.randomUUID();
    await database.prepare(
      `INSERT INTO website_content_items
       (id, collection_key, data_json, status, published_at)
       VALUES (?, 'announcements', ?, 'PUBLISHED', ?)`,
    ).bind(
      publishedId,
      JSON.stringify({ title: "Staging launch", slug: "staging-launch" }),
      new Date().toISOString(),
    ).run();
    const event = await database.prepare(
      `SELECT event_type, payload_json FROM realtime_projection_outbox
       WHERE projection_key = ? ORDER BY created_at DESC LIMIT 1`,
    ).bind(`content:${publishedId}`).first<{ event_type: string; payload_json: string }>();
    expect(event?.event_type).toBe("UPSERT");
    expect(JSON.parse(event?.payload_json ?? "{}")).toMatchObject({
      id: publishedId,
      collection: "announcements",
      title: "Staging launch",
    });
  });
});
