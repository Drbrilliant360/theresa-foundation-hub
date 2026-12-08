/**
 * Runs a public data request inside a route loader. If it fails (for example
 * the database is briefly unreachable) the page still renders and the hook
 * retries in the browser, instead of the whole page turning into an error.
 */
export async function loadPublic<T>(request: () => Promise<T>): Promise<T | undefined> {
  try {
    return await request();
  } catch (error) {
    console.error("Page data failed to load on the server:", error);
    return undefined;
  }
}
