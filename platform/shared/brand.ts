/** الاسم كاملاً «رَسِل واتساب»، أو «رَسِل» وحدها إذا كانت القيمة false. يغيّر الشعار والعناوين والبريد وصفحة التطبيق معاً. */
export const WITH_WHATSAPP = true;
export const BRAND = WITH_WHATSAPP ? { ar: "رَسِل واتساب", en: "RASEL WhatsApp" } : { ar: "رَسِل", en: "RASEL" };
export const brandName = (locale: string) => (locale === "en" ? BRAND.en : BRAND.ar);
