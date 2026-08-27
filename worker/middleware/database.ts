import type { MiddlewareHandler } from "hono";
import { attachDatabase } from "../db/turso-d1-adapter";
import type { AppEnvironment } from "../types";

export function databaseConnection(): MiddlewareHandler<AppEnvironment> {
  return async (context, next) => {
    attachDatabase(context.env);
    await next();
  };
}
