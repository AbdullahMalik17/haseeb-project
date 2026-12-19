import { Pool, type PoolClient, type QueryResultRow } from "pg";

declare global {
  // eslint-disable-next-line no-var
  var __snookerPgPool: Pool | undefined;
}

function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not configured. Copy .env.example to .env.local and set your PostgreSQL connection string."
    );
  }
  return url;
}

export function getPool(): Pool {
  if (!globalThis.__snookerPgPool) {
    globalThis.__snookerPgPool = new Pool({
      connectionString: getDatabaseUrl(),
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
  }
  return globalThis.__snookerPgPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<T[]> {
  const result = await getPool().query<T>(text, params);
  return result.rows;
}

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export function toNumber(value: string | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const parsed = typeof value === "number" ? value : Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function extractDbErrorMessage(err: unknown): {
  message: string;
  status: number;
} {
  const pgErr = err as { code?: string; message?: string; detail?: string };
  if (pgErr?.code === "23503") {
    return {
      message:
        "Cannot delete or modify this record because other records depend on it (foreign key constraint).",
      status: 409,
    };
  }
  if (pgErr?.code === "23505") {
    return {
      message: "A record with this unique value already exists.",
      status: 409,
    };
  }
  if (pgErr?.code === "22P02") {
    return {
      message: "Invalid input format provided.",
      status: 400,
    };
  }
  if (pgErr?.code === "ECONNREFUSED" || pgErr?.code === "ENOTFOUND") {
    return {
      message:
        "Could not connect to PostgreSQL. Verify DATABASE_URL in .env.local and ensure PostgreSQL is running.",
      status: 503,
    };
  }
  return {
    message: pgErr?.message || "Unexpected database error.",
    status: 500,
  };
}
