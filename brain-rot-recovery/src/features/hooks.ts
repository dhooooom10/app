import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { toLocalDate } from '@/core/dates';
import type { Derived } from '@/core/progress';
import { selectDerived, useApp } from '@/state/store';

/** Today's local date; updates when the app returns to the foreground and once a minute. */
export function useToday(): string {
  const [day, setDay] = useState(() => toLocalDate(Date.now()));
  useEffect(() => {
    const check = () => setDay(toLocalDate(Date.now()));
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') check();
    });
    const id = setInterval(check, 60_000);
    return () => {
      sub.remove();
      clearInterval(id);
    };
  }, []);
  return day;
}

/** Progress derived from stored results (memoised in the store). */
export function useDerived(day: string): Derived {
  return useApp((s) => selectDerived(s, day));
}
