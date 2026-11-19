// test the fish, feeding and mood rules (the cat's state comes only from these numbers)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fishEarned, unitsTowardFish, minutesLeftForFish, pantryCount, feedsToday, feedStatus, fullness, FEEDS_PER_DAY, FISH_UNITS } from '../src/lib/feeding.js';
import { weekdayHoursBetween, desire, overallMood, moodKeyOf, computeMood } from '../src/lib/mood.js';

const MONDAY = new Date(2026, 10, 16, 12);
const SATURDAY = new Date(2026, 10, 14, 12);
const session = (minutes, endedAt = MONDAY) => ({ subject: 'Thesis', seconds: minutes * 60, endedAt: endedAt.toISOString() });
const hoursLater = (date, hours) => new Date(date.getTime() + hours * 36e5);

test('fish: 25 minutes on a weekday, 15 at the weekend', () => {
  assert.equal(fishEarned([session(25)]), 1);
  assert.equal(fishEarned([session(15, SATURDAY)]), 1);
  assert.equal(fishEarned([session(15), session(10)]), 1);
  assert.equal(fishEarned([session(24)]), 0);
});

test('units saved towards the next fish and the minutes still needed', () => {
  assert.equal(unitsTowardFish([session(10)]), 10 * 60 * 3);
  assert.equal(minutesLeftForFish(0, MONDAY), 25);
  assert.equal(minutesLeftForFish(FISH_UNITS / 2, MONDAY), 13); // 12.5 minutes, rounded up
  assert.equal(minutesLeftForFish(0, SATURDAY), 15);
});

test('pantry = fish earned minus fish fed', () => {
  assert.equal(pantryCount([session(50)], [MONDAY.toISOString()]), 1);
  assert.equal(pantryCount([session(25)], [MONDAY.toISOString(), MONDAY.toISOString()]), 0); // never below zero
});

test('feeding stops at the daily limit and when the pantry is empty', () => {
  const sessions = [session(25 * 10)];
  const fiveToday = Array.from({ length: FEEDS_PER_DAY }, (_, i) => hoursLater(new Date(2026, 10, 16, 0), i + 1).toISOString());
  assert.equal(feedsToday(fiveToday, MONDAY), 5);
  assert.deepEqual(feedStatus(sessions, fiveToday, MONDAY), { canFeed: false, reason: 'full' });
  assert.deepEqual(feedStatus([session(10)], [], MONDAY), { canFeed: false, reason: 'empty' });
  assert.deepEqual(feedStatus(sessions, [], MONDAY), { canFeed: true, reason: null });
});

test('fullness starts full, drains in about a day, and a fish adds 20', () => {
  const start = [session(30, MONDAY)];
  assert.equal(fullness([], [], MONDAY), 100);
  assert.equal(fullness(start, [], hoursLater(MONDAY, 12)), 50);
  assert.equal(fullness(start, [], hoursLater(MONDAY, 30)), 0);
  assert.equal(fullness(start, [hoursLater(MONDAY, 12).toISOString()], hoursLater(MONDAY, 12)), 70);
});

test('weekend hours do not count as time away', () => {
  const friday = new Date(2026, 10, 13, 12);
  const monday = new Date(2026, 10, 16, 12);
  assert.equal(weekdayHoursBetween(friday, monday), 24); // Friday noon → midnight + Monday midnight → noon
});

test('desire to learn falls with the days away', () => {
  assert.equal(desire([], MONDAY), 50);
  assert.ok(desire([session(30)], hoursLater(MONDAY, 2)) >= 85);
  assert.equal(desire([session(30)], hoursLater(MONDAY, 30)), 55);
  assert.equal(desire([session(30)], hoursLater(MONDAY, 72)), 30);
  assert.equal(desire([session(30)], hoursLater(MONDAY, 24 * 8)), 5);
});

test('overall mood = 70% desire + 30% fullness, then the state', () => {
  assert.equal(overallMood(100, 100), 100);
  assert.equal(overallMood(50, 100), 65);
  assert.equal(moodKeyOf(72), 'happy');
  assert.equal(moodKeyOf(58), 'content');
  assert.equal(moodKeyOf(36), 'sleepy');
  assert.equal(moodKeyOf(18), 'sad');
  assert.equal(moodKeyOf(0), 'sulky');
});

test('a brand-new user starts content', () => {
  assert.equal(computeMood([], MONDAY, []).key, 'content');
});
