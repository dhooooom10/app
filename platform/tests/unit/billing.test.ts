import { describe, expect, it } from "vitest";
import { addPeriod, discountOf, isVatNumber, normalizeCode, payable, unusedCredit, vatInside, zatcaQr } from "../../shared/billing";
import { redact } from "../../worker/lib/redact";

const d = (s: string) => Date.parse(s + "Z");
describe("المدد", () => {
  it("clamps to the end of shorter months and handles leap years", () => {
    expect(addPeriod(d("2027-01-31T10:00:00"), "month")).toBe(d("2027-02-28T10:00:00"));
    expect(addPeriod(d("2028-01-31T10:00:00"), "month")).toBe(d("2028-02-29T10:00:00"));
    expect(addPeriod(d("2026-12-30T23:59:00"), "month")).toBe(d("2027-01-30T23:59:00"));
    expect(addPeriod(d("2028-02-29T00:00:00"), "year")).toBe(d("2029-02-28T00:00:00"));
  });
});
describe("المبالغ", () => {
  it("computes percent and fixed discounts, never above the price", () => {
    expect(discountOf({ kind: "percent", value: 25 }, 14900)).toBe(3725);
    expect(discountOf({ kind: "percent", value: 33 }, 4900)).toBe(1617);
    expect(discountOf({ kind: "fixed", value: 99999 }, 4900)).toBe(4900);
  });
  it("credits unused time proportionally and never negatively", () => {
    const s = { amount: 3000, startsAt: 0, endsAt: 300 };
    expect(unusedCredit(s, 100)).toBe(2000);
    expect(unusedCredit(s, 400)).toBe(0);
    expect(unusedCredit(s, -5)).toBe(3000);
  });
  it("waives amounts the gateway can't charge and rejects credit above the price", () => {
    expect(payable(4900, 4900, 0)).toBe(0);
    expect(payable(4900, 4850, 0)).toBe(0);
    expect(payable(4900, 4800, 0)).toBe(100);
    expect(payable(4900, 0, 9000)).toBeNull();
  });
  it("extracts included VAT", () => { expect(vatInside(11500, 15)).toBe(1500); expect(vatInside(4900, 0)).toBe(0); expect(vatInside(4900, 15)).toBe(639); });
});
describe("الفاتورة", () => {
  it("encodes the five QR fields as TLV with byte lengths", () => {
    const bytes = Uint8Array.from(atob(zatcaQr({ seller: "رَسِل", vatNumber: "310122393500003", issuedAt: d("2026-12-30T08:00:00.123"), total: 11500, vat: 1500 })), (c) => c.charCodeAt(0));
    const out: string[] = [];
    for (let i = 0; i < bytes.length; i += 2 + bytes[i + 1]!) { expect(bytes[i]).toBe(out.length + 1); out.push(new TextDecoder().decode(bytes.slice(i + 2, i + 2 + bytes[i + 1]!))); }
    expect(out).toEqual(["رَسِل", "310122393500003", "2026-12-30T08:00:00Z", "115.00", "15.00"]);
  });
  it("validates VAT numbers and normalizes codes", () => {
    expect(isVatNumber("310122393500003")).toBe(true); expect(isVatNumber("110122393500003")).toBe(false);
    expect(normalizeCode("  eid 25 ")).toBe("EID25");
  });
});
it("hides anything that looks like a phone number in admin logs, keeping error codes", () => {
  expect(redact("(#131026) to +966 55 123 4567 undeliverable, 966551234567")).toBe("(#131026) to ••• undeliverable, •••");
});
