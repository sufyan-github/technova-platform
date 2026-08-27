import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  publicActivity: defineTable({
    projectionKey: v.string(),
    contentId: v.string(),
    collection: v.string(),
    title: v.string(),
    slug: v.optional(v.string()),
    publishedAt: v.optional(v.string()),
    sourceUpdatedAt: v.string(),
    projectedAt: v.number(),
  })
    .index("by_projection_key", ["projectionKey"])
    .index("by_projected_at", ["projectedAt"]),
  projectionReceipts: defineTable({
    sourceEventId: v.string(),
    receivedAt: v.number(),
  }).index("by_source_event_id", ["sourceEventId"]),
});
