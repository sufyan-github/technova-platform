/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.{ts,js}");

describe("public activity projection", () => {
  it("upserts public content and treats a replay as idempotent", async () => {
    const test = convexTest(schema, modules);
    const event = {
      projectionKey: "content:event-1",
      sourceEventId: "event-1:publish",
      eventType: "UPSERT" as const,
      payload: {
        id: "event-1",
        collection: "events",
        title: "Robotics bootcamp",
        slug: "robotics-bootcamp",
        publishedAt: "2026-08-27T12:00:00.000Z",
        updatedAt: "2026-08-27T12:00:00.000Z",
      },
    };

    expect(await test.mutation(internal.publicActivity.ingest, event)).toEqual({ applied: true, duplicate: false });
    expect(await test.mutation(internal.publicActivity.ingest, event)).toEqual({ applied: false, duplicate: true });
    expect(await test.query(api.publicActivity.latest, { limit: 10 })).toMatchObject([
      { contentId: "event-1", collection: "events", title: "Robotics bootcamp" },
    ]);
  });

  it("removes an unpublished projection without exposing private records", async () => {
    const test = convexTest(schema, modules);
    await test.mutation(internal.publicActivity.ingest, {
      projectionKey: "content:project-1",
      sourceEventId: "project-1:publish",
      eventType: "UPSERT",
      payload: {
        id: "project-1",
        collection: "projects",
        title: "Smart irrigation",
        updatedAt: "2026-08-27T12:00:00.000Z",
      },
    });
    await test.mutation(internal.publicActivity.ingest, {
      projectionKey: "content:project-1",
      sourceEventId: "project-1:archive",
      eventType: "REMOVE",
      payload: { id: "project-1", updatedAt: "2026-08-27T13:00:00.000Z" },
    });
    expect(await test.query(api.publicActivity.latest, {})).toEqual([]);
  });
});
