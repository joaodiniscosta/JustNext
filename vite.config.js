import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// GitHub Pages can't send headers, so the build carries its content security policy in the page.
function contentSecurityPolicy(api) {
  const policy = [
    "default-src 'self'",
    `connect-src 'self' ${api}`.trim(),
    "img-src 'self' data:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join("; ");
  return {
    name: "content-security-policy",
    apply: "build",
    transformIndexHtml: () => [
      { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: policy }, injectTo: "head-prepend" },
    ],
  };
}

// Everything in the bundle is public, so a key that skips row level security must never get in.
function refuseSecretKey(key = "") {
  let role = "";
  try { role = JSON.parse(atob(key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role; } catch { /* not a JWT */ }
  if (key.startsWith("sb_secret_") || role === "service_role") {
    throw new Error("VITE_SUPABASE_KEY is a secret key. Use the publishable (anon) key instead.");
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  refuseSecretKey(env.VITE_SUPABASE_KEY);
  return {
    base: "./",
    build: { assetsInlineLimit: 0, modulePreload: { polyfill: false } },
    plugins: [react(), contentSecurityPolicy(env.VITE_SUPABASE_URL ? new URL(env.VITE_SUPABASE_URL).origin : "")],
    test: { include: ["tests/**/*.test.js"], testTimeout: 30000 },
  };
});
