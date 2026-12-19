import { defineConfig } from "orval";

// FastAPI serves this document only when it runs locally (`pnpm dev:api`).
const openApiUrl =
  process.env.OPENAPI_URL ?? "http://localhost:8000/openapi.json";

export default defineConfig({
  seatshift: {
    input: { target: openApiUrl },
    output: {
      // No `target`, so Orval writes only the TypeScript types and no client.
      schemas: "./src/lib/api/generated",
      clean: true,
    },
  },
});
