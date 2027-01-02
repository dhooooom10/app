import type { Template, VarMap, VarSource } from "../../shared/api";
import { templateVars } from "../../shared/template";
import { useI18n } from "../lib/i18n";
import { SelectField, TextField } from "./kit";

const BASE = ["name", "org", "email", "phone"];
/** يبقي ما ربطه المستخدم، ويربط تلقائياً كل متغير يطابق اسمه بيانات المستلم. */
export function mapVars(t: Template, fields: string[], old: VarMap): VarMap {
  const m: VarMap = {};
  for (const v of templateVars(t)) { const s = old[v] ?? (BASE.includes(v) || fields.includes(v) ? { type: "field" as const, key: v, fallback: "" } : undefined); if (s) m[v] = s; }
  return m;
}
export function Variables({ tpl, map, set, fields }: { tpl: Template; map: VarMap; set: (m: VarMap) => void; fields: string[] }) {
  const { L } = useI18n();
  const base: [string, string][] = [["name", L("الاسم", "Name")], ["org", L("الجهة", "Organization")], ["email", L("البريد", "Email")], ["phone", L("الجوال", "Phone")]];
  const put1 = (v: string, s?: VarSource) => { const m = { ...map }; if (s) m[v] = s; else delete m[v]; set(m); };
  if (!templateVars(tpl).length) return null;
  return <section className="stack"><div><h3>{L("من أين تأتي البيانات؟", "Where does the data come from?")}</h3><p className="muted small">{L("اربط كل متغير بعمود من ملفك، أو اكتب نصاً واحداً للجميع.", "Link each variable to a column in your file, or type one value for everyone.")}</p></div>{templateVars(tpl).map((v) => { const s = map[v]; return <div key={v} className="grid-2"><SelectField label={<bdi dir="ltr">{`{{${v}}}`}</bdi>} value={!s ? "" : s.type === "text" ? "t:" : "f:" + s.key} onChange={(e) => put1(v, e.target.value === "t:" ? { type: "text", value: "" } : e.target.value ? { type: "field", key: e.target.value.slice(2), fallback: s?.type === "field" ? s.fallback : "" } : undefined)}><option value="">{L("اختر المصدر", "Choose a source")}</option><optgroup label={L("بيانات المستلم", "Recipient data")}>{base.map(([k, t]) => <option key={k} value={"f:" + k}>{t}</option>)}{fields.map((f) => <option key={f} value={"f:" + f}>{f}</option>)}</optgroup><option value="t:">{L("نص ثابت للجميع", "Same text for everyone")}</option></SelectField>
      {s && <TextField label={s.type === "text" ? L("النص", "Text") : L("بديل عند غياب البيانات", "Fallback if missing")} value={s.type === "text" ? s.value : s.fallback} placeholder={s.type === "field" && v === "name" ? L("ضيفنا الكريم", "there") : ""} onChange={(e) => put1(v, s.type === "text" ? { ...s, value: e.target.value } : { ...s, fallback: e.target.value })} />}</div>; })}</section>;
}
