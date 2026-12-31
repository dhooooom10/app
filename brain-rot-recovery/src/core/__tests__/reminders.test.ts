import { REMINDER_DAYS_AHEAD, trainingReminderTimes } from '../reminders';

const at = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()];

describe('daily training reminder times (READINESS note 17)', () => {
  const morning = new Date(2027, 0, 10, 9, 30);

  it('schedules today and the days ahead at the chosen local time while today is not done', () => {
    const times = trainingReminderTimes(morning, 19, 0, false);
    expect(times).toHaveLength(REMINDER_DAYS_AHEAD);
    expect(at(times[0])).toEqual([2027, 1, 10, 19, 0]);
    expect(at(times[1])).toEqual([2027, 1, 11, 19, 0]);
  });

  it("leaves today out once today's training is done, and keeps tomorrow", () => {
    const times = trainingReminderTimes(morning, 19, 0, true);
    expect(times).toHaveLength(REMINDER_DAYS_AHEAD - 1);
    expect(at(times[0])).toEqual([2027, 1, 11, 19, 0]);
  });

  it("leaves today out when today's time has already passed", () => {
    const evening = new Date(2027, 0, 10, 20, 0);
    expect(at(trainingReminderTimes(evening, 19, 0, false)[0])).toEqual([2027, 1, 11, 19, 0]);
  });

  it('crosses month and year ends', () => {
    const times = trainingReminderTimes(new Date(2026, 11, 31, 8, 0), 7, 45, true, 3);
    expect(times.map(at)).toEqual([
      [2027, 1, 1, 7, 45],
      [2027, 1, 2, 7, 45],
    ]);
  });
});
