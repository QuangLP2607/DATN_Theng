import { RouterProvider } from "react-router-dom";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { AuthProvider } from "@/app/providers/Auth";
import { UploadProgressProvider } from "@/app/providers/UploadProgress";
import { router } from "@/app/routes";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30 * 1000,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <UploadProgressProvider>
          <RouterProvider router={router} />
        </UploadProgressProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
