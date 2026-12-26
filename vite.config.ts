import { readdirSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";

export default defineConfig(() => {
  return {
    build: {
      rollupOptions: {
        input: {
          ...Object.fromEntries(
            [
              "sampling-ordering",
              "shipping-export",
              "manufacturing",
              "products",
              "about",
              "tactical-headwear",
              "contact",
              "blog",
              ...readdirSync(path.resolve(__dirname, "blog"), {withFileTypes:true}).filter(entry=>entry.isDirectory()).map(entry=>"blog/"+entry.name),
            ].map((dir) => [dir, path.resolve(__dirname, dir, "index.html")]),
          ),
          main: path.resolve(__dirname, "index.html"),
          leather: path.resolve(__dirname, "leather/index.html"),
        },
      },
    },
    esbuild: {jsxImportSource:"aura-i18n"},
    optimizeDeps: {exclude: ["aura-i18n/jsx-runtime","aura-i18n/jsx-dev-runtime"]},
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        "aura-i18n/jsx-runtime":path.resolve(__dirname,"src/i18n/runtime.js"),
        "aura-i18n/jsx-dev-runtime":path.resolve(__dirname,"src/i18n/runtime.js"),
        "@": path.resolve(__dirname, "."),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== "true",
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === "true" ? null : {},
    },
  };
});
