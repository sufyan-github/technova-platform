import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";

const http = httpRouter();

http.route({
  path: "/api/realtime/public-activity",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const expected = process.env.CONVEX_INGEST_TOKEN;
    const authorization = request.headers.get("Authorization");
    if (!expected || authorization !== `Bearer ${expected}`) {
      return new Response("Unauthorized", { status: 401 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return new Response("Invalid JSON", { status: 400 });
    }
    if (!body || typeof body !== "object") return new Response("Invalid payload", { status: 422 });
    const candidate = body as Record<string, unknown>;
    if (
      typeof candidate.projectionKey !== "string" ||
      typeof candidate.sourceEventId !== "string" ||
      !["UPSERT", "REMOVE"].includes(String(candidate.eventType)) ||
      !candidate.payload ||
      typeof candidate.payload !== "object"
    ) {
      return new Response("Invalid payload", { status: 422 });
    }

    const payload = candidate.payload as Record<string, unknown>;
    if (typeof payload.id !== "string" || typeof payload.updatedAt !== "string") {
      return new Response("Invalid payload", { status: 422 });
    }
    const result = await ctx.runMutation(internal.publicActivity.ingest, {
      projectionKey: candidate.projectionKey,
      sourceEventId: candidate.sourceEventId,
      eventType: candidate.eventType as "UPSERT" | "REMOVE",
      payload: {
        id: payload.id,
        ...(typeof payload.collection === "string" ? { collection: payload.collection } : {}),
        ...(typeof payload.title === "string" ? { title: payload.title } : {}),
        ...(typeof payload.slug === "string" || payload.slug === null ? { slug: payload.slug } : {}),
        ...(typeof payload.publishedAt === "string" || payload.publishedAt === null
          ? { publishedAt: payload.publishedAt }
          : {}),
        updatedAt: payload.updatedAt,
      },
    });
    return Response.json(result);
  }),
});

export default http;
