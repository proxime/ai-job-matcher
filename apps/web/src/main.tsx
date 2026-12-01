import "./lib/zod-config.ts";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import "@jm/tokens/tokens.css";
import "./index.css";
import { queryClient } from "./app/query-client.ts";
import { router } from "./app/router.ts";
import { AppToaster } from "./ui/AppToaster.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <AppToaster />
    </QueryClientProvider>
  </StrictMode>,
);
