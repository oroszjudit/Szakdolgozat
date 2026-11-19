import { Bone, CalendarHeart, CalendarRange, Clock, Crown, Fish, Heart, Soup, Sparkles, Sun } from 'lucide-react';

// the cat's fur colours and the cat-care achievements that unlock them
//
// caring for the cat (feeding it) earns achievements, each one unlocks a fur colour;
// the checks get the feed times (same rules on the server: backend/lib/catalog.js);
// names: fur.<id>, texts: ach.<id> and ach.<id>.text

// the colours of each fur (`pattern`, `stripe`: see the tabby below): the fur itself (hex), the skin of the ears and the nose (skin)
// and the base colour of the eyes (eyes), so the whole cat matches;
// black is the model's own look (null = keep the model's colour);
// light furs set `light` < 1: the lights are tuned for the dark fur, so a light fur gets less
// (mostly less soft fill light), otherwise it washes out to flat white and loses its shape
export const FURS = [
  { id: 'black', hex: null, skin: null, eyes: null },
  { id: 'grey', hex: '#26242a', skin: '#8a6f74', eyes: '#9cc463' }, // dark grey, dusty mauve skin, green eyes
  { id: 'ginger', hex: '#a87458', skin: '#d98a7a', eyes: '#8fbf5a', light: 0.8 }, // soft, muted ginger, salmon skin, green eyes
  { id: 'taupe', hex: '#3f3832', skin: '#9e7d78', eyes: '#c2b46a' }, // greyish brown, dusty pink skin, golden eyes
  { id: 'cream', hex: '#b39364', skin: '#e2b3ae', eyes: '#ebe5d6', light: 0.38 }, // cream, pink skin, white eyes
  { id: 'silver', hex: '#86838c', skin: '#b98b91', eyes: '#d1a256', light: 0.42 }, // silver grey, pink skin, copper-gold eyes
  { id: 'white', hex: '#ddd7cd', skin: '#d9a3a3', eyes: '#86aed6', light: 0.2 }, // white, pink skin, blue eyes
  // tabby: `pattern` draws the stripes (CatScene.jsx), `stripe` is their colour, `belly` the lighter chest and muzzle
  { id: 'tabby', hex: '#7a6c62', stripe: '#45403d', belly: '#a99d94', skin: '#c9a7a9', eyes: '#b5ad4a', light: 0.45, pattern: 'tabby' }, // grey-brown tabby with crisp grey stripes, green-gold eyes
  // Siamese: `pattern: 'points'` darkens the face, the ears, the paws and the tail with `stripe`
  { id: 'siamese', hex: '#e2d5c1', stripe: '#4b3427', skin: '#8f6c66', eyes: '#4f86c6', light: 0.3, pattern: 'points' }, // cream with seal-brown points, blue eyes
  // socks: a black cat with white socks (`pattern: 'socks'`, `stripe` is the colour of the socks)
  { id: 'socks', hex: '#1d1a22', stripe: '#ece6dc', skin: '#d9a0a0', eyes: '#c9c24a', light: 0.9, pattern: 'socks' }, // black with white socks, yellow-green eyes
  { id: 'brown', hex: '#221915', skin: '#6a4640', eyes: '#c9b56e' }, // cool dark brown, cocoa skin, hazel eyes
];
export const DEFAULT_FUR = 'black';
export const furOf = id => FURS.find(f => f.id === id) ?? FURS[0];
export const furHex = id => furOf(id).hex;

// turn a date into a local "2026-11-08" key
const dayKey = date => {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const shiftDay = (key, days) => {
  const d = new Date(`${key}T12:00:00`);
  d.setDate(d.getDate() + days);
  return dayKey(d);
};

// count the most days in a row with a feed (a missed weekend day breaks it too)
export function longestFeedRun(feeds) {
  const days = new Set(feeds.map(dayKey));
  let longest = 0;
  for (const key of days) {
    if (days.has(shiftDay(key, -1))) continue; // count each run from its first day only
    let run = 0;
    for (let d = key; days.has(d); d = shiftDay(d, 1)) run++;
    longest = Math.max(longest, run);
  }
  return longest;
}
const feedDays = feeds => new Set(feeds.map(dayKey)).size;

// count the Saturdays and Sundays with a feed
const weekendFeedDays = feeds => new Set(feeds.filter(f => [0, 6].includes(new Date(f).getDay())).map(dayKey)).size;

// count the days with at least `times` feeds
function daysFedAtLeast(feeds, times) {
  const perDay = {};
  for (const f of feeds) perDay[dayKey(f)] = (perDay[dayKey(f)] || 0) + 1;
  return Object.values(perDay).filter(count => count >= times).length;
}

// list the cat-care achievements, from easy to hard
const CARE_ACHIEVEMENTS = [
  { id: 'first-bite', Icon: Bone, fur: 'grey', check: feeds => feeds.length >= 10 },
  { id: 'caring-owner', Icon: Heart, fur: 'ginger', check: feeds => longestFeedRun(feeds) >= 7 },
  { id: 'well-fed', Icon: Soup, fur: 'taupe', check: feeds => feeds.length >= 50 },
  { id: 'devoted', Icon: CalendarRange, fur: 'silver', check: feeds => longestFeedRun(feeds) >= 14 },
  { id: 'loyal-friend', Icon: CalendarHeart, fur: 'brown', check: feeds => feedDays(feeds) >= 30 },
  { id: 'hundred-fish', Icon: Fish, fur: 'cream', check: feeds => feeds.length >= 100 },
  { id: 'month-of-care', Icon: Sparkles, fur: 'white', check: feeds => longestFeedRun(feeds) >= 30 },
  { id: 'cat-whisperer', Icon: Crown, fur: 'tabby', check: feeds => feeds.length >= 150 },
  { id: 'daily-routine', Icon: Clock, fur: 'siamese', check: feeds => daysFedAtLeast(feeds, 3) >= 25 },
  { id: 'weekend-carer', Icon: Sun, fur: 'socks', check: feeds => weekendFeedDays(feeds) >= 8 },
];

// list the cat-care achievements with an `unlocked` flag computed from the feeds
export function getCareAchievements(feeds) {
  return CARE_ACHIEVEMENTS.map(({ check, ...achievement }) => ({ ...achievement, unlocked: check(feeds) }));
}

// find the achievement that unlocks a fur colour, or null for the default
export const furAchievementId = furId => CARE_ACHIEVEMENTS.find(a => a.fur === furId)?.id ?? null;

// collect the fur colours the user can choose
export function unlockedFurIds(feeds) {
  const ids = new Set([DEFAULT_FUR]);
  for (const a of getCareAchievements(feeds)) if (a.unlocked) ids.add(a.fur);
  return ids;
}
