import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** الحركة مع الفأرة لمن يستخدم فأرة ولم يطلب تقليل الحركة. اللمس لا مؤشر له يتبعه. */
const fine = () => matchMedia("(hover: hover) and (pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const LIT = ".lit, .panel, .msg-card, .plans article";

const PRESS = ".btn, .icon-btn, .tabs-bottom a, .rail nav a, .sc-tabs button";

/**
 * مستمع واحد للمنصة كلها:
 * - ضوء تحت المؤشر على البطاقات (styles.css).
 * - الأزرار تنجذب قليلاً نحو الفأرة.
 * - كل زر يُضغط تنتشر منه موجة من موضع الضغط، بالفأرة واللمس.
 */
export function usePointerLight() {
  useEffect(() => {
    let frame = 0, last: PointerEvent | null = null, pulled: HTMLElement | null = null;
    const free = () => { if (pulled) pulled.style.translate = ""; pulled = null; };
    const paint = () => {
      frame = 0;
      const on = last!.target as Element | null, btn = on?.closest?.<HTMLElement>(".btn:not([disabled])") ?? null;
      if (btn !== pulled) free();
      if (btn) {
        pulled = btn; const r = btn.getBoundingClientRect(), part = (v: number) => Math.max(-1, Math.min(1, v));
        btn.style.translate = `${(part((last!.clientX - r.left - r.width / 2) / (r.width / 2)) * 4).toFixed(1)}px ${(part((last!.clientY - r.top - r.height / 2) / (r.height / 2)) * 3).toFixed(1)}px`;
      }
      const el = on?.closest?.<HTMLElement>(LIT);
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${Math.round(last!.clientX - r.left)}px`); el.style.setProperty("--my", `${Math.round(last!.clientY - r.top)}px`);
    };
    const move = (e: PointerEvent) => { if (e.pointerType === "touch" || !fine()) return; last = e; frame ||= requestAnimationFrame(paint); };
    const press = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.<HTMLElement>(PRESS);
      if (!el || calm() || (el as HTMLButtonElement).disabled) return;
      const r = el.getBoundingClientRect(); el.style.setProperty("--px", `${e.clientX - r.left}px`); el.style.setProperty("--py", `${e.clientY - r.top}px`);
      el.animate([{ opacity: 0.28, scale: 0 }, { opacity: 0, scale: 1 }], { duration: 520, easing: "ease-out", pseudoElement: "::after" });
    };
    addEventListener("pointermove", move, { passive: true }); addEventListener("pointerdown", press, { passive: true }); document.documentElement.addEventListener("pointerleave", free);
    return () => { removeEventListener("pointermove", move); removeEventListener("pointerdown", press); document.documentElement.removeEventListener("pointerleave", free); cancelAnimationFrame(frame); free(); };
  }, []);
}

/** لوح يميل قليلاً نحو المؤشر أو الإصبع أينما كان داخل القسم المحيط به. */
export function Tilt({ children, max = 5 }: { children: ReactNode; max?: number }) {
  const ref = useRef<HTMLDivElement>(null), still = useReducedMotion(), x = useMotionValue(0), y = useMotionValue(0);
  const spring = { stiffness: 120, damping: 20, mass: 0.6 }, rotateX = useSpring(x, spring), rotateY = useSpring(y, spring);
  useEffect(() => {
    const area = ref.current?.closest("section");
    if (still || !area) return;
    const move = (e: PointerEvent) => {
      const r = ref.current!.getBoundingClientRect(), part = (v: number) => Math.max(-1, Math.min(1, v));
      y.set(part((e.clientX - (r.left + r.width / 2)) / r.width) * max); x.set(part((r.top + r.height / 2 - e.clientY) / r.height) * max);
    };
    const leave = () => { x.set(0); y.set(0); };
    area.addEventListener("pointermove", move, { passive: true }); area.addEventListener("pointerdown", move, { passive: true }); area.addEventListener("pointerleave", leave);
    return () => { area.removeEventListener("pointermove", move); area.removeEventListener("pointerdown", move); area.removeEventListener("pointerleave", leave); leave(); };
  }, [still, max]);
  return <div className="tilt" ref={ref}><motion.div className="tilt-in" style={{ rotateX, rotateY, transformPerspective: 1100 }}>{children}</motion.div></div>;
}

/**
 * خلفية هادئة: ضوء واحد خافت يتبع الفأرة أو الإصبع، ولا شيء يتكرر خلف النص.
 * الضغط على مساحة فارغة يترك علامة «أُرسلت» تصير «قُرئت» ثم تختفي.
 */
export function Glow({ dark }: { dark?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), still = useReducedMotion(), [on, setOn] = useState(false), [marks, setMarks] = useState<{ id: number; x: number; y: number }[]>([]);
  const mx = useMotionValue(0), my = useMotionValue(0), spring = { stiffness: 90, damping: 22, mass: 0.7 }, x = useSpring(mx, spring), y = useSpring(my, spring);
  useEffect(() => {
    const area = ref.current?.parentElement;
    if (!area || still) return;
    let here = false, id = 0;
    const to = (e: PointerEvent) => { const r = ref.current!.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; if (!here) { here = true; x.jump(px); y.jump(py); setOn(true); } mx.set(px); my.set(py); return [px, py] as const; };
    const move = (e: PointerEvent) => { to(e); }, leave = () => { here = false; setOn(false); };
    const tap = (e: MouseEvent) => {
      if ((e.target as Element).closest("a, button, input, label, select, .scene, .bubble") || getSelection()?.toString()) return;
      const r = ref.current!.getBoundingClientRect(), k = ++id; setMarks((m) => [...m.slice(-3), { id: k, x: e.clientX - r.left, y: e.clientY - r.top }]);
    };
    area.addEventListener("pointermove", move, { passive: true }); area.addEventListener("pointerdown", move, { passive: true }); area.addEventListener("pointerleave", leave); area.addEventListener("click", tap);
    return () => { area.removeEventListener("pointermove", move); area.removeEventListener("pointerdown", move); area.removeEventListener("pointerleave", leave); area.removeEventListener("click", tap); };
  }, [still, mx, my, x, y]);
  return <div className={`glow ${dark ? "dark" : ""}`} ref={ref} aria-hidden><motion.i style={{ x, y }} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: 0.45 }} />
    {marks.map((m) => <svg key={m.id} className="mark" style={{ left: m.x, top: m.y }} width="44" height="30" viewBox="-8 -8 22 15" onAnimationEnd={(e) => e.target === e.currentTarget && setMarks((all) => all.filter((o) => o.id !== m.id))}><path d="M-5 0.5 L-1.5 4 L5 -4" /><path d="M0.5 2 L2.5 4 L9 -4" /></svg>)}</div>;
}

/** رسم توضيحي يعيد نفسه حين يُضغط، باللمس أو بالفأرة. زينة فقط: محتواه ظاهر دائماً. */
export function Play({ children }: { children: (round: number) => ReactNode }) {
  const [round, setRound] = useState(0), ref = useRef<HTMLDivElement>(null);
  return <div className="play" ref={ref} onClick={() => { setRound((k) => k + 1); if (calm()) return; ref.current!.animate([{ scale: 1 }, { scale: 0.97 }, { scale: 1.015 }, { scale: 1 }], { duration: 420, easing: "ease-out" }); }}>{children(round)}</div>;
}
