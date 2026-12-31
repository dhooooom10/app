/**
 * The daily training reminder is scheduled as one notification per day rather than one repeating alarm, so that
 * today's can be left out once today's training is done (a repeating alarm cannot skip a day). Each visit to the app
 * schedules the days ahead again; someone who has not opened the app for REMINDER_DAYS_AHEAD days stops getting it.
 */
export const REMINDER_DAYS_AHEAD = 30;

/** The next reminder times at hour:minute, local time. Today is left out when its training is done or the time has passed. */
export function trainingReminderTimes(now: Date, hour: number, minute: number, doneToday: boolean, days = REMINDER_DAYS_AHEAD): Date[] {
  const times: Date[] = [];
  for (let i = 0; i < days; i++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hour, minute, 0, 0);
    if (i === 0 && (doneToday || at.getTime() <= now.getTime())) continue;
    times.push(at);
  }
  return times;
}
