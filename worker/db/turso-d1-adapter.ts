import {
  createClient,
  type BatchResultSet,
  type Client,
  type InArgs,
  type InStatement,
  type InValue,
  type ResultSet,
  type Row,
} from "@tursodatabase/serverless/compat";

type DatabaseBindingEnv = {
  DB?: D1Database;
  TURSO_DATABASE_URL?: string;
  TURSO_AUTH_TOKEN?: string;
};

function normalizeInput(value: unknown): InValue {
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "bigint" ||
    typeof value === "boolean" ||
    value instanceof Uint8Array ||
    value instanceof Date
  ) {
    return value;
  }
  throw new TypeError(`Unsupported SQL binding type: ${typeof value}`);
}

function normalizeRow(row: Row | Record<string, InValue> | InValue[], columns: string[]): Record<string, unknown> {
  return Object.fromEntries(
    columns.map((column, index) => {
      const value = (row as Record<string, InValue>)[column] ?? (row as InValue[])[index] ?? null;
      return [column, typeof value === "bigint" ? Number(value) : value];
    }),
  );
}

function d1Meta(result: ResultSet | BatchResultSet, startedAt: number): D1Meta & Record<string, unknown> {
  const lastInsertRowid = "lastInsertRowid" in result ? result.lastInsertRowid : undefined;
  return {
    changed_db: result.rowsAffected > 0,
    changes: result.rowsAffected,
    duration: performance.now() - startedAt,
    last_row_id: lastInsertRowid === undefined ? 0 : Number(lastInsertRowid),
    rows_read: result.rows.length,
    rows_written: result.rowsAffected,
    size_after: 0,
  };
}

function d1Result<T>(result: ResultSet | BatchResultSet, startedAt: number): D1Result<T> {
  return {
    success: true,
    results: result.rows.map((row) => normalizeRow(row, result.columns)) as T[],
    meta: d1Meta(result, startedAt),
  };
}

export class TursoD1PreparedStatement {
  readonly #client: Client;
  readonly #sql: string;
  readonly #args: InArgs;

  constructor(client: Client, sql: string, args: InArgs = []) {
    this.#client = client;
    this.#sql = sql;
    this.#args = args;
  }

  bind(...values: unknown[]): TursoD1PreparedStatement {
    return new TursoD1PreparedStatement(this.#client, this.#sql, values.map(normalizeInput));
  }

  toStatement(): InStatement {
    return { sql: this.#sql, args: this.#args };
  }

  async first<T = Record<string, unknown>>(column?: string): Promise<T | null> {
    const result = await this.#client.execute(this.toStatement());
    const row = result.rows[0];
    if (!row) return null;
    const normalized = normalizeRow(row, result.columns);
    return (column === undefined ? normalized : normalized[column]) as T;
  }

  async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    const startedAt = performance.now();
    return d1Result<T>(await this.#client.execute(this.toStatement()), startedAt);
  }

  async run<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    const startedAt = performance.now();
    return d1Result<T>(await this.#client.execute(this.toStatement()), startedAt);
  }

  async raw<T = unknown[]>(): Promise<T[]> {
    const result = await this.#client.execute(this.toStatement());
    return result.rows.map((row) => result.columns.map((column, index) => (
      (row as Record<string, InValue>)[column] ?? (row as unknown as InValue[])[index] ?? null
    ))) as T[];
  }
}

export class TursoD1Database {
  readonly #client: Client;

  constructor(client: Client) {
    this.#client = client;
  }

  prepare(sql: string): TursoD1PreparedStatement {
    return new TursoD1PreparedStatement(this.#client, sql);
  }

  async batch<T = unknown>(statements: TursoD1PreparedStatement[]): Promise<D1Result<T>[]> {
    const startedAt = performance.now();
    const results = await this.#client.batch(
      statements.map((statement) => statement.toStatement()),
      "write",
    );
    return results.map((result) => d1Result<T>(result, startedAt));
  }

  async exec(sql: string): Promise<D1ExecResult> {
    const startedAt = performance.now();
    await this.#client.executeMultiple(sql);
    return { count: 1, duration: performance.now() - startedAt };
  }

  async dump(): Promise<ArrayBuffer> {
    throw new Error("Database dumps must be created with the Turso platform backup tools.");
  }

  asD1(): D1Database {
    return this as unknown as D1Database;
  }
}

export function createTursoD1DatabaseWithClient(client: Client): D1Database {
  return new TursoD1Database(client).asD1();
}

export function resolveDatabase(env: DatabaseBindingEnv): D1Database {
  if (env.DB) return env.DB;
  const url = env.TURSO_DATABASE_URL?.trim();
  if (url) {
    const authToken = env.TURSO_AUTH_TOKEN?.trim();
    if (!authToken) throw new Error("TURSO_AUTH_TOKEN is required when TURSO_DATABASE_URL is configured.");
    return createTursoD1DatabaseWithClient(createClient({ url, authToken }));
  }
  throw new Error("No database is configured. Set Turso credentials or provide a local D1 binding.");
}

export function attachDatabase(env: DatabaseBindingEnv): asserts env is DatabaseBindingEnv & { DB: D1Database } {
  env.DB = resolveDatabase(env);
}
