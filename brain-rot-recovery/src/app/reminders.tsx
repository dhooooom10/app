import { RemindersCard } from '@/features/RemindersCard';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Header, Screen } from '@/ui';

/** Settings > Notifications: the reminders on their own screen, with Back to Settings. */
export default function RemindersScreen() {
  const { t } = useT();
  const { c } = useTheme();
  return (
    <Screen header={<Header title={t('wellness.remindersTitle')} />} bg={c.wellnessBg} testID="screen-reminders">
      <RemindersCard />
    </Screen>
  );
}
