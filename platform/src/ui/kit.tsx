import { CircleAlert, CircleCheck, Info, LoaderCircle, TriangleAlert, X, ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ComponentProps, type ReactNode } from "react";
import { useI18n } from "../lib/i18n";
import { errorText } from "../lib/messages";

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: "primary" | "plain" | "quiet" | "bad"; small?: boolean; busy?: boolean };
export function Button({ kind = "plain", small, busy, children, disabled, type = "button", ...p }: BtnProps) {
  return <button {...p} type={type} disabled={disabled || busy} aria-busy={busy} className={`btn btn-${kind} ${small ? "btn-sm" : ""} ${p.className ?? ""}`}>{busy && <LoaderCircle size={18} className="spin" aria-hidden />}{children}</button>;
}
export function IconButton({ label, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" {...p} className="icon-btn" aria-label={label} title={label}>{children}</button>;
}

type FieldProps = { label: ReactNode; hint?: ReactNode; error?: string | null; children: (a: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) => ReactNode };
export function Field({ label, hint, error, children }: FieldProps) {
  const id = useId();
  const d = error ? `${id}-e` : hint ? `${id}-h` : undefined;
  return <div className="field"><label htmlFor={id}>{label}</label>{children({ id, "aria-describedby": d, "aria-invalid": error ? true : undefined })}
    {error ? <span className="err" id={`${id}-e`} role="alert">{error}</span> : hint && <span className="hint" id={`${id}-h`}>{hint}</span>}</div>;
}
export function TextField({ label, hint, error, ...p }: ComponentProps<"input"> & { label: ReactNode; hint?: ReactNode; error?: string | null }) {
  const ltr = ["email", "tel", "password", "url"].includes(p.type ?? "");
  return <Field label={label} hint={hint} error={error}>{(a) => <input className="input" dir={ltr ? "ltr" : "auto"} {...a} {...p} />}</Field>;
}
export function SelectField({ label, hint, error, children, ...p }: ComponentProps<"select"> & { label: ReactNode; hint?: ReactNode; error?: string | null }) {
  return <Field label={label} hint={hint} error={error}>{(a) => <select className="select" {...a} {...p}>{children}</select>}</Field>;
}

export const Badge = ({ tone = "", children }: { tone?: string; children: ReactNode }) => <span className={`badge ${tone}`}>{children}</span>;
const ICON = { info: Info, warn: TriangleAlert, bad: CircleAlert, good: CircleCheck };
export function Note({ tone = "info", children }: { tone?: keyof typeof ICON; children: ReactNode }) {
  const I = ICON[tone];
  return <div className={`note ${tone}`} role={tone === "bad" ? "alert" : undefined}><I size={20} aria-hidden /><div className="grow">{children}</div></div>;
}
export const Empty = ({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) =>
  <div className="empty">{icon}<h2>{title}</h2>{children && <p>{children}</p>}{action}</div>;
export const Skeleton = ({ h = 160 }: { h?: number }) => <div className="skel" style={{ height: h }} aria-hidden />;
export function LoadError({ error, retry }: { error: unknown; retry: () => void }) {
  const i = useI18n();
  return <Note tone="bad"><div className="row between"><span>{errorText(i, error)}</span><Button small onClick={retry}>{i.L("إعادة المحاولة", "Try again")}</Button></div></Note>;
}
export function PageHead({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return <header className="page-head"><div className="grow"><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children && <div className="row">{children}</div>}</header>;
}
export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; label: string }) {
  const pill = useId();
  return <div className="seg" role="group" aria-label={label}>{options.map((o) => <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.value === value && <motion.i layoutId={pill} transition={{ type: "spring", stiffness: 420, damping: 34 }} aria-hidden />}<span>{o.label}</span></button>)}</div>;
}
export function Pager({ page, size, total, onPage }: { page: number; size: number; total: number; onPage: (p: number) => void }) {
  const i = useI18n();
  if (total <= size) return null;
  const last = Math.ceil(total / size);
  const [Prev, Next] = i.dir === "rtl" ? [ChevronRight, ChevronLeft] : [ChevronLeft, ChevronRight];
  return <nav className="row between" aria-label={i.L("الصفحات", "Pages")}><span className="muted small num">{i.L(`${i.n((page - 1) * size + 1)} إلى ${i.n(Math.min(page * size, total))} من ${i.n(total)}`, `${i.n((page - 1) * size + 1)} to ${i.n(Math.min(page * size, total))} of ${i.n(total)}`)}</span>
    <div className="row"><Button small disabled={page <= 1} onClick={() => onPage(page - 1)}><Prev size={16} aria-hidden />{i.L("السابق", "Previous")}</Button><Button small disabled={page >= last} onClick={() => onPage(page + 1)}>{i.L("التالي", "Next")}<Next size={16} aria-hidden /></Button></div></nav>;
}

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const i = useI18n(), ref = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }} onPointerDown={(e) => { if (e.target === ref.current) onClose(); }}>
    <div className="dlg"><div className="row between nowrap"><h2 id={id}>{title}</h2><IconButton label={i.L("إغلاق", "Close")} onClick={onClose}><X size={20} /></IconButton></div>{children}</div></dialog>;
}
export function Confirm({ title, children, action, bad, onConfirm, onClose, busy }: { title: string; children: ReactNode; action: string; bad?: boolean; onConfirm: () => void; onClose: () => void; busy?: boolean }) {
  const i = useI18n();
  return <Dialog title={title} onClose={onClose}><div>{children}</div><div className="dlg-foot"><Button onClick={onClose}>{i.L("تراجع", "Go back")}</Button><Button kind={bad ? "bad" : "primary"} busy={busy} onClick={onConfirm}>{action}</Button></div></Dialog>;
}

type Toast = { id: number; tone: "good" | "bad"; text: string };
const ToastCtx = createContext<(tone: Toast["tone"], text: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
/** يعرض رسالة مفهومة لأي خطأ متوقع. */
export function useFail() { const i = useI18n(), toast = useToast(); return useCallback((e: unknown) => toast("bad", errorText(i, e)), [i, toast]); }
export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, set] = useState<Toast[]>([]);
  const push = useCallback((tone: Toast["tone"], text: string) => {
    const id = Math.random();
    set((l) => [...l.slice(-2), { id, tone, text }]);
    setTimeout(() => set((l) => l.filter((t) => t.id !== id)), tone === "bad" ? 8000 : 4000);
  }, []);
  return <ToastCtx.Provider value={push}>{children}<div className="toasts" role="status" aria-live="polite"><AnimatePresence>{list.map((t) =>
    <motion.div key={t.id} layout className={`toast ${t.tone}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.2 }}>{t.tone === "good" ? <CircleCheck size={20} aria-hidden /> : <CircleAlert size={20} aria-hidden />}<span>{t.text}</span></motion.div>)}</AnimatePresence></div></ToastCtx.Provider>;
}
