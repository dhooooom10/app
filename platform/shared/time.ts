/** إزاحة المنطقة الزمنية بالمللي ثانية في لحظة معينة. */
export function tzOffset(tz: string, at: number) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
  }).formatToParts(at).map((x) => [x.type, Number(x.value)]));
  return Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!, p.second!) - Math.floor(at / 1000) * 1000;
}
/** "2026-01-05T09:30" في منطقة زمنية معينة → لحظة UTC، والعكس. */
export function localToUtc(local: string, tz: string): number {
  const wall = Date.parse(local + ":00Z");
  const guess = wall - tzOffset(tz, wall);
  return wall - tzOffset(tz, guess); // تمريرة ثانية تصحح أيام تغيير التوقيت الصيفي
}
export const utcToLocal = (at: number, tz: string) => new Date(at + tzOffset(tz, at)).toISOString().slice(0, 16);
