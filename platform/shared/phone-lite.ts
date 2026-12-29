/** تنسيق للعرض فقط، دون تحميل بيانات أرقام العالم في كل صفحة. */
export function formatPhone(e164: string): string {
  if (!e164) return "—";
  const m = /^(966)(\d{2})(\d{3})(\d{4})$/.exec(e164);
  return m ? `+${m[1]} ${m[2]} ${m[3]} ${m[4]}` : "+" + e164;
}
