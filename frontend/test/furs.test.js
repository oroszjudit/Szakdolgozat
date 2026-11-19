import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getCareAchievements, longestFeedRun, unlockedFurIds } from '../src/components/sanctuary/furs.js';

const day = d => new Date(2026, 10, d, 12).toISOString();

test('longestFeedRun counts the most days in a row with a feed', () => {
  assert.equal(longestFeedRun([1, 2, 3, 4, 5, 6, 7, 9, 10].map(day)), 7);
  assert.equal(longestFeedRun([day(1), day(3)]), 1);
  assert.equal(longestFeedRun([]), 0);
});

test('feeding the cat unlocks the fur colours', () => {
  const tenFeeds = Array.from({ length: 10 }, () => day(1));
  assert.deepEqual([...unlockedFurIds([])], ['black']);
  assert.deepEqual([...unlockedFurIds(tenFeeds)], ['black', 'grey']);
  const unlocked = getCareAchievements([1, 2, 3, 4, 5, 6, 7].map(day)).filter(a => a.unlocked).map(a => a.id);
  assert.deepEqual(unlocked, ['caring-owner']);
});
