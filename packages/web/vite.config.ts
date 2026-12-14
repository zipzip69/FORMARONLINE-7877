import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import path from "path";
import runableAnalyticsPlugin from "./vite/__plugins/runable-analytics-plugin";
import honoDevPlugin from "./vite/__plugins/hono-dev-plugin";
import assetOptimizerPlugin from "./vite/__plugins/asset-optimizer-plugin";
import formarOptionalScripts from "./vite/formar-optional-scripts";
import ports from "../../__ports.cjs";

const root = path.resolve(__dirname, "../..");

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, "");
  Object.assign(process.env, env);

  return {
    // All env files live at the repo root — keep Vite's own env loading there too,
    // so packages/web/.env* files can never shadow the root .env.
    envDir: root,
    define: {
      __FORMAR_SYNTHETIC__: JSON.stringify(mode === "development" && env.FORMAR_PREVIEW_TURSO === "1"),
      __FORMAR_CONTACT_PAUSED__: JSON.stringify(true),
    },
    plugins: [
      honoDevPlugin(),
      react(),
      runableAnalyticsPlugin(),
      formarOptionalScripts(),
      tailwind(),
      assetOptimizerPlugin(),
    ],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src/web"),
      },
    },
    server: {
      port: ports.website,
      strictPort: true,
      fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/*.db*", "**/*.sqlite*"] },
      allowedHosts: true,
      hmr: { overlay: false },
      cors: false,
    },
  };
});
