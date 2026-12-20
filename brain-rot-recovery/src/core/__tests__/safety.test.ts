import { mentionsCrisis, normalizeForMatch } from '../safety';

describe('gentle support check', () => {
  it('normalises Arabic letter forms and diacritics', () => {
    expect(normalizeForMatch('أُريدُ أنْ أموتَ')).toBe('اريد ان اموت');
    expect(normalizeForMatch('  Hurt   Myself ')).toBe('hurt myself');
  });

  it.each(['أريد أن أموت', 'افكر في الانتحار', 'I want to die', 'thinking about SUICIDE', 'إيذاء النفس'])('notices "%s"', (text) => {
    expect(mentionsCrisis(text)).toBe(true);
  });

  it.each(['', 'Sara', 'سارة', 'Mohammed', 'أمل', 'Dieter', 'Hope', 'نفسي طويل'])('stays quiet for "%s"', (text) => {
    expect(mentionsCrisis(text)).toBe(false);
  });
});
