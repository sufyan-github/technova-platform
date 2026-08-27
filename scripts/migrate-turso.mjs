import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@tursodatabase/serverless/compat";

export async function applyTursoMigrations(client, migrationsDirectory = resolve("migrations")) {
  await client.executeMultiple(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      migration_name TEXT PRIMARY KEY,
      checksum_sha256 TEXT NOT NULL,
      applied_at TEXT NOT NULL
    ) STRICT;
  `);
  const appliedResult = await client.execute(
    "SELECT migration_name, checksum_sha256 FROM schema_migrations ORDER BY migration_name",
  );
  const applied = new Map(appliedResult.rows.map((row) => [String(row.migration_name), String(row.checksum_sha256)]));
  const files = (await readdir(migrationsDirectory)).filter((name) => name.endsWith(".sql")).sort();

  const completed = [];
  for (const file of files) {
    const sql = await readFile(resolve(migrationsDirectory, file), "utf8");
    const checksum = createHash("sha256").update(sql).digest("hex");
    if (applied.has(file)) {
      if (applied.get(file) !== checksum) throw new Error(`Applied migration checksum changed: ${file}`);
      continue;
    }

    const transaction = await client.transaction("write");
    try {
      await transaction.executeMultiple(sql);
      await transaction.execute({
        sql: "INSERT INTO schema_migrations(migration_name, checksum_sha256, applied_at) VALUES (?, ?, ?)",
        args: [file, checksum, new Date().toISOString()],
      });
      await transaction.commit();
      completed.push(file);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
  return { applied: completed, total: files.length };
}

async function main() {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim();
  if (!url || !authToken) throw new Error("Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN before migrating.");
  const client = createClient({ url, authToken });
  try {
    const result = await applyTursoMigrations(client);
    console.info(`Turso migrations ready: ${result.applied.length} applied, ${result.total} total.`);
  } finally {
    client.close();
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
