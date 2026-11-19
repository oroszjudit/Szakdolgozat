// decide which animation the 3D cat plays, with pure functions and tables (no React,
// no three.js), so the rules are easy to read, change and test
//
// two kinds of animation:
// - a base state that lasts as long as the situation does: the mood
//   (lib/mood.js), or what the timer is doing (walking during a break)
// - a reaction that plays once on an event (wave, happy, annoyed, faint),
//   then the cat returns to its base state
//
//   mood state   clip          reaction event              clip
//   happy        Idle          greet (page opens)          Wave
//   content      Idle          session start / done        Happy
//   sleepy       Sleeping      fed, clicked, achievement   Happy
//   sad          Sad           reset half-way, fiddling    Annoyed
//   sulky        Annoyed       stopped very early          Confused
//                              2+ hours without a break    Laying (faint)
//
// keep Happy for special moments: as a looping state it would wear off fast;
// every body animation has an eye animation that runs at the same time
// (the eyes are a separate object in the model, so the two never clash)

// pair each body clip with an eye clip (names exactly as in cat.glb; null = no eye clip);
// a list means: use the first clip that exists in the model (a fallback)
export const EYES_FOR = {
  Idle: 'Idle-eyes', // default blinking
  Sad: 'Idle-eyes',
  Wave: 'Idle-eyes',
  Walk: 'Walking-eyes',
  Laying: 'Laying-eyes',
  Happy: 'Happy-eyes',
  Confused: 'Confused-eyes',
  Annoyed: ['Annoyed-eyes', 'Idle-eyes'], // use the first one found in the model
  Sleeping: ['Sleeping-eyes', 'Laying-eyes'], // closed like mid-blink (made in CatScene.jsx)
};

// map each event to the reaction it triggers
export const REACTIONS = {
  greet: 'Wave', // the page with the cat opens
  pet: 'Happy', // clicked, or a session starts
  fed: 'Happy', // a fish was given
  sessionDone: 'Happy', // a focus block finished (also when it brings an achievement)
  reset: 'Annoyed', // a session was reset half-way, or the timer is started/paused too often
  overworked: 'Laying', // 2+ hours without a real break: dramatic faint
};

// show each mood state (lib/mood.js) with this clip
export const MOOD_CLIPS = {
  happy: 'Idle',
  content: 'Idle',
  sleepy: 'Sleeping',
  sad: 'Sad',
  sulky: 'Annoyed',
};

// choose the looping base state
// - expecting: a fish is being dragged towards the cat
// - resting:   the timer is in a break
// - focusing:  the timer is running (the cat keeps you company, awake)
// - late:      late-night hours for the user's chronotype
// - moodKey:   a key of MOOD_CLIPS (lib/mood.js)
export function baseAnimation({ expecting = false, resting = false, focusing = false, late = false, moodKey = 'content' } = {}) {
  if (expecting) return 'Confused';
  if (resting) return 'Walk';
  if (focusing) return 'Idle';
  if (late) return 'Sleeping';
  return MOOD_CLIPS[moodKey] || 'Idle';
}

// build a reaction object for the Cat3D `reaction` prop; a new id replays it
export const makeReaction = event => ({ name: REACTIONS[event], id: `${event}-${Date.now()}` });

// find the eye clip to play with a body clip, given the clip names in the model
export function eyesFor(body, available) {
  const wanted = EYES_FOR[body];
  const list = Array.isArray(wanted) ? wanted : [wanted];
  return list.find(name => name && available.includes(name)) || null;
}