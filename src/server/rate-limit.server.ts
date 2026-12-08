// Server-only rate limiting backed by the rate_limits table, so it works on
// serverless hosts where no memory is shared between requests.
import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";
import { PublicError } from "../lib/errors";
import { db } from "./db.server";

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** The caller's IP as reported by the host's proxy. */
export function clientIp(): string {
  return (
    getRequestHeader("cf-connecting-ip") ||
    getRequestHeader("x-real-ip") ||
    getRequestIP({ xForwardedFor: true }) ||
    "unknown"
  );
}

/**
 * Counts one attempt for `action` by `subject` and throws once more than
 * `limit` were made in the current window of `windowSeconds`.
 */
export async function rateLimit(
  action: string,
  subject: string,
  limit: number,
  windowSeconds: number,
): Promise<void> {
  const sql = db();
  const key = await sha256Hex(`${action}:${subject}`);
  const rows = await sql`
    insert into rate_limits (key, window_start)
    values (${key}, to_timestamp(floor(extract(epoch from now()) / ${windowSeconds}) * ${windowSeconds}))
    on conflict (key, window_start) do update set count = rate_limits.count + 1
    returning count`;
  const count = (rows[0] as { count: number }).count;
  // Occasionally clear out old counters and expired sessions.
  if (count === 1 && Math.random() < 0.02) {
    await sql.transaction([
      sql`delete from rate_limits where window_start < now() - interval '1 day'`,
      sql`delete from sessions where expires_at < now()`,
    ]);
  }
  if (count > limit) {
    throw new PublicError("Too many attempts. Please wait a while and try again.");
  }
}
