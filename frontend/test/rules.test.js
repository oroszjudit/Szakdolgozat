// test the healthy-study rules, the form rules, the timer modes and the cat's animation choice
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chronotypeOf, isLateNight, isQuietHours, hourLabel, continuousFocusSeconds, LONG_STUDY_SECONDS } from '../src/lib/health.js';
import { NAME_RE, EMAIL_RE, passwordChecks, isStrongPassword } from '../src/lib/validation.js';
import { getMode, modeLabel, clamp, isInRange, PRESET_MODES } from '../src/components/timer/timerModes.js';
import { baseAnimation, eyesFor, makeReaction } from '../src/components/cat3d/catAnimation.js';

const at = hour => new Date(2026, 10, 16, hour);

test('chronotype from the onboarding answers', () => {
  assert.equal(chronotypeOf(['morning']), 'morning');
  assert.equal(chronotypeOf(['night', 'deep']), 'night');
  assert.equal(chronotypeOf(['morning', 'night']), 'neutral');
  assert.equal(chronotypeOf([]), 'neutral');
});

test('the late-night window and the quiet hours move with the chronotype', () => {
  assert.equal(isLateNight(at(23), 'neutral'), true);
  assert.equal(isLateNight(at(23), 'night'), false);
  assert.equal(isLateNight(at(2), 'night'), true);
  assert.equal(isQuietHours(at(21), 'morning'), true);
  assert.equal(isQuietHours(at(21), 'neutral'), false);
  assert.equal(isQuietHours(at(8), 'night'), true); // the window wraps past midnight
});

test('hourLabel follows the language', () => {
  assert.equal(hourLabel(23, 'hu-HU'), '23:00');
  assert.equal(hourLabel(23, 'en-GB'), '11 PM');
});

test('continuous focus stops at the first rest of 20+ minutes', () => {
  const now = at(15);
  const ending = (hour, minute, minutes) => ({ seconds: minutes * 60, endedAt: new Date(2026, 10, 16, hour, minute).toISOString() });
  // 13:35–14:00, 14:05–14:30, 14:35–15:00: short gaps, 75 minutes together
  assert.equal(continuousFocusSeconds([ending(14, 0, 25), ending(14, 30, 25), ending(15, 0, 25)], now), 75 * 60);
  // a 30-minute gap breaks the chain
  assert.equal(continuousFocusSeconds([ending(13, 30, 25), ending(15, 0, 25)], now), 25 * 60);
  assert.equal(LONG_STUDY_SECONDS, 2 * 3600);
});

test('form rules: name, email, password', () => {
  assert.ok(NAME_RE.test('Kovács Anna'));
  assert.ok(!NAME_RE.test('A'));
  assert.ok(EMAIL_RE.test('anna@sze.hu'));
  assert.ok(!EMAIL_RE.test('anna@sze'));
  assert.deepEqual(passwordChecks('abc'), { longEnough: false, lettersAndNumbers: false, notCommon: true, ok: false });
  assert.equal(isStrongPassword('macska123'), true);
  assert.equal(isStrongPassword('password1'), false);
});

test('timer modes: presets, the custom timer and the labels', () => {
  assert.deepEqual(getMode('focused'), PRESET_MODES.focused);
  assert.deepEqual(getMode('custom', { focus: 30, break: 5 }), { name: 'Custom', focus: 30, break: 5 });
  assert.deepEqual(getMode('custom', null), PRESET_MODES.classic); // no custom timer saved yet
  assert.deepEqual(getMode('unknown'), PRESET_MODES.classic);
  const t = key => (key === 'mode.open' ? 'Open' : key); // a stand-in for the translator
  assert.equal(modeLabel(PRESET_MODES.classic, t), 'Pomodoro (25/5)');
  assert.equal(modeLabel(PRESET_MODES.flow, t), 'Flow (Open)');
});

test('clamp and isInRange keep the custom lengths valid', () => {
  assert.equal(clamp(200, { min: 5, max: 180 }), 180);
  assert.equal(clamp(1, { min: 5, max: 180 }), 5);
  assert.equal(isInRange(30, { min: 5, max: 180 }), true);
  assert.equal(isInRange('', { min: 5, max: 180 }), false);
  assert.equal(isInRange(2.5, { min: 1, max: 60 }), false);
});

test('the cat\'s base animation: the most urgent situation wins', () => {
  assert.equal(baseAnimation({ expecting: true, resting: true }), 'Confused');
  assert.equal(baseAnimation({ resting: true }), 'Walk');
  assert.equal(baseAnimation({ focusing: true, late: true }), 'Idle');
  assert.equal(baseAnimation({ late: true }), 'Sleeping');
  assert.equal(baseAnimation({ moodKey: 'sad' }), 'Sad');
  assert.equal(baseAnimation({ moodKey: 'sulky' }), 'Annoyed');
});

test('eye clips fall back to the first one the model has', () => {
  assert.equal(eyesFor('Annoyed', ['Idle-eyes']), 'Idle-eyes');
  assert.equal(eyesFor('Annoyed', ['Annoyed-eyes', 'Idle-eyes']), 'Annoyed-eyes');
  assert.equal(eyesFor('Walk', []), null);
});

test('a reaction gets a new id every time, so it can replay', () => {
  const reaction = makeReaction('fed');
  assert.equal(reaction.name, 'Happy');
  assert.match(reaction.id, /^fed-\d+$/);
});
