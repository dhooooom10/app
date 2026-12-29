import fs from 'fs';
import path from 'path';

import { cloudConfig } from '@/features/cloud/supabase';

import { policyParagraphs, privacyPolicy, PRIVACY_UPDATED, type PolicySection } from '../privacy';

/**
 * docs/privacy-policy.md is the public policy for the store listing. It is rendered from the
 * same text the app shows, for the store builds (no account sync; the free version with ads and
 * purchases, EXPO_PUBLIC_PREMIUM_ENABLED=true in every eas.json profile), so the two never drift.
 * To regenerate after editing src/content/privacy.ts: WRITE_PRIVACY_DOC=1 npx jest privacy-doc
 */
const DOC = path.join(__dirname, '../../../docs/privacy-policy.md');

function render(sections: PolicySection[]): string {
  return policyParagraphs(sections, { cloud: false, monetized: true })
    .map((s) => [`### ${s.heading}`, ...s.paragraphs].join('\n\n'))
    .join('\n\n');
}

export function policyMarkdown(): string {
  return `# Privacy Policy, MIND RESET / سياسة الخصوصية، MIND RESET

> Applies to MIND RESET 1.0 (no account, no sync; free with non-personalized ads, full version by purchase). Rendered from \`src/content/privacy.ts\`, the text shown in the app. Last updated: ${PRIVACY_UPDATED}.

## English

${render(privacyPolicy.en)}

---

<div dir="rtl">

## العربية

${render(privacyPolicy.ar)}

</div>
`;
}

describe('public privacy policy', () => {
  if (process.env.WRITE_PRIVACY_DOC) fs.writeFileSync(DOC, policyMarkdown());

  it('matches what the app shows in the store builds', () => {
    expect(cloudConfig()).toBeNull();
    expect(fs.readFileSync(DOC, 'utf8')).toBe(policyMarkdown());
  });

  it('describes no account, no sync and no server of ours', () => {
    const doc = fs.readFileSync(DOC, 'utf8');
    expect(doc).not.toMatch(/Supabase|sign in|Account & sync|cloud database|تسجيل الدخول|السحابية/i);
    expect(doc).toMatch(/There is no account and no server/);
    expect(doc).toMatch(/لا حساب ولا خادم/);
  });

  it('describes the ads and purchases the store builds have, and claims no ad-free app', () => {
    const doc = fs.readFileSync(DOC, 'utf8');
    expect(doc).toMatch(/non-personalized ads from Google AdMob/);
    expect(doc).toMatch(/consent form/);
    expect(doc).toMatch(/we never receive your card or payment details/);
    expect(doc).toMatch(/إعلانات غير مخصصة من Google AdMob/);
    expect(doc).not.toMatch(/There are no ads|لا توجد إعلانات/);
  });
});
