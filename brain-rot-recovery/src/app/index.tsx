import { Redirect } from 'expo-router';

import { useApp } from '@/state/store';

/** Entry: first-run onboarding, otherwise the Today tab. */
export default function Index() {
  const onboarded = useApp((s) => s.profile.onboarded);
  return <Redirect href={onboarded ? '/(tabs)' : '/onboarding'} />;
}
