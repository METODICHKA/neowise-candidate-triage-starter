import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  root: "public",
  publicDir: false,
  plugins: [react()],
  resolve: { alias: { "/src": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: {
    outDir: "../dist/client",
    emptyOutDir: true,
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: "react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ }] },
      },
    },
  },
  test: { root: ".", environment: "jsdom", include: ["tests/**/*.test.tsx"] },
});
