/**
 * An error whose message is written for the visitor and safe to show them.
 * Server functions throw this for expected problems (bad input, not signed
 * in). Anything else is logged on the server and replaced with a generic
 * message, so database or internal details never reach the browser.
 */
export class PublicError extends Error {
  override name = "PublicError";
}

/** A message safe to show the user for anything thrown by a server function. */
export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    if (/fetch|network/i.test(error.message)) {
      return "Connection problem. Check your internet and try again.";
    }
    return error.message;
  }
  return "Something went wrong. Please try again.";
}
