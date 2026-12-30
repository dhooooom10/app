import { normalizePhone } from "../../shared/phone";

export interface Sheet { rows: string[][]; nums: number[]; name: string; others: string[] }
/** تواريخ Excel تصل كائنات Date بتوقيت UTC، والأرقام الطويلة أعداداً. الوقت وحده يحمله Excel على سنة 1899. */
export const cell = (v: unknown): string => {
  if (v == null) return "";
  if (!(v instanceof Date)) return String(v).trim();
  const s = v.toISOString();
  return v.getUTCFullYear() < 1901 ? s.slice(11, 16) : s.slice(0, v.getUTCHours() || v.getUTCMinutes() ? 16 : 10).replace("T", " ");
};

/** يزيل الصفوف الفارغة وعنوان الكشف فوق أسماء الأعمدة، ويحتفظ برقم كل صف كما يظهر في الملف. */
export function tidy(raw: unknown[][], country: string): { rows: string[][]; nums: number[] } {
  const all = raw.map((r, k) => ({ r: r.map(cell), n: k + 1 })).filter((x) => x.r.some(Boolean));
  const start = all.findIndex((x) => x.r.filter(Boolean).length > 1);
  const kept = start > 0 && start <= 10 && !all.slice(0, start).some((x) => x.r.some((v) => normalizePhone(v, country))) ? all.slice(start) : all;
  return { rows: kept.map((x) => x.r), nums: kept.map((x) => x.n) };
}
/** عمودان بالاسم نفسه يبقيان عمودين: «ملاحظات» و«ملاحظات 2». */
export function uniqueNames(names: string[]) {
  const seen = new Set<string>();
  return names.map((n) => { let x = n; for (let k = 2; seen.has(x); k++) x = `${n} ${k}`; seen.add(x); return x; });
}

export async function readSheetFile(file: File, country: string): Promise<Sheet> {
  if (/\.csv$/i.test(file.name)) {
    const buf = await file.arrayBuffer();
    let text = new TextDecoder("utf-8").decode(buf);
    if (text.includes("\uFFFD")) text = new TextDecoder("windows-1256").decode(buf); // ملفات Excel العربية القديمة
    const { default: Papa } = await import("papaparse");
    return { ...tidy(Papa.parse<string[]>(text).data, country), name: "", others: [] };
  }
  const { default: open } = await import("read-excel-file/browser");
  const sheets = (await open(file)).map((s) => ({ ...tidy(s.data as unknown[][], country), name: s.sheet })).filter((s) => s.rows.length);
  // نأخذ أول ورقة فيها أرقام جوال، فالورقة الأولى قد تكون غلافاً أو تعليمات
  const pick = sheets.find((s) => s.rows.slice(0, 60).some((r) => r.some((v) => normalizePhone(v, country)))) ?? sheets[0] ?? { rows: [], nums: [], name: "" };
  return { ...pick, others: sheets.filter((s) => s !== pick).map((s) => s.name) };
}
