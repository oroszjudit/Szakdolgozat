// the cat's sounds and the desktop notification
//
// - a recorded meow at the end of a focus block or a break (public/sounds/meow.mp3)
// - a purr when the cat is fed or petted (feeding-purr.mp3, happy-purr.mp3)
//
// if the meow file cannot play, synthesise one with the Web Audio API instead:
// a buzzy voice (sawtooth) whose pitch rises and falls ("mi-aaa-uu"), shaped
// by two resonant filters that move like a mouth opening and closing
// (the "formants" of a meow), with a little vibrato and a soft fade

const MEOW_URL = '/sounds/meow.mp3';
const PURR_URLS = { fed: '/sounds/feeding-purr.mp3', petted: '/sounds/happy-purr.mp3' };
const VOLUME = 0.22;

let audioContext = null;

// play a short, friendly synthesised meow (about 0.8 s)
function synthMeow() {
  audioContext = audioContext || new AudioContext();
  const ctx = audioContext;
  const now = ctx.currentTime;
  const end = now + 0.85;

  // glide the pitch up, then down – the melody of a meow
  const voice = ctx.createOscillator();
  voice.type = 'sawtooth';
  voice.frequency.setValueAtTime(480, now);
  voice.frequency.linearRampToValueAtTime(760, now + 0.25);
  voice.frequency.linearRampToValueAtTime(700, now + 0.5);
  voice.frequency.exponentialRampToValueAtTime(430, end);

  // add a slight vibrato, so it sounds alive rather than electronic
  const vibrato = ctx.createOscillator();
  const vibratoDepth = ctx.createGain();
  vibrato.frequency.value = 7;
  vibratoDepth.gain.value = 12;
  vibrato.connect(vibratoDepth).connect(voice.frequency);

  // move two formant filters: "mi" (closed) -> "aa" (open) -> "u" (closing)
  const formant1 = ctx.createBiquadFilter();
  formant1.type = 'bandpass';
  formant1.Q.value = 6;
  formant1.frequency.setValueAtTime(500, now);
  formant1.frequency.linearRampToValueAtTime(950, now + 0.3);
  formant1.frequency.linearRampToValueAtTime(600, end);

  const formant2 = ctx.createBiquadFilter();
  formant2.type = 'bandpass';
  formant2.Q.value = 8;
  formant2.frequency.setValueAtTime(2300, now);
  formant2.frequency.linearRampToValueAtTime(1500, now + 0.35);
  formant2.frequency.linearRampToValueAtTime(1000, end);

  // shape the loudness: quick start, a held middle, a soft end
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(VOLUME, now + 0.06);
  gain.gain.setValueAtTime(VOLUME, now + 0.45);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  voice.connect(formant1).connect(gain);
  voice.connect(formant2).connect(gain);
  gain.connect(ctx.destination);

  voice.start(now);
  vibrato.start(now);
  voice.stop(end + 0.05);
  vibrato.stop(end + 0.05);
}

// play a sound file; call `fallback` if it cannot play
function playFile(url, volume, fallback = () => {}) {
  try {
    const audio = new Audio(url);
    audio.volume = volume;
    audio.play().catch(fallback);
  } catch {
    // stay silent if audio is unavailable (e.g. blocked before any user interaction)
  }
}

// play the meow at the end of a focus block or a break
export function playChime() {
  playFile(MEOW_URL, 0.6, () => {
    try {
      synthMeow();
    } catch {
      // stay silent if audio is unavailable
    }
  });
}

// purr at most once in a while: a burst of clicks purrs only on the first one
const PURR_PAUSE_MS = 6000;
let lastPurr = 0;

// purr when the cat is fed ('fed') or petted ('petted')
export function playPurr(kind) {
  const now = Date.now();
  if (now - lastPurr < PURR_PAUSE_MS) return;
  lastPurr = now;
  try {
    const purring = new Audio(PURR_URLS[kind]);
    purring.volume = 0.7;
    purring.play().catch(() => {});
  } catch {
    // stay silent if audio is unavailable
  }
}

// ask for notification permission once; call it from a click (browsers require that)
export function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

// show a desktop notification, but only when the tab is in the background
export function showNotification(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted' || !document.hidden) return;
  new Notification(title, { body });
}