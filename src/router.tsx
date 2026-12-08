import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { registerQueryClient } from "@/hooks/useAuth";
import { errorMessage } from "@/lib/errors";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        if (typeof window !== "undefined")
          toast.error("Couldn't load data", { description: errorMessage(error) });
      },
    }),
    mutationCache: new MutationCache({
      onError: (error) => toast.error("Action failed", { description: errorMessage(error) }),
    }),
    defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
  });
  if (typeof window !== "undefined") registerQueryClient(queryClient);

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
    defaultPendingMs: 150,
  });

  return router;
};
