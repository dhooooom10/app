import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Download, FileSpreadsheet } from "lucide-react";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { normalizePhone, readPhone } from "../../shared/phone";
import { normalizeText } from "../../shared/text";
import { post } from "../lib/api";
import { useGroups, useMe, xlsx } from "../lib/data";
import { contactsN, useI18n } from "../lib/i18n";
import { formatPhone } from "../lib/messages";
import { readSheetFile, uniqueNames } from "../lib/sheet";
import { Button, Note, PageHead, SelectField, TextField, useFail, useToast } from "../ui/kit";
import { ConsentFields, readConsent } from "./contacts";

type Cell = string;
const MAX_ROWS = 50_000, MAX_FIELDS = 40;

const GUESS: [string, string[]][] = [
  ["name", ["الاسم", "اسم", "الاسم الكامل", "اسم المستلم", "اسم العميل", "name", "full name", "customer"]], ["org", ["الجهة", "اسم الجهة", "الشركة", "المؤسسة", "organization", "company", "org"]],
  ["email", ["البريد", "البريد الالكتروني", "الايميل", "email", "e-mail"]], ["phone", ["الجوال", "رقم الجوال", "الهاتف", "رقم الهاتف", "واتساب", "رقم الواتساب", "رقم واتساب", "الموبايل", "phone", "mobile", "whatsapp", "phone number"]],
];
interface Bad { row: number; reason: "empty" | "invalid" | "duplicate" | "long" | "foreign"; raw: string; cells: Cell[] }

