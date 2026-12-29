import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Locale = "ar" | "en";
type Forms = [zero: string, one: string, two: string, few: string, many: string, other: string];

function make(locale: Locale) {
  const tag = locale === "ar" ? "ar-SA-u-nu-latn-ca-gregory" : "en-GB";
  const nf = new Intl.NumberFormat(tag), pr = new Intl.PluralRules("ar");
  const n = (v: number) => nf.format(v);
  return {
    locale, dir: locale === "ar" ? "rtl" : "ltr",
    L: (ar: string, en: string) => (locale === "ar" ? ar : en),
    n,
    pct: (a: number, b: number) => (b ? `${n(Math.round((a / b) * 100))}%` : "—"),
    /** عدد مع معدوده بالصيغة العربية الصحيحة. # يُستبدل بالعدد. */
    count: (v: number, ar: Forms, en: [one: string, other: string]) =>
      (locale === "ar" ? ar[["zero", "one", "two", "few", "many", "other"].indexOf(pr.select(v))]! : en[v === 1 ? 0 : 1]!).replace("#", n(v)),
    date: (t: number, o: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" }) => new Intl.DateTimeFormat(tag, o).format(t),
    day: (iso: string, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) => new Intl.DateTimeFormat(tag, { ...o, timeZone: "UTC" }).format(Date.parse(iso)),
  };
}
export type I18n = ReturnType<typeof make> & { setLocale: (l: Locale) => void };
const Ctx = createContext<I18n>(null!);
export const useI18n = () => useContext(Ctx);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(() => (localStorage.getItem("locale") === "en" ? "en" : "ar"));
  const v = useMemo(() => ({ ...make(locale), setLocale }), [locale]);
  useEffect(() => {
    localStorage.setItem("locale", locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = v.dir;
  }, [locale, v.dir]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}

export const recipients = (i: I18n, v: number) => i.count(v, ["لا مستلمين", "مستلم واحد", "مستلمان", "# مستلمين", "# مستلماً", "# مستلم"], ["# recipient", "# recipients"]);
export const contactsN = (i: I18n, v: number) => i.count(v, ["لا جهات اتصال", "جهة اتصال واحدة", "جهتا اتصال", "# جهات اتصال", "# جهة اتصال", "# جهة اتصال"], ["# contact", "# contacts"]);
