import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";

const publicCollections = new Set([
  "activities",
  "activity_photos",
  "alumni",
  "announcements",
  "blog_posts",
  "courses",
  "events",
  "hero_slides",
  "lessons",
  "opportunities",
  "partners",
  "projects",
  "research_papers",
  "team_members",
  "certificates",
]);

const payloadValidator = v.object({
  id: v.string(),
  collection: v.optional(v.string()),
  title: v.optional(v.string()),
  slug: v.optional(v.union(v.string(), v.null())),
  publishedAt: v.optional(v.union(v.string(), v.null())),
  updatedAt: v.string(),
});

export const ingest = internalMutation({
  args: {
    projectionKey: v.string(),
    sourceEventId: v.string(),
    eventType: v.union(v.literal("UPSERT"), v.literal("REMOVE")),
    payload: payloadValidator,
  },
  returns: v.object({ applied: v.boolean(), duplicate: v.boolean() }),
  handler: async (ctx, args) => {
    const receipt = await ctx.db
      .query("projectionReceipts")
      .withIndex("by_source_event_id", (queryBuilder) => queryBuilder.eq("sourceEventId", args.sourceEventId))
      .unique();
    if (receipt) return { applied: false, duplicate: true };

    const existing = await ctx.db
      .query("publicActivity")
      .withIndex("by_projection_key", (queryBuilder) => queryBuilder.eq("projectionKey", args.projectionKey))
      .unique();

    if (args.eventType === "REMOVE") {
      if (existing) await ctx.db.delete(existing._id);
    } else {
      const collection = args.payload.collection ?? "";
      if (!publicCollections.has(collection)) throw new Error("Unsupported public activity collection.");
      const activity = {
        projectionKey: args.projectionKey,
        contentId: args.payload.id,
        collection,
        title: (args.payload.title ?? "").slice(0, 240),
        ...(args.payload.slug ? { slug: args.payload.slug } : {}),
        ...(args.payload.publishedAt ? { publishedAt: args.payload.publishedAt } : {}),
        sourceUpdatedAt: args.payload.updatedAt,
        projectedAt: Date.now(),
      };
      if (existing) await ctx.db.replace(existing._id, activity);
      else await ctx.db.insert("publicActivity", activity);
    }

    await ctx.db.insert("projectionReceipts", {
      sourceEventId: args.sourceEventId,
      receivedAt: Date.now(),
    });
    return { applied: true, duplicate: false };
  },
});

export const latest = query({
  args: { limit: v.optional(v.number()) },
  returns: v.array(v.object({
    contentId: v.string(),
    collection: v.string(),
    title: v.string(),
    slug: v.optional(v.string()),
    publishedAt: v.optional(v.string()),
    sourceUpdatedAt: v.string(),
  })),
  handler: async (ctx, args) => {
    const limit = Math.max(1, Math.min(50, Math.trunc(args.limit ?? 12)));
    const rows = await ctx.db.query("publicActivity").withIndex("by_projected_at").order("desc").take(limit);
    return rows.map(({ contentId, collection, title, slug, publishedAt, sourceUpdatedAt }) => ({
      contentId,
      collection,
      title,
      ...(slug ? { slug } : {}),
      ...(publishedAt ? { publishedAt } : {}),
      sourceUpdatedAt,
    }));
  },
});
