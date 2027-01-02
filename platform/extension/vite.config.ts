import react from "@vitejs/plugin-react";
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import { BRAND } from "../shared/brand.ts";

// عنوان الخادم يُثبّت وقت البناء، ولا تتصل الإضافة بغيره
const site = new URL(process.env.VITE_RASEL_URL ??= "https://rasil.artmimi.app").origin, out = resolve(process.env.EXT_OUT ?? ".extension/rasel"), here = import.meta.dirname;
const manifest = {
  manifest_version: 3, name: `${BRAND.ar} | ${BRAND.en}`, short_name: "RASEL", version: "0.1.0",
  description: "أرسل حملات واتساب من رقمك الرسمي وتابع وصولها من المتصفح، عبر ربط Meta الرسمي.",
  minimum_chrome_version: "120", permissions: ["storage"],
  icons: { 16: "icon-16.png", 32: "icon-32.png", 48: "icon-48.png", 128: "icon-128.png" },
  action: { default_popup: "popup.html", default_title: BRAND.ar, default_icon: { 16: "icon-16.png", 32: "icon-32.png" } },
  content_security_policy: { extension_pages: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src ${site}; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'` },
};
export default defineConfig({
  root: here, base: "./", publicDir: false,
  define: { "import.meta.env.VITE_RASEL_URL": JSON.stringify(site) },
  plugins: [react(), { name: "extension", transformIndexHtml: (h) => h.replaceAll("%BRAND%", BRAND.ar), closeBundle() {
    mkdirSync(out, { recursive: true }); writeFileSync(`${out}/manifest.json`, JSON.stringify(manifest, null, 2));
    for (const n of [16, 32, 48, 128]) copyFileSync(`${here}/icons/icon-${n}.png`, `${out}/icon-${n}.png`);
  } }],
  build: { target: "chrome120", outDir: out, emptyOutDir: true, modulePreload: false, chunkSizeWarningLimit: 900, rollupOptions: { input: `${here}/popup.html` } },
});
