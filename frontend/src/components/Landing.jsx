import { useState } from 'react';
import { formatDuration } from '../lib/stats';
import { BookOpen, CloudRain, Fish, Flame, Frown, Heart, Moon, Smile } from 'lucide-react';
import Cat3D from './cat3d/Cat3D';
import { FluidBackground, FluidCard } from './fluid';
import { ITEMS } from './sanctuary/items';
import ItemIcon from './sanctuary/ItemIcon';
import { MOOD_CLIPS } from './cat3d/catAnimation';
import { Reveal, SplitText, useReveal, useScrollProgress } from '../motion';
import { useI18n } from '../i18n';
import { MOOD_KEYS } from '../lib/mood';
import { DEFAULT_CAT_NAME } from '../lib/defaults';
import { PRESET_MODES } from './timer/timerModes';
import { pillStyle } from './ui/styles';
import { playPurr } from '../lib/alerts';
import './landing.css';
import './landing-rewards.css';

// take the colours from the active theme, so switching the theme also changes the landing page
const PALETTE = {
  void: 'var(--bg)',
  card: 'var(--card)',
  border: 'var(--line)',
  slot: 'var(--slot)', // see styles/overrides.css and softThemes.js
  textHeading: 'var(--text)',
  textBody: 'var(--cream)',
  textMuted: 'var(--muted)',
  olive: 'var(--olive)',
  lime: 'var(--lime)',
  ink: 'var(--ink)',
};

const limeGlow = amount => `color-mix(in srgb, var(--lime) ${amount}%, transparent)`;

// draw the accessory previews in one neutral colour (white on dark themes, dark on light ones)
const PREVIEW_ICON_COLOR = 'var(--text)';

// let the landing cat sit (Idle) and answer clicks with a short reaction;
// the clips take turns, so clicking again shows something new
// (clip names as in cat.glb, see cat3d/catAnimation.js)
const CLICK_REACTIONS = ['Happy', 'Wave', 'Happy', 'Confused']; // the first click is a happy one (with a purr)

// show example meters next to the cat (a demo, so clicks do not change them)
const EXAMPLE_DESIRE = 90;
const EXAMPLE_FULLNESS = 70;

// give each mood state an icon for the cards next to the cat
const MOOD_ICONS = { happy: Smile, content: Heart, sleepy: Moon, sad: CloudRain, sulky: Frown };

// play every clip on the landing cat in at most this long, so the moods keep the same pace
const LANDING_CLIP_SECONDS = 3.5;

// act out a mood card on the landing cat: the lasting moods (sleepy, sad, sulky)
// become its pose until the next click; the good ones have no pose of
// their own (Idle), so they play a short reaction instead
const MOOD_DEMO = {
  happy: { base: 'Idle', reaction: 'Happy' },
  content: { base: 'Idle', reaction: 'Wave' },
  sleepy: { base: MOOD_CLIPS.sleepy },
  sad: { base: MOOD_CLIPS.sad },
  sulky: { base: MOOD_CLIPS.sulky },
};

// list the mood states the cat can be in and what leads to each, as small cards side
// by side; clicking one shows that mood on the cat (onShow)
function MoodList({ onShow }) {
  const { t } = useI18n();
  return (
    <Reveal as="ul" variant="stagger" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
      {MOOD_KEYS.map((key, i) => {
        const Icon = MOOD_ICONS[key];
        return (
          <li key={key} style={{ '--i': i }}>
            <button
              type="button"
              onClick={() => onShow(key)}
              data-cy={`landing-mood-${key}`}
              className="mood-card w-full h-full flex flex-col items-center text-center gap-1.5 rounded-2xl px-3 py-3.5"
              style={{ background: PALETTE.slot, border: `1px solid ${PALETTE.border}` }}
              aria-label={t('landing.mood.show', { mood: t(`mood.${key}`) })}
            >
              <Icon className="w-5 h-5" style={{ color: PALETTE.lime }} />
              <span className="text-sm sm:text-base font-semibold" style={{ color: PALETTE.textHeading }}>{t(`mood.${key}`)}</span>
              <span className="text-xs sm:text-sm leading-snug" style={{ color: PALETTE.textMuted }}>{t(`landing.mood.${key}`)}</span>
            </button>
          </li>
        );
      })}
    </Reveal>
  );
}

