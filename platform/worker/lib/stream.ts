/** يحيط مجرى معلوم الطول ببداية ونهاية دون قراءته في الذاكرة: النسخ يجري في بيئة التشغيل لا في شيفرتنا. */
export function around(head: string | Uint8Array, file: ReadableStream, size: number, tail = ""): ReadableStream {
  const enc = new TextEncoder(), a = typeof head === "string" ? enc.encode(head) : head, z = enc.encode(tail);
  const { readable, writable } = new FixedLengthStream(a.byteLength + size + z.byteLength);
  (async () => {
    const put = async (b: Uint8Array) => { if (b.byteLength) { const w = writable.getWriter(); await w.write(b); w.releaseLock(); } };
    await put(a);
    await file.pipeTo(writable, { preventClose: true });
    await put(z);
    await writable.close();
  })().catch((e) => writable.abort(e).catch(() => {}));
  return readable;
}
