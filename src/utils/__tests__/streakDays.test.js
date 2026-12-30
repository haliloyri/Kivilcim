import { longestStreakFromDays, shiftDay, streakFromDays, toLocalDay } from '../localDate';

test('a daylight-saving change does not break the streak', () => {
  const autumn = ['2026-10-23', '2026-10-24', '2026-10-25', '2026-10-26', '2026-10-27'];
  const spring = ['2026-03-27', '2026-03-28', '2026-03-29', '2026-03-30'];
  expect(streakFromDays(autumn, '2026-10-27')).toBe(5);
  expect(longestStreakFromDays(autumn)).toBe(5);
  expect(streakFromDays(spring, '2026-03-30')).toBe(4);
});

test('the streak lives until the end of the next day and stops at a gap', () => {
  const days = ['2026-12-28', '2026-12-29', '2026-12-26', '2026-12-29'];
  expect(streakFromDays(days, '2026-12-29')).toBe(2);
  expect(streakFromDays(days, '2026-12-30')).toBe(2);
  expect(streakFromDays(days, '2026-12-31')).toBe(0);
  expect(longestStreakFromDays(days)).toBe(2);
  expect(streakFromDays([], '2026-12-30')).toBe(0);
  expect(longestStreakFromDays([])).toBe(0);
});

test('days move by the calendar across months and years', () => {
  expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
  expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28');
});

test('a read after midnight in Istanbul belongs to the new local day', () => {
  expect(toLocalDay('2026-12-29T22:30:00Z', { timeZone: 'Europe/Istanbul' })).toBe('2026-12-30');
});
