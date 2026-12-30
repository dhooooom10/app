import { Hono } from "hono";
import type { HonoEnv } from "../env";
import { toPlan } from "../lib/plan";
import { sellerOf } from "../lib/settings";

/** ما تعرضه الصفحة التسويقية: الباقات المنشورة فقط، كما ضبطها مالك المنصة. */
export const publicSite = new Hono<HonoEnv>().get("/plans", async (c) => {
  const [p, s] = await Promise.all([c.env.DB.prepare("SELECT * FROM plans WHERE active=1 AND public=1 ORDER BY sort, price_month").all<any>(), sellerOf(c.env)]);
  c.header("cache-control", "public, max-age=300");
  return c.json({ plans: p.results.map(toPlan), vatRate: s.vatRate, supportEmail: s.supportEmail });
}).get("/site", async (c) => {
  const { nameAr, nameEn, crNumber, address, supportEmail } = await sellerOf(c.env);
  c.header("cache-control", "public, max-age=300");
  return c.json({ seller: { nameAr, nameEn, crNumber, address }, supportEmail });
});
