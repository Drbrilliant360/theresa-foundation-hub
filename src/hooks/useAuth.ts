import { queryOptions, useQuery, type QueryClient } from "@tanstack/react-query";
import { getSession, signOutSession, type SessionUser } from "@/lib/api/auth.functions";

export type { SessionUser };

/** The signed-in user (or null), read from the session cookie on the server. */
export const sessionQuery = queryOptions({
  queryKey: ["session"],
  queryFn: () => getSession(),
  staleTime: 60_000,
});

// The browser's query client, registered by the router so the plain functions
// below can refresh the session without being React hooks.
let browserClient: QueryClient | undefined;
export function registerQueryClient(client: QueryClient) {
  browserClient = client;
}

export function useAuth() {
  const { data, isLoading } = useQuery(sessionQuery);
  const user: SessionUser | null = data ?? null;
  return { user, loading: isLoading };
}

/** Call after signing in or up so every screen sees the new user at once. */
export function setSignedIn(user: SessionUser) {
  browserClient?.setQueryData(sessionQuery.queryKey, user);
}

export async function signOut() {
  await signOutSession();
  browserClient?.setQueryData(sessionQuery.queryKey, null);
  // Drop everything fetched for the previous user.
  browserClient?.removeQueries({ predicate: (q) => q.queryKey[0] !== "session" });
}
