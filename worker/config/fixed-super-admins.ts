import { z } from "zod";
import { AppError } from "../lib/app-error";

const email = z.string().trim().email().max(254).transform((value) => value.toLowerCase());

export function configuredFixedSuperAdminEmails(value: string): [string, string] {
  const parsed = z.array(email).length(2).safeParse(value.split(","));
  if (!parsed.success || new Set(parsed.data).size !== 2) {
    throw new AppError({
      code: "INVALID_FIXED_SUPER_ADMIN_CONFIGURATION",
      message: "FIXED_SUPER_ADMIN_EMAILS must contain two distinct comma-separated email addresses.",
      status: 500,
    });
  }
  return [parsed.data[0]!, parsed.data[1]!];
}
