import { Hono } from "hono";
import type { HonoEnv } from "../env";
import { enforce, planOf, usage } from "../lib/plan";
import { AppError, id, need, notFound } from "../lib/util";

const MB = 1024 * 1024;
const starts = (b: Uint8Array, sig: number[], at = 0) => sig.every((x, i) => b[at + i] === x);
// نتعرف على النوع من بايتات الملف لا من امتداده أو الترويسة التي يرسلها المتصفح.
const TYPES = [
  { mime: "image/jpeg", ext: "jpg", kind: "IMAGE", max: 5 * MB, is: (b: Uint8Array) => starts(b, [0xff, 0xd8, 0xff]) },
  { mime: "image/png", ext: "png", kind: "IMAGE", max: 5 * MB, is: (b: Uint8Array) => starts(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
  { mime: "video/mp4", ext: "mp4", kind: "VIDEO", max: 16 * MB, is: (b: Uint8Array) => starts(b, [0x66, 0x74, 0x79, 0x70], 4) },
  { mime: "application/pdf", ext: "pdf", kind: "DOCUMENT", max: 20 * MB, is: (b: Uint8Array) => starts(b, [0x25, 0x50, 0x44, 0x46, 0x2d]) },
];

export const media = new Hono<HonoEnv>()
  .post("/", async (c) => {
    const { tenantId } = need(c, "operator");
    if (Number(c.req.header("content-length") ?? 0) > 20 * MB) throw new AppError("file_too_large", 413);
    const buf = await c.req.arrayBuffer();
    const t = TYPES.find((x) => x.is(new Uint8Array(buf, 0, Math.min(16, buf.byteLength))));
    if (!t) throw new AppError("file_type", 422);
    if (buf.byteLength > t.max) throw new AppError("file_too_large", 413, { mb: t.max / MB });
    const [{ limits }, used] = await Promise.all([planOf(c.env, tenantId), usage(c.env, tenantId)]);
    enforce(used.storage + buf.byteLength, limits.storage_mb * MB, "plan_storage");
    const mid = id();
    const key = `${tenantId}/${mid}.${t.ext}`;
    const base = (c.req.query("name") ?? "file").replace(/\.[^.]*$/, "").replace(/[\\/:*?"<>|\x00-\x1f]/g, "").trim().slice(0, 80) || "file";
    // المساحة تُحجز في القاعدة قبل الرفع، فلا تتجاوز الملفات المتزامنة الحد
    const row = await c.env.DB.prepare("INSERT INTO media SELECT ?1,?2,?3,?4,?5,?6,?7,?8 WHERE (SELECT COALESCE(SUM(size),0) FROM media WHERE tenant_id=?2)+?6<=?9")
      .bind(mid, tenantId, key, t.kind, t.mime, buf.byteLength, `${base}.${t.ext}`, Date.now(), limits.storage_mb * MB).run();
    if (!row.meta.changes) throw new AppError("plan_storage", 403, { max: limits.storage_mb * MB });
    try { await c.env.MEDIA.put(key, buf, { httpMetadata: { contentType: t.mime } }); }
    catch (e) { await c.env.DB.prepare("DELETE FROM media WHERE id=? AND tenant_id=?").bind(mid, tenantId).run(); throw e; }
    return c.json({ id: mid, kind: t.kind, fileName: `${base}.${t.ext}`, size: buf.byteLength }, 201);
  })
  .get("/:id", async (c) => {
    const m = await c.env.DB.prepare("SELECT * FROM media WHERE id=? AND tenant_id=?").bind(c.req.param("id"), c.get("auth").tenantId).first<any>();
    const f = m && (await c.env.MEDIA.get(m.r2_key));
    if (!f) throw notFound();
    return c.body(f.body, 200, {
      "content-type": m.mime, "x-content-type-options": "nosniff", "cache-control": "private, max-age=3600",
      "content-security-policy": "default-src 'none'; sandbox",
      "content-disposition": `inline; filename*=UTF-8''${encodeURIComponent(m.file_name)}`,
    });
  });
