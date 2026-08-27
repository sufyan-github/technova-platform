import { app } from "./app";
import { dispatchPendingEmails } from "./services/email";
import { attachDatabase } from "./db/turso-d1-adapter";
import { dispatchRealtimeProjections } from "./services/realtime-projections";

export default {
  async fetch(request, env, context): Promise<Response> {
    attachDatabase(env);
    const response = await app.fetch(request, env, context);
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method) && response.status < 500) {
      context.waitUntil(dispatchRealtimeProjections(env));
    }
    return response;
  },
  async scheduled(_controller, env, context): Promise<void> {
    attachDatabase(env);
    context.waitUntil(Promise.all([
      dispatchPendingEmails(env),
      dispatchRealtimeProjections(env),
    ]).then(() => undefined));
  },
} satisfies ExportedHandler<Env>;
