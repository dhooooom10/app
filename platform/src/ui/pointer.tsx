import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";

/** الحركة مع الفأرة لمن يستخدم فأرة ولم يطلب تقليل الحركة. اللمس لا مؤشر له يتبعه. */
const fine = () => matchMedia("(hover: hover) and (pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches;
const LIT = ".lit, .panel, .msg-card, .plans article";

/** مستمع واحد للمنصة كلها: يضع موضع المؤشر على البطاقة التي تحته، والضوء نفسه في styles.css. */
export function usePointerLight() {
  useEffect(() => {
    let frame = 0, last: PointerEvent | null = null;
    const paint = () => {
      frame = 0;
      const el = (last!.target as Element | null)?.closest?.<HTMLElement>(LIT);
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${Math.round(last!.clientX - r.left)}px`); el.style.setProperty("--my", `${Math.round(last!.clientY - r.top)}px`);
    };
    const move = (e: PointerEvent) => { if (e.pointerType === "touch" || !fine()) return; last = e; frame ||= requestAnimationFrame(paint); };
    addEventListener("pointermove", move, { passive: true });
    return () => { removeEventListener("pointermove", move); cancelAnimationFrame(frame); };
  }, []);
}

/** لوح يميل قليلاً نحو المؤشر أينما كان داخل القسم المحيط به. */
export function Tilt({ children, max = 5 }: { children: ReactNode; max?: number }) {
  const ref = useRef<HTMLDivElement>(null), still = useReducedMotion(), x = useMotionValue(0), y = useMotionValue(0);
  const spring = { stiffness: 120, damping: 20, mass: 0.6 }, rotateX = useSpring(x, spring), rotateY = useSpring(y, spring);
  useEffect(() => {
    const area = ref.current?.closest("section");
    if (still || !area) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch" || !fine()) return;
      const r = ref.current!.getBoundingClientRect(), part = (v: number) => Math.max(-1, Math.min(1, v));
      y.set(part((e.clientX - (r.left + r.width / 2)) / r.width) * max); x.set(part((r.top + r.height / 2 - e.clientY) / r.height) * max);
    };
    const leave = () => { x.set(0); y.set(0); };
    area.addEventListener("pointermove", move, { passive: true }); area.addEventListener("pointerleave", leave);
    return () => { area.removeEventListener("pointermove", move); area.removeEventListener("pointerleave", leave); leave(); };
  }, [still, max]);
  return <div className="tilt" ref={ref}><motion.div className="tilt-in" style={{ rotateX, rotateY, transformPerspective: 1100 }}>{children}</motion.div></div>;
}

/**
 * حقل من علامات «أُرسلت»: حيث يمر المؤشر تصير علامتين خضراوين «قُرئت» ثم تهدأ.
 * تعبر موجة واحدة عند الفتح. يتوقف الرسم تماماً حين يسكن كل شيء.
 */
export function Ticks({ dark }: { dark?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, area = c.parentElement!, g = c.getContext("2d")!, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const GAP = 42, REACH = 130, one = new Path2D("M-5 0.5 L-1.5 4 L5 -4"), two = new Path2D("M0.5 2 L2.5 4 L9 -4"), rtl = document.documentElement.dir === "rtl";
    let w = 0, h = 0, cols = 0, heat = new Float32Array(0), frame = 0, wave = still ? Infinity : 0, began = 0, seen = true;
    let goal: { x: number; y: number } | null = null; const at = { x: -999, y: -999 };
    const draw = (now: number) => {
      frame = 0; began ||= now;
      // الموجة: 1.1 ثانية من بداية السطر إلى نهايته
      wave = wave === Infinity ? wave : (now - began) / 1100; if (wave > 1.15) wave = Infinity;
      if (goal) { at.x += (goal.x - at.x) * 0.22; at.y += (goal.y - at.y) * 0.22; }
      let busy = wave !== Infinity || (!!goal && Math.hypot(goal.x - at.x, goal.y - at.y) > 0.5);
      g.clearRect(0, 0, w, h); g.lineCap = g.lineJoin = "round"; g.lineWidth = 1.6;
      for (let k = 0; k < heat.length; k++) {
        const col = k % cols, row = Math.floor(k / cols), x = (col + (row % 2 ? 1 : 0.5)) * GAP, y = (row + 0.5) * GAP;
        let to = goal ? Math.max(0, 1 - Math.hypot(x - at.x, y - at.y) / REACH) : 0;
        if (wave !== Infinity) { const p = (rtl ? w - x : x) / w; to = Math.max(to, 0.75 * Math.max(0, 1 - Math.abs(p - wave * 1.1) / 0.1)); }
        const was = heat[k]!, v = was + (to - was) * (to > was ? 0.25 : 0.045); heat[k] = v < 0.01 && !to ? 0 : v;
        if (Math.abs(v - to) > 0.01) busy = true;
        g.save(); g.translate(x, y);
        g.strokeStyle = dark ? "#ffffff" : "#13211c"; g.globalAlpha = (dark ? 0.1 : 0.085) * (1 - v); g.stroke(one);
        if (v > 0.01) { g.scale(1 + v * 0.25, 1 + v * 0.25); g.strokeStyle = dark ? "#2fc48d" : "#2bb583"; g.globalAlpha = v * 0.85; g.stroke(one); g.stroke(two); }
        g.restore();
      }
      if (busy && seen) frame = requestAnimationFrame(draw);
    };
    const wake = () => { if (seen) frame ||= requestAnimationFrame(draw); };
    const size = new ResizeObserver(() => {
      const r = area.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); w = r.width; h = r.height;
      c.width = Math.round(w * d); c.height = Math.round(h * d); g.setTransform(d, 0, 0, d, 0, 0);
      cols = Math.ceil(w / GAP); heat = new Float32Array(cols * Math.ceil(h / GAP)); wake();
    });
    const view = new IntersectionObserver(([e]) => { seen = e!.isIntersecting; wake(); });
    const move = (e: PointerEvent) => { if (e.pointerType === "touch" || !fine()) return; const r = c.getBoundingClientRect(), first = !goal; goal = { x: e.clientX - r.left, y: e.clientY - r.top }; if (first) Object.assign(at, goal); wake(); };
    const leave = () => { goal = null; wake(); };
    size.observe(area); view.observe(area); area.addEventListener("pointermove", move, { passive: true }); area.addEventListener("pointerleave", leave);
    return () => { size.disconnect(); view.disconnect(); cancelAnimationFrame(frame); area.removeEventListener("pointermove", move); area.removeEventListener("pointerleave", leave); };
  }, [dark]);
  return <canvas className="ticks" ref={ref} aria-hidden />;
}
