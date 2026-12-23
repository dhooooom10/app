import { RemindersCard } from '@/features/RemindersCard';
import { useT } from '@/i18n';
import { Header, Screen } from '@/ui';

/**
 * Settings > Notifications: the reminders on their own screen, with Back to Settings. It carries the name of the row
 * that opens it and the Settings background, so it reads as part of Settings, not as a jump into Digital Wellness.
 */
export default function RemindersScreen() {
  const { t } = useT();
  return (
    <Screen header={<Header title={t('settings.notifications')} />} testID="screen-reminders">
      <RemindersCard inSettings />
    </Screen>
  );
}
