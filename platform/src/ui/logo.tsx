import { brandName, WITH_WHATSAPP } from "../../shared/brand";
import { useI18n } from "../lib/i18n";
import { AR, BUBBLE, EN, RA } from "./logo-paths";

/** الرمز: حرف الراء مسار انطلاق يحمل فقاعة محادثة. */
export function Mark({ size = 28, dark, className }: { size?: number; dark?: boolean; className?: string }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden><path fill={dark ? "#fff" : "var(--brand)"} d={RA} /><path className="mark-bubble" fill="var(--mint)" d={BUBBLE} /></svg>;
}
export function Logo({ size = 28, dark }: { size?: number; dark?: boolean }) {
  const { locale } = useI18n(), ar = locale === "ar", w = ar ? AR : EN, k = WITH_WHATSAPP ? w : w.solo, h = size * k.height * (ar ? 0.0168 : 0.0138);
  return <span className={`logo ${ar ? "ar" : ""}`} role="img" aria-label={brandName(locale)}><Mark size={size} dark={dark} /><svg height={h} width={h * k.ratio} viewBox={k.box} aria-hidden><path fill="currentColor" d={w.letters} />{WITH_WHATSAPP && <path fill="currentColor" d={w.word} transform={`translate(${w.dx} 0)`} />}{ar && <path fill="var(--mint)" d={AR.marks} />}</svg></span>;
}
