// Server-only authentication: password hashing and cookie sessions stored in
// Neon. Replaces Supabase Auth.
import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";
import { PublicError } from "../lib/errors";
import { db } from "./db.server";

export type SessionUser = { id: string; email: string; isAdmin: boolean };

const COOKIE = "tf_session";
const SESSION_DAYS = 30;
// Cloudflare Workers caps PBKDF2 at 100,000 iterations. The count is stored in
// each hash, so it can be raised later without breaking existing passwords.
const PBKDF2_ITERATIONS = 100_000;

const encoder = new TextEncoder();

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
}

async function pbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations },
    key,
    256,
  );
  return new Uint8Array(bits);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2-sha256$${PBKDF2_ITERATIONS}$${toBase64(salt)}$${toBase64(hash)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, iterations, salt, expected] = stored.split("$");
  if (scheme !== "pbkdf2-sha256" || !iterations || !salt || !expected) return false;
  const actual = await pbkdf2(password, fromBase64(salt), Number(iterations));
  const wanted = fromBase64(expected);
  if (actual.length !== wanted.length) return false;
  // Compare every byte so timing does not reveal how much of the hash matched.
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual[i]! ^ wanted[i]!;
  return diff === 0;
}

let dummyHash: Promise<string> | undefined;

/**
 * Spends the same time as checking a real password. Used when the email is
 * unknown, so response time does not reveal which emails have accounts.
 */
export async function verifyDummyPassword(password: string): Promise<void> {
  dummyHash ??= hashPassword("not-a-real-password");
  await verifyPassword(password, await dummyHash);
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function startSession(userId: string): Promise<void> {
  const token = toBase64(crypto.getRandomValues(new Uint8Array(32)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  const sql = db();
  await sql`
    insert into sessions (token_hash, user_id, expires_at)
    values (${await sha256Hex(token)}, ${userId}, now() + make_interval(secs => ${maxAge}))`;
  setCookie(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env["NODE_ENV"] === "production",
    path: "/",
    maxAge,
  });
}

export async function endSession(): Promise<void> {
  const token = getCookie(COOKIE);
  if (token) {
    const sql = db();
    await sql`delete from sessions where token_hash = ${await sha256Hex(token)}`;
  }
  deleteCookie(COOKIE, { path: "/" });
}

/** The signed-in user for this request, or null. */
export async function currentUser(): Promise<SessionUser | null> {
  const token = getCookie(COOKIE);
  if (!token) return null;
  const sql = db();
  const rows = await sql`
    select u.id, u.email,
      exists (select 1 from user_roles r where r.user_id = u.id and r.role = 'admin') as "isAdmin"
    from sessions s
    join users u on u.id = s.user_id
    where s.token_hash = ${await sha256Hex(token)} and s.expires_at > now()`;
  return (rows[0] as SessionUser | undefined) ?? null;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) throw new PublicError("Please sign in to continue.");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (!user.isAdmin) throw new PublicError("Administrator access is required.");
  return user;
}
