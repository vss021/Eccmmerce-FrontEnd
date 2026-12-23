import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const apiTarget = env.VITE_PROXY_TARGET || "http://localhost:4000";
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: "autoUpdate",
        includeAssets: ["favicon.svg", "robots.txt"],
        manifest: {
          name: "ShopSphere",
          short_name: "ShopSphere",
          description: "Shop fashion, electronics, home and more from trusted sellers.",
          theme_color: "#16a34a",
          background_color: "#ffffff",
          display: "standalone",
          start_url: "/",
          icons: [
            { src: "/favicon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
            { src: "/maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
          ],
        },
        workbox: {
          navigateFallback: "/index.html",
          navigateFallbackDenylist: [/^\/api/, /^\/docs/, /^\/sitemap\.xml/],
          runtimeCaching: [
            {
              urlPattern: ({ url }) => url.pathname.startsWith("/api/v1/") && /\/(categories|cms\/home|products)/.test(url.pathname),
              handler: "NetworkFirst",
              options: { cacheName: "catalog-api", networkTimeoutSeconds: 4, expiration: { maxEntries: 200, maxAgeSeconds: 3600 } },
            },
            {
              urlPattern: ({ request }) => request.destination === "image",
              handler: "CacheFirst",
              options: { cacheName: "images", expiration: { maxEntries: 300, maxAgeSeconds: 7 * 86400 } },
            },
          ],
        },
      }),
    ],
    server: {
      port: Number(env.VITE_PORT) || 5173,
      proxy: {
        "/api": { target: apiTarget, changeOrigin: true },
        "/sitemap.xml": { target: apiTarget, changeOrigin: true, rewrite: () => "/api/v1/sitemap.xml" },
      },
    },
    preview: { port: Number(env.VITE_PORT) || 4173, proxy: { "/api": { target: apiTarget, changeOrigin: true } } },
    build: {
      sourcemap: true,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("node_modules")) {
              if (/react-dom|react-router|scheduler/.test(id)) return "react";
              if (/@reduxjs|react-redux|immer|reselect/.test(id)) return "redux";
            }
          },
        },
      },
    },
    test: {
      environment: "jsdom",
      setupFiles: ["./tests/setup.js"],
      include: ["tests/**/*.test.{js,jsx}"],
    },
  };
});
