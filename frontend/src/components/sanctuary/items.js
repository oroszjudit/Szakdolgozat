// describe the sanctuary items (pure data and helpers; names: item.<id> and slot.<slot> in the dictionaries);
// items unlock by the time studied in total: `cost` is in minutes of focus (4 hours … 80 hours),
// fish are only for feeding (same costs on the server: backend/lib/catalog.js);
// one item can be worn per slot, in one of its colours (the bow has its own slot, so it goes with
// a headband or a necklace too)
//
// equipped format: { [slot]: { id, color } }, e.g. { neck: { id: 'bow', color: 'rose' } }

// the colours every item can be worn in (names: color.<key>), in the order they are offered
const ITEM_COLORS = {
  black: '#1c1a1f',
  white: '#f2efe9',
  grey: '#8d8a90',
  yellow: '#f2cf4a',
  rose: '#e8a0b4',
  burgundy: '#561224',
  blue: '#3a62a8',
  green: '#3f7d4d',
  purple: '#674092',
  brown: '#573823',
};
const ALL_COLORS = Object.keys(ITEM_COLORS);

// list in `nodes` the objects of cat.glb that make up the item: the 3D cat shows them
// when the item is worn and tints them to the chosen colour
export const ITEMS = [
  { id: 'bow', slot: 'hair', cost: 240, colors: ALL_COLORS, nodes: ['bow'] },
  { id: 'ear-piercing', slot: 'ears', cost: 480, colors: ALL_COLORS, nodes: ['earringTop'] },
  { id: 'headband', slot: 'head', cost: 600, colors: ALL_COLORS, nodes: ['headbandBase'] },
  { id: 'flower-headband', slot: 'head', cost: 900, colors: ALL_COLORS, nodes: ['headbandBase', 'flower'] },
  { id: 'tie', slot: 'neck', cost: 1200, colors: ALL_COLORS, nodes: ['tie'] },
  { id: 'double-ear-piercing', slot: 'ears', cost: 1800, colors: ALL_COLORS, nodes: ['earringTop', 'earringBottom'] },
  { id: 'pearl-necklace', slot: 'neck', cost: 3600, colors: ALL_COLORS, nodes: ['necklace'] },
  { id: 'flower-crown', slot: 'head', cost: 4800, colors: ALL_COLORS, nodes: ['flower', 'boquet1', 'boquet2', 'boquet3', 'boquet4'] },
];

export const isUnlocked = (item, studyMinutes) => studyMinutes >= item.cost;

// turn a colour key into its hex value (falls back to the first colour, e.g. for an old, removed one)
export const colorHex = key => ITEM_COLORS[key] || ITEM_COLORS[ALL_COLORS[0]];

// find the next item still locked, or null if everything is unlocked
export function nextUnlock(studyMinutes) {
  return ITEMS.filter(item => item.cost > studyMinutes).sort((a, b) => a.cost - b.cost)[0] || null;
}

// turn { neck: { id: 'bow', color: 'rose' } } into { neck: { item, color } };
// skip unknown items and the old format (plain id strings)
export function getEquippedItems(equipped) {
  const result = {};
  for (const entry of Object.values(equipped || {})) {
    if (!entry || typeof entry !== 'object') continue;
    const item = ITEMS.find(i => i.id === entry.id);
    if (!item) continue;
    result[item.slot] = { item, color: item.colors.includes(entry.color) ? entry.color : item.colors[0] }; // keyed by the item's own slot
  }
  return result;
}