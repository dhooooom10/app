import { motion } from "motion/react";
import { useEffect } from "react";
import { useI18n } from "../lib/i18n";
import { BUBBLE, RA } from "./logo-paths";

/** لحظة الإطلاق: يُرسم مسار الراء ثم تنطلق الفقاعات منه. مرة واحدة ولا تعيق العمل. */
export function Launched({ done }: { done: () => void }) {
  const { L } = useI18n();
  useEffect(() => { history.replaceState({ ...history.state, usr: null }, ""); const t = setTimeout(done, 5000); return () => clearTimeout(t); }, []);
  return <motion.div className="launched" role="status" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
    <svg width="58" height="58" viewBox="0 0 64 64" aria-hidden style={{ overflow: "visible" }}>
      <motion.path d={RA} fill="#fff" initial={{ opacity: 0, x: 10, y: -8 }} animate={{ opacity: 1, x: 0, y: 0 }} transition={{ duration: 0.4, ease: [0.2, 0.7, 0.2, 1] }} />
      {[0, 1, 2].map((k) => <motion.path key={k} d={BUBBLE} fill="var(--mint)" initial={{ opacity: 0, x: 20, y: 22, scale: 0.3 }} animate={k === 2 ? { opacity: 1, x: 0, y: 0, scale: 1 } : { opacity: [0, 1, 0], x: -26 - k * 14, y: -14 - k * 8, scale: 0.7 }} transition={{ duration: k === 2 ? 0.5 : 1, delay: 0.25 + k * 0.22, ease: "easeOut" }} style={{ transformOrigin: "20px 21px" }} />)}
    </svg>
    <div><strong>{L("انطلقت حملتك", "Your campaign is on its way")}</strong><span>{L("تتحدث الأرقام أدناه مع كل إشعار يصلنا من Meta.", "The numbers below update as Meta confirms each message.")}</span></div></motion.div>;
}
