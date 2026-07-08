import { neon } from "@neondatabase/serverless";

import { ConfigurationError, getOptionalEnv } from "@/lib/env";

type NeonSql = ReturnType<typeof neon>;

let sqlClient: NeonSql | null = null;

export function hasDatabaseUrl(): boolean {
  return Boolean(getOptionalEnv("DATABASE_URL"));
}

export function getSql(): NeonSql {
  const databaseUrl = getOptionalEnv("DATABASE_URL");

  if (!databaseUrl) {
    throw new ConfigurationError("DATABASE_URL is required for database access.");
  }

  if (!sqlClient) {
    sqlClient = neon(databaseUrl);
  }

  return sqlClient;
}
