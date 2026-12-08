// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { loadEnv } from "vite";

// Vite only exposes VITE_* variables, and only to the browser. The server code
// reads its secrets from process.env, so load them from .env.local for local
// dev. In production the host provides these variables directly.
const SERVER_ENV = [
  "DATABASE_URL",
  "RESEND_API_KEY",
  "ADMIN_NOTIFY_EMAIL",
  "EMAIL_FROM",
  "SITE_URL",
];
const localEnv = loadEnv("development", process.cwd(), "");
for (const name of SERVER_ENV) {
  if (localEnv[name] && !process.env[name]) process.env[name] = localEnv[name];
}

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
