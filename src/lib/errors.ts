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
