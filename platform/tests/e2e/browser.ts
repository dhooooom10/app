import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright") as typeof import("playwright");
export const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
// دون لغة UTF-8 يستبدل Chromium أسماء الملفات العربية بكلمة download
export const launch = () => chromium.launch({ env: { ...process.env, LC_ALL: "C.UTF-8" } as Record<string, string> });