/** onDone: استيراد من داخل منشئ الحملة، فتُختار القائمة الجديدة مباشرة. */
export default function Import({ onDone }: { onDone?: (groupId: string) => void }) {
  const i = useI18n(), { L } = i, me = useMe().data!, groups = useGroups(), fail = useFail(), toast = useToast(), qc = useQueryClient();
  const [nums, setNums] = useState<number[]>([]), [sheet, setSheet] = useState<{ name: string; others: string[] } | null>(null), [foreign, setForeign] = useState(false), run = useRef<{ key: string; id: string; groupId: string; at: number; batch: number; created: number; updated: number } | null>(null);
  const [file, setFile] = useState(""), [rows, setRows] = useState<Cell[][] | null>(null), [head, setHead] = useState(true), [map, setMap] = useState<string[]>([]), [over, setOver] = useState(false), [reading, setReading] = useState(false);
  const [step, setStep] = useState<"map" | "review" | "save" | "done">("map"), [consent, setConsent] = useState(false), [target, setTarget] = useState(""), [progress, setProgress] = useState(0), [stopped, setStopped] = useState(0), [full, setFull] = useState<{ fresh: number; room: number } | null>(null), [result, setResult] = useState<{ created: number; updated: number; groupId: string } | null>(null);
  const width = rows?.[0]?.length ?? 0;
  const names = useMemo(() => uniqueNames(Array.from({ length: width }, (_, k) => ((head && rows?.[0]?.[k]) || L(`عمود ${k + 1}`, `Column ${k + 1}`)).slice(0, 56))), [rows, head, width, i.locale]);

  const load = async (f: File | undefined) => {
    if (!f) return;
    if (!/\.(xlsx|csv)$/i.test(f.name)) return toast("bad", L("اختر ملفاً بصيغة XLSX أو CSV. إن كان الملف XLS فاحفظه من Excel بصيغة XLSX.", "Choose an XLSX or CSV file. Save old XLS files as XLSX first."));
    if (f.size > 15 * 1024 * 1024) return toast("bad", L("الملف أكبر من 15 ميجابايت. قسّمه إلى أكثر من ملف.", "The file is over 15 MB. Split it into smaller files."));
    setReading(true);
    try {
      const { rows: r, nums, name, others } = await readSheetFile(f, me.tenant.country);
      if (r.length < 1) return toast("bad", L("الملف فارغ.", "The file is empty."));
      if (r.length > MAX_ROWS + 1) return toast("bad", L(`الحد الأعلى ${i.n(MAX_ROWS)} صف في الملف الواحد.`, `The limit is ${i.n(MAX_ROWS)} rows per file.`));
      const w = Math.max(...r.slice(0, 200).map((x) => x.length));
      const norm = r.map((x) => Array.from({ length: w }, (_, k) => x[k] ?? ""));
      const share = (k: number) => { const s = norm.slice(1, 60).map((x) => x[k]).filter(Boolean); return s.length ? s.filter((v) => normalizePhone(v, me.tenant.country)).length / s.length : 0; };
      const hasHead = !norm[0]!.some((v) => normalizePhone(v, me.tenant.country));
      const used = new Set<string>();
      const guess = norm[0]!.map((h, k) => { const t = normalizeText(h); const g = hasHead ? GUESS.find(([key, w]) => !used.has(key) && w.some((x) => normalizeText(x) === t))?.[0] : undefined; if (g && (g !== "phone" || share(k) > 0)) { used.add(g); return g; } return "field"; });
      if (!used.has("phone")) { const best = guess.map((_, k) => [share(k), k] as const).sort((a, b) => b[0] - a[0])[0]!; if (best[0] > 0.4) guess[best[1]] = "phone"; }
      setHead(hasHead); setRows(norm); setNums(nums); setSheet(others.length ? { name, others } : null); setForeign(false); run.current = null; setMap(guess); setFile(f.name); setStep("map");
    } catch (e) { console.error(e); toast("bad", L("تعذّرت قراءة الملف. تأكد أنه غير محمي بكلمة مرور ثم أعد المحاولة.", "Couldn't read the file. Make sure it isn't password-protected.")); }
    finally { setReading(false); }
  };

  const phoneCol = map.indexOf("phone"), extra = map.filter((m) => m === "field").length, tooMany = extra > MAX_FIELDS;
  const checked = useMemo(() => {
    if (step === "map" || !rows || phoneCol < 0) return null;
    const abroad = new Map<string, number>(); let noWhatsapp = 0;
    const good: { phone: string; name: string; org: string; email: string; fields: Record<string, string> }[] = [], bad: Bad[] = [], seen = new Set<string>();
    rows.slice(head ? 1 : 0).forEach((r, k) => {
      const raw = r[phoneCol]!, row = nums[k + (head ? 1 : 0)]!, info = readPhone(raw, me.tenant.country), phone = info?.phone;
      if (!phone) return bad.push({ row, raw, cells: r, reason: raw ? "invalid" : "empty" });
      if (seen.has(phone)) return bad.push({ row, raw, cells: r, reason: "duplicate" });
      seen.add(phone);
      if (info.guessed) { abroad.set(info.country, (abroad.get(info.country) ?? 0) + 1); if (!foreign) return bad.push({ row, raw, cells: r, reason: "foreign" }); }
      const o = { phone, name: "", org: "", email: "", fields: {} as Record<string, string> };
      map.forEach((m, c) => { const v = r[c]!; if (m === "name" || m === "org" || m === "email") o[m] = v.slice(0, 200); else if (m === "field" && v) o.fields[names[c]!.slice(0, 60)] = v.slice(0, 1000); });
      if (JSON.stringify(o.fields).length > 8000) return bad.push({ row, raw, cells: r, reason: "long" });
      if (info.noWhatsapp) noWhatsapp++;
      good.push(o);
    });
    return { good, bad, abroad, noWhatsapp };
  }, [step, rows, map, head, foreign]);
  const n = (r: Bad["reason"]) => checked?.bad.filter((b) => b.reason === r).length ?? 0;
  const reason = { foreign: L("رقم دولي دون مفتاح + لم تؤكده", "International number without +, not confirmed"), long: L("حقول الصف طويلة جداً", "Row fields are too long"), empty: L("الرقم ناقص", "Missing number"), invalid: L("رقم غير صحيح", "Invalid number"), duplicate: L("مكرر في الملف", "Duplicate in file") };
  const report = () => xlsx(L("تقرير الصفوف المستبعدة", "Excluded rows"), [L("رقم الصف", "Row"), L("السبب", "Reason"), ...names], checked!.bad.map((b) => [b.row, reason[b.reason], ...b.cells])).catch(fail);

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), good = checked!.good;
    setStep("save"); setProgress(run.current?.at ?? 0); setFull(null); setStopped(0);
    try {
      const consent = readConsent(f), newGroup = target ? null : String(f.get("newGroup") ?? "") || null, key = JSON.stringify([file, map, target, newGroup, consent?.source, f.get("consentDate"), foreign, good.length]);
      // إن انقطع الحفظ نكمل من حيث توقف، في المجموعة نفسها
      if (run.current?.key !== key) {
        let fresh = 0, room = 0;
        for (let k = 0; k < good.length; k += 10_000) { const r = await post("/imports/check", { phones: good.slice(k, k + 10_000).map((x) => x.phone), total: good.length }); fresh += r.fresh; room = r.room; }
        if (fresh > room) { setStep("review"); return setFull({ fresh, room }); }
        const imp = await post("/imports", { fileName: file, groupId: target || null, newGroup, consent, excluded: checked!.bad.length });
        run.current = { key, id: imp.id, groupId: imp.groupId, at: 0, batch: imp.batch, created: 0, updated: 0 };
      }
      const sum = run.current;
      for (let n = 0; sum.at < good.length; sum.at += n) {
        setProgress(sum.at);
        // الخادم يحدد حجم الدفعة، وتصغر إن كانت الصفوف طويلة
        for (let size = n = 0; n < sum.batch && sum.at + n < good.length && (size += new TextEncoder().encode(JSON.stringify(good[sum.at + n])).length) < 900_000;) n++;
        const r = await post(`/imports/${sum.id}/rows`, { rows: good.slice(sum.at, sum.at + (n ||= 1)) }); sum.created += r.created; sum.updated += r.updated;
      }
      if (onDone) { toast("good", L(`حفظنا ${contactsN(i, sum.created + sum.updated).replace("جهتا", "جهتي")} واخترناهم للحملة`, `Saved ${contactsN(i, sum.created + sum.updated)} and selected them`)); await qc.invalidateQueries({ queryKey: ["groups"] }); return onDone(sum.groupId); }
      setResult({ ...sum }); setStep("done");
    } catch (x) { fail(x); setStep("review"); setStopped(run.current?.at ?? 0); }
    finally { for (const k of ["contacts", "groups", "fields", "dashboard"]) qc.invalidateQueries({ queryKey: [k] }); }
  };

  const head1 = onDone ? null : <PageHead title={L("استيراد المستلمين", "Import recipients")} sub={!rows ? L("ارفع الملف كما هو. نقرأ أعمدته ونفحص أرقامه قبل حفظ أي شيء.", "Upload the file as is. We read its columns and check the numbers before saving anything.") : undefined} />;
  if (!rows) return <>{head1}<label className={`drop ${over ? "over" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); load(e.dataTransfer.files[0]); }}><FileSpreadsheet size={44} color="var(--brand)" aria-hidden /><h2>{reading ? L("نقرأ الملف…", "Reading the file…") : L("اسحب الملف هنا أو اضغط لاختياره", "Drop the file here or click to choose")}</h2><span className="muted">{L("XLSX أو CSV، حتى 50,000 صف", "XLSX or CSV, up to 50,000 rows")}</span><input className="sr" type="file" accept=".xlsx,.csv" disabled={reading} onChange={(e) => { load(e.target.files?.[0]); e.target.value = ""; }} /></label>
    <Note>{L("يكفي أن يحتوي الملف على عمود لأرقام الجوال. وأي عمود آخر، كالاسم والموعد، يمكنك استخدامه داخل نص الرسالة.", "All you need is a phone column. Any other column, like name or date, can be used inside your message.")}</Note></>;

  if (step === "map") return <>{head1}<section className="stack"><div className="row between"><h2><bdi>{file}</bdi></h2><Button small onClick={() => setRows(null)}>{L("ملف آخر", "Another file")}</Button></div><p className="muted">{L("تأكد من معنى كل عمود. الأعمدة الإضافية تُحفظ وتصلح متغيرات للرسالة.", "Confirm what each column means. Extra columns are kept and can be used as variables.")}</p><label className="check"><input type="checkbox" checked={head} onChange={(e) => setHead(e.target.checked)} /><span>{L("الصف الأول يحتوي على أسماء الأعمدة", "The first row contains column names")}</span></label>
    <div>{names.map((nm, k) => <div key={k} className="map-row"><div className="grow"><strong style={{ fontWeight: 600 }}><bdi>{nm}</bdi></strong><div className="small muted trunc"><bdi>{rows.slice(head ? 1 : 0, 4).map((r) => r[k]).filter(Boolean).join(L("، ", ", ")) || L("فارغ", "Empty")}</bdi></div></div><ArrowLeft size={20} aria-hidden style={i.dir === "ltr" ? { transform: "scaleX(-1)" } : undefined} color="var(--ink-3)" />
      <select className="select" aria-label={L(`معنى العمود ${nm}`, `Meaning of ${nm}`)} value={map[k]} onChange={(e) => setMap((m) => m.map((x, j) => (j === k ? e.target.value : x === e.target.value && !["field", "skip"].includes(x) ? "field" : x)))}><option value="phone">{L("رقم واتساب", "WhatsApp number")}</option><option value="name">{L("الاسم", "Name")}</option><option value="org">{L("الجهة", "Organization")}</option><option value="email">{L("البريد الإلكتروني", "Email")}</option><option value="field">{L("حقل إضافي", "Extra field")}</option><option value="skip">{L("تجاهل العمود", "Ignore column")}</option></select></div>)}</div>
    {sheet && <Note>{L(`قرأنا الورقة «${sheet.name}» وحدها. لاستيراد غيرها (${sheet.others.slice(0, 3).join("، ")}) احفظها في ملف مستقل.`, `We read only the “${sheet.name}” sheet. To import another (${sheet.others.slice(0, 3).join(", ")}), save it as its own file.`)}</Note>}
    {tooMany && <Note tone="warn">{L(`يتسع كل مستلم لـ ${MAX_FIELDS} حقلاً إضافياً، وفي ملفك ${i.n(extra)}. اختر «تجاهل العمود» لما لا تحتاجه.`, `Each contact holds up to ${MAX_FIELDS} extra fields; your file has ${i.n(extra)}. Set the ones you don't need to “Ignore column”.`)}</Note>}
    {phoneCol < 0 && <Note tone="warn">{L("حدد العمود الذي يحتوي على أرقام واتساب للمتابعة.", "Choose the column with WhatsApp numbers to continue.")}</Note>}</section><div className="wiz-foot"><span /><Button kind="primary" disabled={phoneCol < 0 || tooMany} onClick={() => setStep("review")}>{L("فحص الأرقام", "Check numbers")}</Button></div></>;

  if (step === "done" && result) return <>{head1}<div className="empty"><h2>{L(`حفظنا ${contactsN(i, result.created + result.updated).replace("جهتا", "جهتي")}`, `Saved ${contactsN(i, result.created + result.updated)}`)}</h2><p>{L(`جديدة: ${i.n(result.created)}، محدّثة: ${i.n(result.updated)}، مستبعدة: ${i.n(checked!.bad.length)}`, `New: ${i.n(result.created)}, updated: ${i.n(result.updated)}, excluded: ${i.n(checked!.bad.length)}`)}</p><div className="row" style={{ justifyContent: "center" }}>{checked!.bad.length > 0 && <Button onClick={report}><Download size={18} aria-hidden />{L("تقرير المستبعد", "Excluded report")}</Button>}<Link className="btn btn-plain" to={`/contacts?group=${result.groupId}`}>{L("عرض القائمة", "View list")}</Link><Link className="btn btn-primary" to={`/campaigns/new?group=${result.groupId}`}>{L("إنشاء حملة لهم", "Create a campaign")}</Link></div></div></>;

  const { good, bad, abroad, noWhatsapp } = checked!, guessed = [...abroad.values()].reduce((a, b) => a + b, 0), country = new Intl.DisplayNames(i.locale, { type: "region" });
  const list = [...abroad].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([c, n]) => `${c ? country.of(c) : L("غير محدد", "Unknown")} ${i.n(n)}`).join(L("، ", ", "));
  return <>{head1}<form className="stack-lg" onSubmit={save}>
    <section className="stack"><h2>{L("نتيجة الفحص", "Check results")}</h2><dl className="figs"><div><dt>{L("أرقام صحيحة", "Valid")}</dt><dd>{i.n(good.length)}</dd></div><div><dt>{L("غير صحيحة", "Invalid")}</dt><dd>{i.n(n("invalid") + n("long"))}</dd></div><div><dt>{L("ناقصة", "Missing")}</dt><dd>{i.n(n("empty"))}</dd></div><div><dt>{L("مكررة", "Duplicates")}</dt><dd>{i.n(n("duplicate"))}</dd></div></dl>
      {bad.length > 0 && <Note tone="warn"><div className="row between"><span>{L("لن تُستورد الصفوف غير الصحيحة والمكررة، ويمكنك تنزيلها لتصحيحها.", "Invalid and duplicate rows won't be imported. Download them to fix them.")}</span><Button small onClick={report}><Download size={16} aria-hidden />{L("تنزيل التقرير", "Download report")}</Button></div></Note>}
      {guessed > 0 && <Note tone="warn"><strong>{L("أرقام تبدو دولية وكُتبت دون علامة +", "Numbers that look international, written without +")}</strong><div>{L(`${list}. قد تكون أرقاماً محلية فيها خانة زائدة أو ناقصة، فتصل رسالتك إلى غرباء وتدفع ثمنها.`, `${list}. They may be local numbers with a wrong digit, so your message would reach strangers at your cost.`)}</div><label className="check"><input type="checkbox" checked={foreign} disabled={step === "save"} onChange={(e) => setForeign(e.target.checked)} /><span>{L("هي أرقام دولية صحيحة، استوردها", "They're correct international numbers, import them")}</span></label></Note>}
      {noWhatsapp > 0 && <Note>{L(`${i.n(noWhatsapp)} من الأرقام هاتف ثابت أو رقم موحد، وغالباً لا يصلها واتساب.`, `${i.n(noWhatsapp)} are landline or service numbers, which usually aren't on WhatsApp.`)}</Note>}
      {good.length > 0 && <div className="table-wrap"><table><thead><tr><th>{L("الجوال", "Phone")}</th>{map.map((m, k) => m !== "phone" && m !== "skip" && <th key={k}><bdi>{m === "field" ? names[k] : { name: L("الاسم", "Name"), org: L("الجهة", "Organization"), email: L("البريد", "Email") }[m]}</bdi></th>)}</tr></thead><tbody>{good.slice(0, 5).map((g) => <tr key={g.phone}><td><bdi dir="ltr" className="num">{formatPhone(g.phone)}</bdi></td>{map.map((m, k) => m !== "phone" && m !== "skip" && <td key={k}><bdi>{(m === "field" ? g.fields[names[k]!] : g[m as "name"]) || "—"}</bdi></td>)}</tr>)}</tbody></table></div>}</section>
    <section className="grid-2"><SelectField label={L("احفظهم في", "Save them to")} value={target} onChange={(e) => setTarget(e.target.value)}><option value="">{L("مجموعة جديدة", "A new group")}</option>{groups.data?.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</SelectField>{!target && <TextField name="newGroup" label={L("اسم المجموعة", "Group name")} defaultValue={file.replace(/\.[^.]+$/, "")} required />}</section>
    <section className="stack"><h2>{L("موافقة المستلمين", "Recipient consent")}</h2><ConsentFields on={consent} setOn={setConsent} label={L("أقر بأن أصحاب هذه الأرقام وافقوا على استلام رسائل جهتنا عبر واتساب", "I confirm these people agreed to receive WhatsApp messages from us")} />{!consent && <Note tone="warn">{L("يمكنك حفظ القائمة دون موافقة، لكن الحملات لن تُرسل إليهم حتى تسجلها.", "You can save the list without consent, but campaigns won't reach them until it's recorded.")}</Note>}</section>
    {full && <Note tone="bad"><strong>{L("لم نحفظ شيئاً", "Nothing was saved")}</strong><div>{L(`في الملف ${i.n(full.fresh)} رقماً جديداً، وتتسع باقتك لـ ${i.n(full.room)}. ارفع الباقة أو احذف جهات لا تحتاجها أو قسّم الملف.`, `The file has ${i.n(full.fresh)} new numbers and your plan has room for ${i.n(full.room)}. Upgrade, remove contacts you don't need, or split the file.`)} <Link to="/billing">{L("الباقات", "Plans")}</Link></div></Note>}
    {stopped > 0 && <Note tone="warn">{L(`حفظنا ${i.n(stopped)} من ${i.n(good.length)} ثم توقفنا. اضغط الاستيراد مرة أخرى لنكمل من حيث توقفنا.`, `Saved ${i.n(stopped)} of ${i.n(good.length)}, then stopped. Press import again to continue from there.`)}</Note>}
    <div className="wiz-foot"><Button disabled={step === "save"} onClick={() => setStep("map")}>{L("السابق", "Back")}</Button>{step === "save" ? <div className="grow stack tight" role="status"><span className="small num">{L(`نحفظ ${i.n(progress)} من ${i.n(good.length)}`, `Saving ${i.n(progress)} of ${i.n(good.length)}`)}</span><div className="meter"><span style={{ width: `${(progress / Math.max(good.length, 1)) * 100}%` }} /></div></div> : <Button type="submit" kind="primary" disabled={!good.length}>{L(`استيراد ${good.length === 2 ? "جهتي اتصال" : contactsN(i, good.length)}`, `Import ${contactsN(i, good.length)}`)}</Button>}</div></form></>;
}
