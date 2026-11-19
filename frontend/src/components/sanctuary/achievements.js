import {
  BookOpen,
  CalendarDays,
  Clock,
  Compass,
  Crown,
  Flame,
  Hourglass,
  Layers,
  Medal,
  Moon,
  Mountain,
  PawPrint,
  Sparkles,
  Sprout,
  Star,
  Sunrise,
  Trophy,
  Umbrella,
} from 'lucide-react';
import { dayStreak, sumSeconds } from '../../lib/stats';

const HOUR = 3600;
const hourOf = session => new Date(session.endedAt).getHours();
const dayOf = session => new Date(session.endedAt).getDay(); // 0 = Sunday
const isLateNight = session => hourOf(session) >= 23 || hourOf(session) < 4;
const isEarly = session => hourOf(session) >= 4 && hourOf(session) < 8;
const subjectCount = sessions => new Set(sessions.map(s => s.subject)).size;

// find `count` sessions of the same subject within any 24 hours ("Sprint"; same rule on the server: backend/lib/catalog.js)
const DAY_MS = 24 * 36e5;
export function sameSubjectSprint(sessions, count = 10) {
  const bySubject = {};
  for (const s of sessions) (bySubject[s.subject] ||= []).push(new Date(s.endedAt).getTime());
  return Object.values(bySubject).some(times => {
    times.sort((a, b) => a - b);
    for (let i = 0; i + count - 1 < times.length; i++) if (times[i + count - 1] - times[i] <= DAY_MS) return true;
    return false;
  });
}

// count only sessions of at least 5 minutes for achievements, so a pile of
// one-minute sessions earns nothing (same rule on the server: catalog.js)
export const ACHIEVEMENT_MIN_SECONDS = 5 * 60;
const counted = sessions => sessions.filter(s => s.seconds >= ACHIEVEMENT_MIN_SECONDS);

// list the achievements: each one checks the saved sessions and unlocks a theme as a reward
// (texts: ach.<id> and ach.<id>.text; `reward` is a theme id from themes.js);
// themes without an achievement are free (see FREE_THEMES), so progress opens the rest;
// the list goes roughly from easy to hard
const ACHIEVEMENTS = [
  { id: 'first-bond', Icon: PawPrint, reward: 'fig', check: s => s.length >= 1 },
  { id: 'warming-up', Icon: Sprout, reward: 'pistachio', check: s => s.length >= 10 },
  { id: 'streak-3', Icon: Flame, reward: 'bunny', check: s => dayStreak(s) >= 3 },
  { id: 'night-owl', Icon: Moon, reward: 'afterglow', check: s => s.some(isLateNight) },
  { id: 'early-bird', Icon: Sunrise, reward: 'dream', check: s => s.some(isEarly) },
  { id: 'weekend-scholar', Icon: Umbrella, reward: 'blush', check: s => s.some(x => dayOf(x) === 0 || dayOf(x) === 6) },
  { id: 'polymath', Icon: Layers, reward: 'leopard', check: s => subjectCount(s) >= 3 },
  { id: 'deep-diver', Icon: Compass, reward: 'nightsky', check: s => s.some(x => x.seconds >= 50 * 60) },
  { id: 'ten-hours', Icon: Clock, reward: 'cherry', check: s => sumSeconds(s) >= 10 * HOUR },
  { id: 'steady-paws', Icon: Sparkles, reward: 'coconut', check: s => dayStreak(s) >= 30 },
  { id: 'thesis-sprint', Icon: BookOpen, reward: 'orchid', check: s => sameSubjectSprint(s, 10) },
  { id: 'week-warrior', Icon: CalendarDays, reward: 'frost', check: s => dayStreak(s) >= 7 },
  { id: 'marathon', Icon: Mountain, reward: 'candle', check: s => s.some(x => x.seconds >= 90 * 60) },
  { id: 'thirty-hours', Icon: Hourglass, reward: 'ilvaite', check: s => sumSeconds(s) >= 30 * HOUR },
  { id: 'fifty', Icon: Medal, reward: 'guava', check: s => s.length >= 50 },
  { id: 'fortnight', Icon: Star, reward: 'navy', check: s => dayStreak(s) >= 14 },
  { id: 'seventy-five', Icon: Trophy, reward: 'amber', check: s => s.length >= 75 },
  { id: 'hundred-club', Icon: Crown, reward: 'koi', check: s => s.length >= 100 },
];

// give everyone these themes from the start: the signature theme, two extras and the first soft, light themes
export const FREE_THEMES = ['neon', 'sze', 'bloom', 'melon'];

// list all achievements with an `unlocked` flag computed from the sessions
export function getAchievements(sessions) {
  const valid = counted(sessions);
  return ACHIEVEMENTS.map(({ check, ...achievement }) => ({ ...achievement, unlocked: check(valid) }));
}

// find the achievement that unlocks a theme, or null for free themes
export function themeAchievementId(themeId) {
  return ACHIEVEMENTS.find(a => a.reward === themeId)?.id ?? null;
}

// collect the theme ids the user can choose
export function unlockedThemeIds(sessions) {
  const ids = new Set(FREE_THEMES);
  for (const a of getAchievements(sessions)) if (a.unlocked) ids.add(a.reward);
  return ids;
}