// show an informational card: not clickable, so only a subtle border highlight on hover
function FeatureCard({ title, description }) {
  return (
    <div className="feature-card card h-full p-6 sm:p-7 flex flex-col" style={{ borderRadius: 24, background: PALETTE.card, boxShadow: '0 12px 32px -8px rgba(0, 0, 0, 0.55)' }}>
      <div className="text-base font-semibold tracking-wide" style={{ color: PALETTE.lime }}>
        {title}
      </div>
      <p className="text-sm sm:text-base mt-3 leading-relaxed" style={{ color: PALETTE.textBody }}>
        {description}
      </p>
    </div>
  );
}

// fill the example mood bar from 0 the first time it scrolls into view
function ExampleMeter({ label, value, icon }) {
  const [ref, visible] = useReveal();
  return (
    <div ref={ref}>
      <div className="flex justify-between text-sm sm:text-base mb-2" style={{ color: PALETTE.textBody }}>
        <span className="flex items-center gap-1.5">{icon} {label}</span>
        <span className="font-medium" style={{ color: PALETTE.textHeading }}>{Math.round(value)}%</span>
      </div>
      <div className="h-2.5 rounded-full overflow-hidden" style={{ background: PALETTE.slot }}>
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${visible ? value : 0}%`,
            background: `linear-gradient(90deg, ${PALETTE.olive}, ${PALETTE.lime})`,
            boxShadow: `0 0 12px ${limeGlow(35)}`,
            transitionDuration: '1.2s',
            transitionTimingFunction: 'var(--ease-out)',
          }}
        />
      </div>
    </div>
  );
}

// keep every landing block as wide as the top bar: the full screen minus its margins, at most 1680px
const PAGE_WIDTH = 'w-[calc(100%-2rem)] sm:w-[calc(100%-3rem)] max-w-[1680px]';

// build a landing section: the heading slides up from a mask, then the text, then the content
const Section = ({ title, subtitle, children }) => (
  <section className={`mx-auto mt-28 ${PAGE_WIDTH}`}>
    <Reveal as="h2" variant="mask" className="disp text-3xl sm:text-4xl tracking-tight" style={{ color: PALETTE.textHeading }}>
      {title}
    </Reveal>
    <Reveal as="p" variant="fade" delay={150} className="mt-2 mb-8 text-base sm:text-lg leading-relaxed" style={{ color: PALETTE.textBody }}>
      {subtitle}
    </Reveal>
    <Reveal delay={250}>{children}</Reveal>
  </section>
);

// fill the timer preview's segments one after another when it scrolls into view
function SegmentTrack({ styleKey, segments, totalMinutes, unit }) {
  const [ref, visible] = useReveal();
  return (
    <div ref={ref} className={`seg-track flex gap-2 h-14 ${visible ? 'is-visible' : ''}`}>
      {segments.map((seg, idx) => (
        <div
          key={`${styleKey}-${idx}`} // new key per style, so switching style replays the fill
          className="seg rounded-xl flex items-center justify-center text-xs font-semibold"
          style={{
            '--i': idx,
            flex: seg.minutes / totalMinutes,
            background: seg.isFocus ? PALETTE.lime : PALETTE.slot,
            color: seg.isFocus ? PALETTE.ink : PALETTE.textMuted,
            border: seg.isFocus ? 'none' : `1px solid ${PALETTE.border}`,
          }}
        >
          {seg.minutes}{unit}
        </div>
      ))}
    </div>
  );
}

// add a small "Example" tag, so visitors know the numbers are not theirs
const ExampleTag = ({ label }) => (
  <span className="text-xs uppercase tracking-widest px-2 py-0.5 rounded-full" style={{ border: `1px solid ${PALETTE.border}`, color: PALETTE.textMuted }}>
    {label}
  </span>
);

// build one reward card with the same structure in all three, so the titles line up at the
// top, the pictures share the middle, and the texts line up at the bottom
function RewardCard({ kind, title, tag, text, children }) {
  return (
    <div className={`reward-card reward-${kind} card h-full p-6 sm:p-7 flex flex-col`} style={{ borderRadius: 24, background: PALETTE.card, border: `1px solid ${PALETTE.border}` }}>
      <div className="flex items-center justify-between gap-2 min-h-[1.75rem]">
        <div className="text-base sm:text-lg font-semibold" style={{ color: PALETTE.lime }}>{title}</div>
        {tag}
      </div>
      <div className="flex-1 flex flex-col justify-center py-5">{children}</div>
      <p className="text-sm sm:text-base leading-relaxed" style={{ color: PALETTE.textMuted }}>{text}</p>
    </div>
  );
}

// write a preset's focus and break minutes as "25/5" (from timerModes.js)
const tagOf = mode => `${mode.focus}/${mode.break}`;

// describe the timer previews (texts: landing.style.<id>, .text and .note in the dictionaries)
const FOCUS_STYLES = {
  pomodoro: {
    tag: tagOf(PRESET_MODES.classic),
    segments: [
      { minutes: 25, isFocus: true },
      { minutes: 5, isFocus: false },
      { minutes: 25, isFocus: true },
      { minutes: 5, isFocus: false },
      { minutes: 25, isFocus: true },
      { minutes: 5, isFocus: false },
      { minutes: 25, isFocus: true },
      { minutes: 15, isFocus: false },
    ],
  },
  focused: {
    tag: tagOf(PRESET_MODES.focused),
    segments: [
      { minutes: 45, isFocus: true },
      { minutes: 10, isFocus: false },
      { minutes: 45, isFocus: true },
      { minutes: 10, isFocus: false },
    ],
  },
  deep: {
    tag: tagOf(PRESET_MODES.deep),
    segments: [
      { minutes: 90, isFocus: true },
      { minutes: 15, isFocus: false },
    ],
  },
  flow: {
    segments: [
      { minutes: 70, isFocus: true },
      { minutes: 8, isFocus: false },
      { minutes: 40, isFocus: true },
    ],
  },
  custom: {
    // show only an example here: the user sets their own lengths
    segments: [
      { minutes: 30, isFocus: true },
      { minutes: 5, isFocus: false },
      { minutes: 30, isFocus: true },
      { minutes: 5, isFocus: false },
    ],
  },
};

// list the feature cards (texts: landing.feature.<id> and .text in the dictionaries)
const FEATURE_CARDS = ['personal', 'companion', 'progress'];

const WEEK_DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const EXAMPLE_STREAK_DAYS = 5;
const PREVIEW_ITEMS = ITEMS.slice(0, 3); // show the cheapest unlocks, from the real catalogue

// show the landing page
//
// props
// - go        called by the call-to-action buttons
// - ctaLabel  button text ("Get started", or "Open Catslock" when signed in)
// - catName   the companion's name (Kuglóf until the user names their own)
export default function Landing({ go, ctaLabel, catName = DEFAULT_CAT_NAME, purr = true, fur = 'black' }) {
  const { t } = useI18n();
  const [selectedStyle, setSelectedStyle] = useState('pomodoro');
  const [clicks, setClicks] = useState(0); // only picks the next reaction, not shown
  const [catBase, setCatBase] = useState('Idle');
  const [catReaction, setCatReaction] = useState(null);
  const play = name => setCatReaction({ name, id: `landing-${Date.now()}` });

  // make the clicked cat sit up again and play the next reaction; the meters stay as they are
  const petCat = () => {
    setCatBase('Idle');
    const reaction = CLICK_REACTIONS[clicks % CLICK_REACTIONS.length];
    play(reaction);
    if (purr && reaction === 'Happy') playPurr('petted'); // purr when the click makes it happy
    setClicks(c => c + 1);
  };

  // show the clicked mood card's mood on the cat right away; stop a reaction that is
  // still playing (e.g. a wave) with play(null), so it never runs into the next mood
  const showMood = key => {
    const demo = MOOD_DEMO[key];
    setCatBase(demo.base);
    play(demo.reaction || null);
  };

  const heroRef = useScrollProgress(); // let the hero react to scrolling (see .hero-scroll in motion.css)
  const activeStyle = FOCUS_STYLES[selectedStyle];
  const totalMinutes = activeStyle.segments.reduce((acc, seg) => acc + seg.minutes, 0);

  const ctaButton = (
    <button
      className="btn-caps relative z-10 px-9 py-3.5 text-sm sm:text-base font-semibold rounded-full transition-transform duration-300 hover:scale-105"
      style={{ background: PALETTE.lime, color: PALETTE.ink, boxShadow: `0 8px 24px ${limeGlow(35)}` }}
      onClick={go}
      data-cy="landing-cta"
    >
      {ctaLabel || t('nav.getStarted')}
    </button>
  );

  return (
    <div className="pb-16 overflow-x-clip" style={{ background: PALETTE.void, color: PALETTE.textBody }}>
      {/* hero */}
      <header className={`mx-auto pt-6 ${PAGE_WIDTH}`}>
        <div
          ref={heroRef}
          className="hero-scroll relative overflow-hidden flex flex-col items-center justify-center text-center px-4 sm:px-6 py-20 sm:py-28"
          style={{ borderRadius: 32, border: `1px solid ${PALETTE.border}`, boxShadow: '0 28px 70px rgba(0, 0, 0, 0.65)', minHeight: '68vh' }}
        >
          <FluidBackground rounded curtain={0.45} />

          {/* bring the letters in one by one; on scroll the word drifts up, opens out and fades */}
          <h1
            className="hero-title disp relative z-10 text-[clamp(2.5rem,14vw,3.75rem)] sm:text-8xl md:text-9xl lg:text-[10.5rem] select-none leading-none drop-shadow-2xl"
            style={{ color: PALETTE.textHeading }}
          >
            <SplitText text="CATSLOCK" />
          </h1>

          <div className="hero-fade relative z-10 flex flex-col items-center">
            <p className="hero-intro mt-6 sm:mt-8 mb-8 sm:mb-10 max-w-2xl text-base sm:text-lg leading-relaxed drop-shadow" style={{ color: PALETTE.textBody, '--delay': '700ms' }}>
              {t('landing.hero')}
            </p>
            <div className="hero-intro" style={{ '--delay': '900ms' }}>
              {ctaButton}
            </div>
          </div>
        </div>

        {/* show the feature cards (informational, not clickable) */}
        <Reveal variant="stagger" className="grid sm:grid-cols-3 gap-5 mt-5">
          {FEATURE_CARDS.map((id, i) => (
            <div key={id} className="h-full" style={{ '--i': i }}>
              <FeatureCard title={t(`landing.feature.${id}`)} description={t(`landing.feature.${id}.text`)} />
            </div>
          ))}
        </Reveal>
      </header>

      {/* timers */}
      <Section title={t('landing.timers')} subtitle={t('landing.timers.text')}>
        {/* show the same timer pills as on the Study page, sharing the full width of the card below; the chosen one is explained there */}
        <div className="flex gap-2.5 overflow-x-auto pb-2" role="radiogroup" aria-label={t('landing.timers')}>
          {Object.entries(FOCUS_STYLES).map(([styleKey, { tag }]) => {
            const isSelected = selectedStyle === styleKey;
            return (
              <FluidCard
                key={styleKey}
                as="button"
                type="button"
                role="radio"
                aria-checked={isSelected}
                selected={isSelected}
                onClick={() => setSelectedStyle(styleKey)}
                data-cy={`landing-style-${styleKey}`}
                className="pill flex-1 min-w-max px-5 py-2.5 text-base text-center whitespace-nowrap"
                style={pillStyle(isSelected)}
                curtain={0.4}
              >
                {t(`landing.style.${styleKey}`)}
                {tag && ` (${tag})`}
              </FluidCard>
            );
          })}
        </div>

        {/* let the "How it works" box follow its content in height, so nothing is left empty */}
        <div data-cy="landing-style-info" className="card mt-5 px-7 sm:px-10 py-8 flex flex-col gap-6" style={{ borderRadius: 24, background: PALETTE.card, border: `1px solid ${PALETTE.border}` }}>
          <div>
            <h3 className="disp text-xl" style={{ color: PALETTE.lime }}>{t('landing.style.how')}</h3>
            <div className="text-sm mt-1" style={{ color: PALETTE.textMuted }}>{t(`landing.style.${selectedStyle}.note`)}</div>
          </div>
          <p className="text-base sm:text-lg leading-relaxed" style={{ color: PALETTE.textBody }}>
            {t(`landing.style.${selectedStyle}.text`)}
          </p>
          <div>
            <SegmentTrack styleKey={selectedStyle} segments={activeStyle.segments} totalMinutes={totalMinutes} unit={t('landing.minUnit')} />
            <div className="flex flex-wrap gap-6 mt-4 text-sm font-medium" style={{ color: PALETTE.textMuted }}>
              <span className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ background: PALETTE.lime }} /> {t('timer.focus')}
              </span>
              <span className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ background: PALETTE.slot, border: `1px solid ${PALETTE.border}` }} /> {t('landing.rest')}
              </span>
              {selectedStyle === 'custom' && <span className="italic">{t('landing.style.custom.example')}</span>}
            </div>
          </div>
        </div>
      </Section>

      {/* companion */}
      <Section
        title={t('landing.companion', { catName })}
        subtitle={t('landing.companion.text')}
      >
        {/* put the cat on the left and its mood next to it, in one card */}
        <div
          className="card relative overflow-hidden p-5 sm:p-8 grid md:grid-cols-[minmax(0,0.75fr)_minmax(0,2fr)] gap-6 md:gap-10 items-center"
          style={{ borderRadius: 28, background: PALETTE.card, border: `1px solid ${PALETTE.border}` }}
        >
          <div className="relative flex flex-col items-center">
            <div
              className="glow pointer-events-none absolute"
              style={{ width: 300, height: 220, background: `radial-gradient(circle, ${PALETTE.olive} 0%, ${PALETTE.border} 70%, transparent 100%)`, opacity: 0.35, filter: 'blur(30px)' }}
            />
            {/* let the cat sit and wait; every click plays a short reaction (wave, happy...). the box keeps its size; framing="close" brings the camera nearer, so the cat fills it */}
            <button type="button" onClick={petCat} data-cy="landing-cat" className="relative w-60 sm:w-72 cursor-pointer rounded-3xl" aria-label={t('landing.tap', { catName })}>
              <div className="cat-stage">
                <Cat3D base={catBase} reaction={catReaction} fur={fur} framing="close" maxSeconds={LANDING_CLIP_SECONDS} />
              </div>
            </button>
            <div className="relative text-sm sm:text-base mt-2 text-center" style={{ color: PALETTE.textBody }}>
              {t('landing.tap', { catName })}
            </div>
          </div>

          <div className="flex flex-col gap-6">
            <ExampleMeter icon={<BookOpen className="w-4 h-4" style={{ color: PALETTE.lime }} />} label={t('sanctuary.desire')} value={EXAMPLE_DESIRE} />
            <ExampleMeter icon={<Fish className="w-4 h-4" style={{ color: PALETTE.lime }} />} label={t('sanctuary.fullness')} value={EXAMPLE_FULLNESS} />
            <p className="text-base sm:text-lg leading-relaxed" style={{ color: PALETTE.textMuted }}>
              {t('landing.mood.text')}
            </p>
            <MoodList onShow={showMood} />
          </div>
        </div>
      </Section>

      {/* show three reward cards with the same structure, so their texts line up */}
      <Section title={t('landing.rewards')} subtitle={t('landing.rewards.text')}>
        <div className="grid md:grid-cols-3 gap-5 items-stretch">
          <RewardCard kind="treats" title={t('landing.treats')} text={t('landing.treats.text')}>
            <Reveal variant="stagger" className="flex gap-3">
              {[0, 1, 2, 3].map(idx => (
                <div key={idx} style={{ '--i': idx, background: PALETTE.slot, border: `1px solid ${PALETTE.border}` }} className="w-[4.5rem] h-[4.5rem] rounded-2xl flex items-center justify-center">
                  <Fish className="fish w-8 h-8" style={{ color: PALETTE.lime, '--i': idx }} />
                </div>
              ))}
            </Reveal>
          </RewardCard>

          <RewardCard kind="streaks" title={t('landing.streaks')} tag={<ExampleTag label={t('landing.example')} />} text={t('landing.streaks.text')}>
            <Reveal variant="stagger" className="flex gap-2">
              {WEEK_DAY_KEYS.map((key, idx) => {
                const done = idx < EXAMPLE_STREAK_DAYS;
                const rest = !done && idx >= 5; // Saturday, Sunday: rest days, the flame stays lit
                return (
                  <div key={idx} className="flex-1 text-center" style={{ '--i': idx }}>
                    <div
                      className="aspect-square rounded-full flex items-center justify-center text-sm"
                      style={{ background: done ? PALETTE.lime : PALETTE.slot, border: done ? 'none' : `1px ${rest ? 'dashed' : 'solid'} ${PALETTE.border}` }}
                      title={rest ? t('streak.restDay') : undefined}
                    >
                      {done && <Flame className="flame w-4 h-4" style={{ color: 'var(--ink)', '--i': idx }} />}
                      {rest && <Moon className="w-4 h-4" style={{ color: PALETTE.textMuted }} aria-label={t('streak.restDay')} />}
                    </div>
                    <div className="text-sm mt-1.5" style={{ color: PALETTE.textMuted }}>{t(`day.${key}.short`)}</div>
                  </div>
                );
              })}
            </Reveal>
          </RewardCard>

          <RewardCard kind="unlocks" title={t('landing.unlocks')} text={t('landing.unlocks.text')}>
            <Reveal as="ul" variant="stagger" className="flex flex-col gap-3">
              {PREVIEW_ITEMS.map((item, i) => (
                <li key={item.id} className="flex items-center gap-3" style={{ '--i': i }}>
                  <span className="shine w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: PALETTE.slot, border: `1px solid ${PALETTE.border}`, '--i': i }}>
                    <ItemIcon id={item.id} color={PREVIEW_ICON_COLOR} size={26} className="shine-icon" />
                  </span>
                  <span className="flex-1 text-base" style={{ color: PALETTE.textBody }}>{t(`item.${item.id}`)}</span>
                  <span className="text-sm" style={{ color: PALETTE.lime }}>{t('landing.unlockAt', { time: formatDuration(item.cost * 60) })}</span>
                </li>
              ))}
            </Reveal>
          </RewardCard>
        </div>
      </Section>

      {/* close the page with a call to action */}
      <section className={`mx-auto mt-28 ${PAGE_WIDTH}`}>
        <Reveal variant="scale" className="cta-box relative overflow-hidden flex flex-col items-center text-center px-6 py-16 sm:py-24" style={{ borderRadius: 32, border: `1px solid ${PALETTE.border}` }}>
          <FluidBackground rounded curtain={0.55} />
          <h2 className="disp relative z-10 text-4xl sm:text-6xl leading-tight" style={{ color: PALETTE.textHeading }}>
            {t('landing.cta')}
          </h2>
          <p className="relative z-10 mt-4 mb-8 max-w-2xl text-base sm:text-lg leading-relaxed" style={{ color: PALETTE.textBody }}>
            {t('landing.cta.text')}
          </p>
          {ctaButton}
        </Reveal>
      </section>
    </div>
  );
}