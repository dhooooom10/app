import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { LinkedExtension } from "../../shared/api";
import { api, del, post } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { Button, LoadError, Note, useFail, useToast } from "./kit";

/** ربط إضافة كروم وإيدج: رمز قصير العمر يُكتب في الإضافة، فلا تُطلب كلمة المرور خارج الموقع. */
export function Extensions() {
  const i = useI18n(), { L } = i, qc = useQueryClient(), fail = useFail(), toast = useToast();
  const [code, setCode] = useState<{ code: string; expiresAt: number } | null>(null), [left, setLeft] = useState(0), [busy, setBusy] = useState("");
  const q = useQuery<LinkedExtension[]>({ queryKey: ["extensions"], queryFn: () => api("/extensions"), refetchInterval: code ? 3000 : false });
  useEffect(() => { if (!code) return; const f = () => { const s = Math.ceil((code.expiresAt - Date.now()) / 1000); if (s <= 0) setCode(null); else setLeft(s); }; f(); const t = setInterval(f, 1000); return () => clearInterval(t); }, [code]);
  // الرمز أدى غرضه حين تظهر إضافة جديدة
  const newest = q.data?.[0]?.createdAt ?? 0;
  useEffect(() => { if (code && newest > code.expiresAt - 300_000 - 1000) { setCode(null); toast("good", L("رُبطت الإضافة", "Extension linked")); } }, [newest]);
  const act = async (k: string, f: () => Promise<unknown>) => { setBusy(k); try { await f(); } catch (e) { fail(e); } finally { setBusy(""); } };
  return <section className="stack" id="extension"><h2>{L("إضافة المتصفح", "Browser extension")}</h2>
    <div className="row between"><p className="small muted grow">{L("أرسل وتابع حملاتك من كروم أو إيدج دون فتح المنصة. ترسل الإضافة من رقمك الرسمي المرتبط هنا، ولا تتصل بواتساب ويب.", "Send and follow campaigns from Chrome or Edge without opening the platform. It sends from the official number linked here and never touches WhatsApp Web.")}</p>
      {!code && <Button busy={busy === "code"} onClick={() => act("code", async () => setCode(await post("/extensions/code")))}>{L("إنشاء رمز ربط", "Create a link code")}</Button>}</div>
    {code && <Note><div className="stack tight"><span>{L("اكتب هذا الرمز في الإضافة:", "Type this code in the extension:")}</span><strong className="link-code" dir="ltr">{code.code}</strong><span className="small muted num">{L(`يعمل مرة واحدة، وينتهي بعد ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}. لا ترسله لأحد: من يملكه يرسل باسمك.`, `Works once and expires in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}. Don't share it: whoever has it can send as you.`)}</span></div></Note>}
    {q.error ? <LoadError error={q.error} retry={() => q.refetch()} /> : !!q.data?.length && <ul className="stack tight">{q.data.map((x) => <li key={x.id} className="row between ext-row"><div><bdi>{x.browser === "Edge" ? "Microsoft Edge" : "Google Chrome"}</bdi><div className="small muted">{L(`رُبطت ${i.date(x.createdAt)}، وينتهي ربطها ${i.date(x.expiresAt, { dateStyle: "medium" })}`, `Linked ${i.date(x.createdAt)}, expires ${i.date(x.expiresAt, { dateStyle: "medium" })}`)}</div></div>
      <Button small kind="bad" busy={busy === x.id} onClick={() => act(x.id, async () => { await del(`/extensions/${x.id}`); await qc.invalidateQueries({ queryKey: ["extensions"] }); })}>{L("إلغاء الربط", "Unlink")}</Button></li>)}</ul>}</section>;
}
