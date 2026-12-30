import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { BRAND } from "./shared/brand.ts";
export default defineConfig({
  plugins: [react(), { name: "brand", transformIndexHtml: (html) => html.replaceAll("%BRAND%", BRAND.ar) }],
  build: { target: "es2022", chunkSizeWarningLimit: 700 },
});
