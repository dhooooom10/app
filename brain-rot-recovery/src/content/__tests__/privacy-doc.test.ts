import fs from 'fs';
import path from 'path';

import { cloudConfig } from '@/features/cloud/supabase';

import { privacyPolicy, PRIVACY_UPDATED, type PolicySection } from '../privacy';

/**
 * docs/privacy-policy.md is the public policy for the store listing. It is rendered from the
 * same text the app shows, for a build without account sync (1.0), so the two never drift.
 * To regenerate after editing src/content/privacy.ts: WRITE_PRIVACY_DOC=1 npx jest privacy-doc
 */
const DOC = path.join(__dirname, '../../../docs/privacy-policy.md');

function render(sections: PolicySection[]): string {
  return sections
    .filter((s) => !s.cloud)
    .map((s) => [`### ${s.heading}`, ...s.body, ...(s.localBody ?? [])].join('\n\n'))
    .join('\n\n');
}

export function policyMarkdown(): string {
  return `# Privacy Policy, MIND RESET / سياسة الخصوصية، MIND RESET

> Applies to MIND RESET 1.0 (no account, no sync). Rendered from \`src/content/privacy.ts\`, the text shown in the app. Last updated: ${PRIVACY_UPDATED}.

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

  it('matches what the app shows in a build without account sync', () => {
    expect(cloudConfig()).toBeNull();
    expect(fs.readFileSync(DOC, 'utf8')).toBe(policyMarkdown());
  });

  it('describes no account, no sync and no server of ours', () => {
    const doc = fs.readFileSync(DOC, 'utf8');
    expect(doc).not.toMatch(/Supabase|sign in|Account & sync|cloud database|تسجيل الدخول|السحابية/i);
    expect(doc).toMatch(/There is no account and no server/);
    expect(doc).toMatch(/لا حساب ولا خادم/);
  });
});
