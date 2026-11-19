// test the statistics helpers (dates are built in local time, like the app uses them)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration, sumSeconds, sessionsOnDay, isWeekendDay, dayStreak, weekSeconds, timeBySubject, lateNightCount, longestSeconds } from '../src/lib/stats.js';

const at = (day, hour = 10) => new Date(2026, 10, day, hour).toISOString(); // November 2026, local time
const session = (day, minutes = 30, subject = 'Thesis', hour = 10) => ({ subject, seconds: minutes * 60, endedAt: at(day, hour) });

test('formatDuration shows minutes, or hours and minutes', () => {
  assert.equal(formatDuration(1500), '25m');
  assert.equal(formatDuration(5100), '1h 25m');
  assert.equal(formatDuration(3600), '1h 00m');
});

test('sumSeconds and longestSeconds', () => {
  const list = [session(16, 10), session(16, 50)];
  assert.equal(sumSeconds(list), 3600);
  assert.equal(longestSeconds(list), 3000);
  assert.equal(longestSeconds([]), 0);
});

test('sessionsOnDay keeps only that calendar day', () => {
  const list = [session(15, 30, 'A', 23), session(16, 30, 'B', 0), session(16, 30, 'C', 23)];
  assert.deepEqual(sessionsOnDay(list, new Date(2026, 10, 16)).map(s => s.subject), ['B', 'C']);
});

test('isWeekendDay', () => {
  assert.equal(isWeekendDay(new Date(2026, 10, 14)), true); // Saturday
  assert.equal(isWeekendDay(new Date(2026, 10, 16)), false); // Monday
});

test('dayStreak skips a free weekend and counts a studied one', () => {
  const monday = new Date(2026, 10, 16, 18);
  assert.equal(dayStreak([session(12), session(13), session(16)], monday), 3); // Thu, Fri, Mon
  assert.equal(dayStreak([session(13), session(14), session(16)], monday), 3); // Fri, Sat, Mon
  assert.equal(dayStreak([session(11), session(13), session(16)], monday), 2); // Thursday missed
  assert.equal(dayStreak([], monday), 0);
});

test('weekSeconds gives seven days, Monday first', () => {
  const wednesday = new Date(2026, 10, 18, 12);
  const week = weekSeconds([session(16, 25), session(18, 50), session(9, 99)], wednesday);
  assert.deepEqual(week, [1500, 0, 3000, 0, 0, 0, 0]);
});

test('timeBySubject sorts the largest first, percentages against the largest', () => {
  const result = timeBySubject([session(16, 30, 'Math'), session(16, 30, 'Thesis'), session(17, 30, 'Math')]);
  assert.deepEqual(
    result.map(r => [r.subject, r.percentage]),
    [
      ['Math', 100],
      ['Thesis', 50],
    ],
  );
});

test('timeBySubject lists the subjects without time too, after the others', () => {
  const result = timeBySubject([session(16, 30, 'Math')], ['Physics', 'Math']);
  assert.deepEqual(result.map(r => [r.subject, r.seconds]), [['Math', 1800], ['Physics', 0]]);
});

test('lateNightCount counts this week\'s sessions between 23:00 and 04:00', () => {
  const now = new Date(2026, 10, 19, 12); // Thursday
  const list = [session(16, 30, 'A', 23), session(17, 30, 'B', 3), session(18, 30, 'C', 12), session(9, 30, 'D', 23)];
  assert.equal(lateNightCount(list, now), 2);
});
