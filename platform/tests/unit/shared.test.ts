import { scryptSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import { passKey } from "../../src/lib/password";
import { normalizePhone, readPhone } from "../../shared/phone";
import { cleanParam, extractVars, renderText, validateTemplate, type TemplateContent } from "../../shared/template";
import { normalizeText, optIntent } from "../../shared/text";
import { localToUtc, tzOffset, utcToLocal } from "../../shared/time";
import { fromMetaTemplate, toMetaTemplate, toSendPayload } from "../../worker/meta/templates";
import { classify } from "../../worker/meta/errors";
import { cell, tidy, uniqueNames } from "../../src/lib/sheet";
import { monthStart } from "../../worker/lib/plan";
import { decrypt, encrypt, hashPassKey, verifyPassKey } from "../../worker/lib/crypto";

const T: TemplateContent = {
  category: "MARKETING", language: "ar", headerType: "NONE", headerText: "", headerMediaId: null,
  body: "مرحباً {{name}}، ندعوك إلى {{event_name}} يوم {{date}} بحضورك.", footer: "", buttons: [], examples: { name: "سارة", event_name: "الملتقى", date: "الأحد" },
};
const codes = (t: Partial<TemplateContent>) => validateTemplate({ ...T, ...t }).map((i) => i.code);

describe("phone", () => {
  it.each([
    ["0551234567", "966551234567"], ["551234567", "966551234567"], ["966551234567", "966551234567"], ["+966 55 123 4567", "966551234567"],
    ["00966551234567", "966551234567"], ["٠٥٥١٢٣٤٥٦٧", "966551234567"], [551234567, "966551234567"], ["+971501234567", "971501234567"], ["971501234567", "971501234567"],
  ])("%s", (raw, out) => expect(normalizePhone(raw, "SA")).toBe(out));
  it.each(["", "abc", "12345", "05512", "0551234567890123", null, "966051234567x99"])("rejects %s", (raw) => expect(normalizePhone(raw, "SA")).toBeNull());
});

describe("phone check", () => {
  it("لا يخلط رقم الترتيب برقم الهاتف، ويعلّم ما فُهم دولياً دون +", () => {
    expect(normalizePhone("جوال 2: 0551234567", "SA")).toBeNull();
    expect(readPhone("971501234567", "SA")).toMatchObject({ country: "AE", guessed: true });
    expect(readPhone("+971501234567", "SA")).toMatchObject({ guessed: false });
    expect(readPhone("00971501234567", "SA")).toMatchObject({ guessed: false });
    expect(readPhone("966551234567", "SA")).toMatchObject({ country: "SA", guessed: false, noWhatsapp: false });
    expect(readPhone("0112345678", "SA")).toMatchObject({ noWhatsapp: true });
  });
});

describe("sheet", () => {
  it("الوقت وحده دون سنة 1899", () => {
    expect(cell(new Date(Date.UTC(1899, 11, 31, 10, 30)))).toBe("10:30");
    expect(cell(new Date(Date.UTC(2027, 0, 5)))).toBe("2027-01-05"); expect(cell(new Date(Date.UTC(2027, 0, 5, 17, 5)))).toBe("2027-01-05 17:05");
  });
  it("يتجاوز عنوان الكشف والصفوف الفارغة ويحفظ أرقام الصفوف", () => {
    const t = tidy([["كشف المدعوين", null], [null, null], ["الاسم", "الجوال"], ["سارة", 551234567], [null, null], ["نورة", "123"]], "SA");
    expect(t).toEqual({ rows: [["الاسم", "الجوال"], ["سارة", "551234567"], ["نورة", "123"]], nums: [3, 4, 6] });
    expect(tidy([["0551234567"], ["0551234568", "x"]], "SA").rows.length).toBe(2);
    expect(uniqueNames(["ملاحظات", "ملاحظات", "المدينة", "ملاحظات"])).toEqual(["ملاحظات", "ملاحظات 2", "المدينة", "ملاحظات 3"]);
  });
});

describe("شهر الاستهلاك", () => it("يبدأ بتوقيت الرياض", () => {
  expect(monthStart(Date.UTC(2026, 11, 31, 21, 30))).toBe(Date.UTC(2026, 11, 31, 21)); expect(monthStart(Date.UTC(2026, 11, 31, 20, 59))).toBe(Date.UTC(2026, 10, 30, 21));
}));

describe("text", () => {
  it("normalizes arabic", () => expect(normalizeText("  أَحْمَدُ  المكتبــة ٣")).toBe("احمد المكتبه 3"));
  it("detects opt-out only when it is the whole message", () => {
    for (const s of ["إيقاف", "ايقاف", "إيقاف الرسائل", "STOP", "إلغاء الاشتراك."]) expect(optIntent(s)).toBe("stop");
    expect(optIntent("هل يمكن إلغاء الاشتراك في الدورة وتحويله؟")).toBeNull();
    expect(optIntent("اشتراك")).toBe("start");
  });
});

describe("template rules", () => {
  it("accepts a valid message", () => expect(codes({})).toEqual([]));
  it("finds variables once", () => expect(extractVars("{{a}} {{ b }} {{a}}")).toEqual(["a", "b"]));
  it("rejects variables at the edges and adjacent ones", () => {
    expect(codes({ body: "{{name}} أهلاً بك معنا" })).toContain("var_at_edge");
    expect(codes({ body: "أهلاً بك معنا {{name}}" })).toContain("var_at_edge");
    expect(codes({ body: "أهلاً بك معنا {{name}}." })).toContain("var_at_edge");
    expect(codes({ body: "أهلاً {{name}} {{date}} بك" })).toContain("vars_adjacent");
  });
  it("rejects arabic variable names and missing examples", () => {
    expect(codes({ body: "أهلاً {{الاسم}} بك" })).toContain("var_name");
    expect(codes({ examples: {} })).toContain("example_missing");
  });
  it("enforces lengths, buttons and media", () => {
    expect(codes({ body: "ا".repeat(1025) })).toContain("too_long");
    expect(codes({ headerType: "IMAGE" })).toContain("media_missing");
    expect(codes({ buttons: [{ type: "URL", text: "رابط", url: "javascript:alert(1)" }] })).toContain("button_url");
  });
  it("renders and cleans values", () => {
    expect(renderText("أهلاً {{name}} {{x}}", { name: "سارة" })).toBe("أهلاً سارة {{x}}");
    expect(cleanParam("سطر\n\nأول\t ثان")).toBe("سطر أول ثان");
  });
  it("round-trips through the Meta format", () => {
    const m = toMetaTemplate("nd_x", T);
    expect(m.parameter_format).toBe("NAMED");
    const back = fromMetaTemplate({ ...m, id: 5, status: "APPROVED" });
    expect(back).toMatchObject({ named: true, supported: true, body: T.body, examples: T.examples });
    const p = toSendPayload({ ...back, headerType: "NONE" } as any, "966551234567", { name: "أ", event_name: "ب", date: "ج" }, "mid");
    expect(p.template.components![0].parameters[0]).toEqual({ type: "text", parameter_name: "name", text: "أ" });
    expect(p.biz_opaque_callback_data).toBe("mid");
  });
  it("marks unsupported components instead of sending them wrong", () => {
    expect(fromMetaTemplate({ id: 1, name: "a", language: "ar", category: "MARKETING", status: "APPROVED", components: [{ type: "CAROUSEL" }] }).supported).toBe(false);
  });
});

it("classifies Meta errors", () => {
  expect([130429, 131050, 131026, 131048, 190, 131049].map(classify)).toEqual(["retry", "suppress", "fail", "pause", "pause", "fail"]);
});
it("converts local time in any timezone, including DST days", () => {
  expect(tzOffset("Asia/Riyadh", Date.UTC(2026, 5, 1, 12))).toBe(3 * 3600_000);
  expect(localToUtc("2026-06-01T09:00", "Asia/Riyadh")).toBe(Date.UTC(2026, 5, 1, 6));
  expect(localToUtc("2026-03-29T09:00", "Europe/London")).toBe(Date.UTC(2026, 2, 29, 8));
  expect(utcToLocal(Date.UTC(2026, 5, 1, 6), "Asia/Riyadh")).toBe("2026-06-01T09:00");
});

describe("crypto", () => {
  const key = Buffer.alloc(32, 7).toString("base64");
  it("binds ciphertext to its owner", async () => {
    const e = await encrypt(key, "secret", "t1:w1");
    expect(e).not.toContain("secret");
    expect(await decrypt(key, e, "t1:w1")).toBe("secret");
    await expect(decrypt(key, e, "t2:w1")).rejects.toThrow();
  });
  it("hashes passwords", async () => {
    const k = await passKey(" Owner@Example.test ", "كلمة-مرور-طويلة"), secret = Buffer.alloc(32, 1).toString("base64");
    // المتصفح وNode يحسبان القيمة نفسها بمعاملات OWASP (N=2^14، r=8، p=5)
    expect(k).toBe(scryptSync("كلمة-مرور-طويلة".normalize("NFKC"), "rasel:v1:owner@example.test", 32, { N: 2 ** 14, r: 8, p: 5 }).toString("base64url"));
    expect(k).not.toBe(await passKey("other@example.test", "كلمة-مرور-طويلة"));
    const h = hashPassKey(secret, k);
    expect(h).not.toContain(k);
    expect(verifyPassKey(secret, k, h)).toBe(true);
    expect(verifyPassKey(secret, await passKey("owner@example.test", "x"), h)).toBe(false);
    expect(verifyPassKey(secret, k, undefined)).toBe(false);
    // القاعدة وحدها لا تكفي للتحقق من تخمين
    expect(verifyPassKey(Buffer.alloc(32, 2).toString("base64"), k, h)).toBe(false);
    expect(() => hashPassKey("", k)).toThrow();
  });
});
