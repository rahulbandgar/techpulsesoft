import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "./wrangler.jsonc" },
      miniflare: {
        bindings: {
          TURNSTILE_SECRET_KEY: "test-turnstile",
          RESEND_API_KEY: "test-resend",
          LINK_SIGNING_KEY: "test-signing-key",
          NOTIFY_TO: "owner@example.com",
        },
      },
    }),
  ],
});
