// Server-only Neon connection. Never import this from code that runs in the
// browser: reach the database through the server functions in src/lib/api.
import { neon, types } from "@neondatabase/serverless";

const NUMERIC = 1700;
const INT8 = 20;
const DATE = 1082;
const TIMESTAMP = 1114;
const TIMESTAMPTZ = 1184;

// Rows cross the network as JSON, so return plain numbers and strings rather
// than the driver's defaults (numeric as string, timestamps as Date objects).
const customTypes = {
  getTypeParser(id: number, format?: "text" | "binary") {
    if (format !== "binary") {
      if (id === NUMERIC || id === INT8) return (value: string) => Number(value);
      if (id === DATE) return (value: string) => value;
      if (id === TIMESTAMPTZ) return (value: string) => new Date(value).toISOString();
      if (id === TIMESTAMP) return (value: string) => new Date(`${value}Z`).toISOString();
    }
    return types.getTypeParser(id, format);
  },
};

function connect() {
  const url = process.env["DATABASE_URL"];
  if (!url) {
    throw new Error("DATABASE_URL is not set. Add the Neon connection string to the environment.");
  }
  const base = neon(url);
  // The driver only applies custom type parsers passed with each query (it
  // ignores them on neon() itself), so build every query through base.query.
  const sql = (strings: TemplateStringsArray, ...values: unknown[]) => {
    const text = strings.reduce((query, part, i) => `${query}$${i}${part}`);
    return base.query(text, values, { types: customTypes });
  };
  return Object.assign(sql, {
    /** Runs the queries in one transaction: all succeed or none do. */
    transaction: (queries: ReturnType<typeof sql>[]) => base.transaction(queries),
  });
}

let cached: ReturnType<typeof connect> | undefined;

/** The SQL tag: db()`select ... where id = ${id}` (values are parameterised). */
export function db() {
  cached ??= connect();
  return cached;
}

/** Postgres error code, e.g. "23505" for a unique violation. */
export function pgCode(error: unknown): string | undefined {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code: unknown }).code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}
