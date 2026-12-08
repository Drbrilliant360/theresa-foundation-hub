import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { isNotFound, isRedirect } from "@tanstack/react-router";

import { renderErrorPage } from "./lib/error-page";
import { PublicError } from "./lib/errors";

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// Start installs this automatically when src/start.ts is absent; defining the
// file opts out, so re-add it explicitly to keep server functions protected
// from cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

// Browser hardening for the live site. Skipped in development, where Vite's
// hot reload and the Lovable preview frame need looser rules.
const SECURITY_HEADERS = {
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=()",
  // Inline scripts are needed for server-rendered page data and the theme
  // switch; everything else must come from this site.
  "content-security-policy": [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; "),
} as const;

const securityHeadersMiddleware = createMiddleware().server(async ({ next }) => {
  if (process.env["NODE_ENV"] === "production") {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      setResponseHeader(name as Parameters<typeof setResponseHeader>[0], value);
    }
  }
  return next();
});

// Server functions only tell the browser about problems written for the
// visitor (PublicError). Anything unexpected, such as a database error, is
// logged here and replaced, so internal details never leave the server.
const safeErrorsMiddleware = createMiddleware({ type: "function" }).server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (
      error instanceof PublicError ||
      error instanceof Response ||
      isRedirect(error) ||
      isNotFound(error)
    ) {
      throw error;
    }
    console.error(error);
    throw new PublicError("Something went wrong on our side. Please try again.");
  }
});

export const startInstance = createStart(() => ({
  functionMiddleware: [safeErrorsMiddleware],
  requestMiddleware: [errorMiddleware, securityHeadersMiddleware, csrfMiddleware],
}));
