import type { Seller } from "../../shared/billing";
import type { AppEnv } from "../env";

export const NO_SELLER: Seller = { nameAr: "", nameEn: "", vatNumber: "", crNumber: "", address: "", supportEmail: "", vatRate: 0 };
export async function sellerOf(env: AppEnv): Promise<Seller> {
  const r = await env.DB.prepare("SELECT value FROM settings WHERE key='seller'").first<{ value: string }>();
  return r ? { ...NO_SELLER, ...JSON.parse(r.value) } : NO_SELLER;
}
export const saveSeller = (env: AppEnv, s: Seller) =>
  env.DB.prepare("INSERT INTO settings VALUES ('seller',?1) ON CONFLICT(key) DO UPDATE SET value=?1").bind(JSON.stringify(s)).run();
