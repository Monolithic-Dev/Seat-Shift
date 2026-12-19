import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    env: { NEXT_PUBLIC_API_BASE_URL: "http://api.test" },
    restoreMocks: true,
    unstubGlobals: true,
  },
});
