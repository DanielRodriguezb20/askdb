import { QueryClient } from "@tanstack/react-query";

export const queryKeys = {
  schema: ["schema"] as const,
  history: ["history"] as const,
  favorites: ["favorites"] as const,
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
