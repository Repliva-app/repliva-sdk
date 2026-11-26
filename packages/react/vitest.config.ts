import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@repliva/widget": fileURLToPath(
        new URL("../widget/src/index.ts", import.meta.url),
      ),
    },
  },
  test: {
    environment: "happy-dom",
    // Never fetch the injected widget.js; report it as loaded instead.
    environmentOptions: {
      happyDOM: {
        settings: {
          disableJavaScriptFileLoading: true,
          handleDisabledFileLoadingAsSuccess: true,
        },
      },
    },
  },
});
