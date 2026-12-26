import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./api";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Reuse data for 30 seconds before fetching it again.
      staleTime: 30_000,
      // A 4xx reply, such as "not found", will be the same next time.
      retry: (failureCount, error) => {
        const isClientError =
          error instanceof ApiError && error.status >= 400 && error.status < 500;
        return !isClientError && failureCount < 2;
      },
    },
  },
});
