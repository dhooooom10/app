/** One gentle name for the starting check-in in Arabic, as English says "check-in" everywhere. */
describe('Arabic wording', () => {
  const ar = JSON.stringify(require('../ar').ar);

  it('calls the starting check-in «جولة البداية», never a test or an assessment', () => {
    expect(ar).not.toMatch(/(اختبار|تقييم)\s*(ال)?بداية/);
    expect(ar).not.toMatch(/ابدأ الاختبار/);
    expect(ar.match(/جولة البداية/g)?.length).toBeGreaterThanOrEqual(6);
  });
});

/** One way of writing the accusative ending across the app and every game: «مجدداً، أبداً، واحداً». */
describe('Arabic spelling', () => {
  const fs = require('fs') as typeof import('fs');
  const path = require('path') as typeof import('path');
  const root = path.join(__dirname, '..', '..');
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(ts|tsx)$/.test(e.name) && !/\.test\.tsx?$/.test(e.name)) files.push(p);
    }
  };
  walk(root);

  it('puts the tanween after the alif, never before it', () => {
    const off = files.filter((f) => fs.readFileSync(f, 'utf8').includes('\u064b\u0627')).map((f) => path.relative(root, f));
    expect(off).toEqual([]);
  });

  it('writes «واحداً تلو الآخر» with its tanween', () => {
    const off = files.filter((f) => /واحدا تلو/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(root, f));
    expect(off).toEqual([]);
  });
});
