import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { neon } from "@neondatabase/serverless";

const args = new Map();

for (let index = 2; index < process.argv.length; index += 1) {
  const arg = process.argv[index];
  const next = process.argv[index + 1];

  if (arg.startsWith("--") && next && !next.startsWith("--")) {
    args.set(arg.slice(2), next);
    index += 1;
  }
}

const envFile = args.get("env-file") ?? ".env.local";
const migrationFile = args.get("file") ?? "migrations/001_initial.sql";

await loadEnvFile(envFile);

const databaseUrl = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL or POSTGRES_URL is required to apply migrations.");
}

const migrationSql = await readFile(resolve(migrationFile), "utf8");
const sql = neon(databaseUrl);

for (const statement of splitSqlStatements(migrationSql)) {
  await sql.query(statement);
}

console.log(`Applied migration: ${migrationFile}`);

async function loadEnvFile(filePath) {
  let content;

  try {
    content = await readFile(resolve(filePath), "utf8");
  } catch {
    return;
  }

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");

    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const rawValue = trimmed.slice(separatorIndex + 1).trim();

    if (!key || process.env[key] !== undefined) {
      continue;
    }

    process.env[key] = parseEnvValue(rawValue);
  }
}

function parseEnvValue(value) {
  const first = value[0];
  const last = value[value.length - 1];

  if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
    return value.slice(1, -1).replaceAll("\\n", "\n").replaceAll('\\"', '"');
  }

  return value;
}

function splitSqlStatements(sql) {
  return sql
    .split(";")
    .map((statement) => statement.trim())
    .filter(Boolean);
}
