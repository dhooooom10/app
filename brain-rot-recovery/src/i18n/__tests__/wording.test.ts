/** One gentle name for the starting check-in in Arabic, as English says "check-in" everywhere. */
describe('Arabic wording', () => {
  const ar = JSON.stringify(require('../ar').ar);

  it('calls the starting check-in «جولة البداية», never a test or an assessment', () => {
    expect(ar).not.toMatch(/(اختبار|تقييم)\s*(ال)?بداية/);
    expect(ar).not.toMatch(/ابدأ الاختبار/);
    expect(ar.match(/جولة البداية/g)?.length).toBeGreaterThanOrEqual(6);
  });
});
