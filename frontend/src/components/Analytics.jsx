import { useState } from 'react';
import { BarChart3, Lock, Moon, Pencil, Trash2 } from 'lucide-react';
import EmptyState from './EmptyState';
import { getAchievements } from './sanctuary/achievements';
import { furHex, getCareAchievements } from './sanctuary/furs';
import EditSessionModal from './sessions/EditSessionModal';
import Modal from './modal/Modal';
import { dangerButtonStyle } from './ui/styles';
import { THEMES } from '../theme';
import { Reveal } from '../motion';
import { useI18n } from '../i18n';
import { modeName } from './timer/timerModes';
import { subjectName } from '../lib/subjects';
import {
  dayStreak,
  formatDuration,
  lateNightCount,
  longestSeconds,
  sessionsOnDay,
  sumSeconds,
  timeBySubject,
  isWeekendDay,
  weekSeconds,
} from '../lib/stats';

const WEEK_DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const CHART_HEIGHT = 200; // px of the tallest bar

// use a bright fill for today and the hovered bar, a softer one for the other days
const FILL_STRONG = 'linear-gradient(to top, var(--olive), var(--lime))';
const FILL_SOFT = 'linear-gradient(to top, color-mix(in srgb, var(--olive) 75%, transparent), color-mix(in srgb, var(--lime) 55%, var(--olive)))';

// draw a subject's progress: solid gradient fill, brighter while the row is hovered
const ProgressBar = ({ percentage, active, height = 10, index = 0 }) => (
  <div className="rounded-full overflow-hidden" style={{ height, background: 'color-mix(in srgb, var(--line) 60%, transparent)' }}>
    <div
      className="bar-fill h-full rounded-full transition-all duration-500"
      style={{
        '--i': index,
        width: `${Math.max(percentage, 3)}%`,
        background: 'linear-gradient(90deg, var(--olive), var(--lime))',
        filter: active ? 'brightness(1.15)' : 'none',
        boxShadow: active ? '0 0 14px color-mix(in srgb, var(--lime) 40%, transparent)' : 'none',
      }}
    />
  </div>
);

const RECENT_COUNT = 8;

// format a time as "Today 14:05", "Yesterday 09:30" or "Mon 3 Nov, 21:10" (in the current language)
function formatWhen(iso, now, t, locale) {
  const date = new Date(iso);
  const time = date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(date).setHours(0, 0, 0, 0)) / 864e5);
  if (days === 0) return t('when.today', { time });
  if (days === 1) return t('when.yesterday', { time });
  return `${date.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })}, ${time}`;
}

export default function Analytics({ sessions, feeds = [], subjectList, go, onEditSession, onDeleteSession }) {
  const { t, locale } = useI18n();
  const now = new Date();
  const WEEK_DAYS = WEEK_DAY_KEYS.map(key => t(`day.${key}`));
  const when = iso => formatWhen(iso, now, t, locale);
  const todayIndex = (now.getDay() + 6) % 7; // Monday = 0
  const [hoveredDay, setHoveredDay] = useState(null);
  const [hoveredSubject, setHoveredSubject] = useState(null);
  const [editing, setEditing] = useState(null); // session open in the edit modal
  const [deleting, setDeleting] = useState(null); // session waiting for the delete confirmation

  if (sessions.length === 0) {
    return (
      <div className="pb-32">
        <main data-cy="stats-page" className="page-enter mx-auto px-4 sm:px-6 mt-4" style={{ width: 'min(96vw, 1680px)' }}>
          <h1 className="disp text-4xl">{t('stats.title')}</h1>
          <p className="text-sm mt-1 mb-8" style={{ color: 'var(--muted)' }}>{t('stats.subtitle')}</p>
          <EmptyState
            icon={<BarChart3 className="w-7 h-7" />}
            title={t('stats.empty.title')}
            description={t('stats.empty.text')}
            action={{ label: t('stats.empty.action'), onClick: () => go('focus') }}
          />
        </main>
      </div>
    );
  }

  const week = weekSeconds(sessions, now);
  const maxSeconds = Math.max(3600, ...week); // at least 1 hour, so small days are not full height
  const shownDay = hoveredDay ?? todayIndex; // the header describes the hovered day, otherwise today
  const subjects = timeBySubject(sessions, subjectList);
  const manySubjects = subjects.length > 3; // then the habits card moves below the subjects
  const streak = dayStreak(sessions, now);
  const achievements = [...getAchievements(sessions), ...getCareAchievements(feeds)]; // study + cat care
  const recent = [...sessions].sort((a, b) => new Date(b.endedAt) - new Date(a.endedAt)).slice(0, RECENT_COUNT);

  const statCards = [
    { label: t('stats.total'), value: formatDuration(sumSeconds(sessions)) },
    { label: t('common.today'), value: formatDuration(sumSeconds(sessionsOnDay(sessions, now))) },
    { label: t('stats.streak'), value: t('common.days', { count: streak }), note: isWeekendDay(now) ? t('streak.weekendNote') : null },
    { label: t('stats.completed'), value: String(sessions.length) },
  ];

  return (
    <div className="pb-32">
      <main data-cy="stats-page" className="page-enter mx-auto px-4 sm:px-6 mt-4" style={{ width: 'min(96vw, 1680px)' }}>
        <h1 className="disp text-4xl">{t('stats.title')}</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{t('stats.subtitle')}</p>

        {/* keep the stat cards still: they are informational, so no hover effect */}
        <Reveal variant="stagger" className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          {statCards.map(({ label, value, note }, index) => (
            <div key={label} className="card p-5" style={{ borderRadius: '28px 20px 28px 20px', '--i': index }}>
              <div className="text-xs" style={{ color: 'var(--muted)' }}>{label}</div>
              <div className="disp text-3xl mt-2">{value}</div>
              {/* tell that the weekend is a rest and the streak is safe */}
              {note && (
                <div className="flex items-center gap-1.5 text-sm mt-2" style={{ color: 'var(--muted)' }}>
                  <Moon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {note}
                </div>
              )}
            </div>
          ))}
        </Reveal>

        {/* always highlight today in the weekly chart; hovering a day shows its total in the header */}
        <div className="card p-5 sm:p-7 mt-4" style={{ borderRadius: 30 }}>
          <div className="flex flex-wrap justify-between items-baseline gap-2">
            <div className="text-sm font-semibold" style={{ color: 'var(--lime)' }}>{t('stats.thisWeek')}</div>
            <div className="text-sm" style={{ color: 'var(--cream)' }}>
              {shownDay === todayIndex ? t('common.today') : WEEK_DAYS[shownDay]}: <strong>{formatDuration(week[shownDay])}</strong>
              <span style={{ color: 'var(--muted)' }}> · {t('stats.weekTotal', { time: formatDuration(week.reduce((a, b) => a + b, 0)) })}</span>
            </div>
          </div>
          <div className="flex items-end justify-between gap-1.5 sm:gap-4 mt-6 px-0 sm:px-6" style={{ height: 270 }}>
            {week.map((seconds, index) => {
              const isToday = index === todayIndex;
              const isHovered = hoveredDay === index;
              const strong = isToday || isHovered;
              const barHeight = seconds > 0 ? Math.max(10, Math.round((seconds / maxSeconds) * CHART_HEIGHT)) : 4;
              return (
                <div
                  key={WEEK_DAYS[index]}
                  onPointerEnter={() => setHoveredDay(index)}
                  onPointerLeave={() => setHoveredDay(null)}
                  aria-label={`${WEEK_DAYS[index]}${isToday ? ` (${t('common.today').toLowerCase()})` : ''}: ${formatDuration(seconds)}`}
                  role="img"
                  className="flex-1 flex flex-col items-center justify-end h-full gap-2"
                >
                  {/* show the value of every day with focus, so the chart reads without hovering */}
                  <span className="text-[11px] sm:text-xs whitespace-nowrap" style={{ color: strong ? 'var(--text)' : 'var(--muted)', minHeight: '1rem' }}>
                    {seconds > 0 ? formatDuration(seconds) : ''}
                  </span>
                  <span
                    className="bar-grow block rounded-xl transition-all duration-300"
                    style={{
                      '--i': index,
                      width: 'min(100%, 48px)',
                      height: barHeight,
                      background: seconds > 0 ? (strong ? FILL_STRONG : FILL_SOFT) : 'var(--line)',
                      boxShadow: isToday && seconds > 0 ? '0 0 22px color-mix(in srgb, var(--lime) 35%, transparent)' : 'none',
                      transition: 'height .6s cubic-bezier(.4,1.4,.6,1), background .3s',
                    }}
                  />
                  {/* use one-letter day names on phones, so the seven columns fit */}
                  <span className="text-xs sm:text-sm" style={{ color: isToday ? 'var(--lime)' : 'var(--muted)', fontWeight: isToday ? 600 : 400 }}>
                    <span className="sm:hidden" aria-hidden="true">{t(`day.${WEEK_DAY_KEYS[index]}.short`)}</span>
                    <span className="hidden sm:inline">{WEEK_DAYS[index]}</span>
                  </span>
                  {/* put a small dot under today */}
                  <span className="w-1.5 h-1.5 rounded-full" style={{ background: isToday ? 'var(--lime)' : 'transparent' }} />
                </div>
              );
            })}
          </div>
        </div>

        <div className={`grid gap-4 mt-4 ${manySubjects ? '' : 'lg:grid-cols-[2fr_1fr]'}`}>
          <div className="card p-6 sm:p-7" style={{ borderRadius: '30px 22px 30px 22px' }}>
            <div className="text-sm font-semibold" style={{ color: 'var(--lime)' }}>{t('stats.bySubject')}</div>
            <div className="mt-5 flex flex-col gap-5">
              {subjects.map(({ subject, seconds, percentage }, index) => (
                <div key={subject} onPointerEnter={() => setHoveredSubject(subject)} onPointerLeave={() => setHoveredSubject(null)}>
                  <div className="flex justify-between text-sm mb-2">
                    <span>{subjectName(subject, t)}</span>
                    <span style={{ color: 'var(--muted)' }}>{formatDuration(seconds)}</span>
                  </div>
                  <ProgressBar percentage={percentage} active={hoveredSubject === subject} index={index} />
                </div>
              ))}
            </div>
          </div>
          <div className={`card p-6 sm:p-7 grid gap-6 ${manySubjects ? 'sm:grid-cols-3' : ''}`} style={{ borderRadius: '22px 30px 22px 30px' }}>
            <div className={`text-sm font-semibold ${manySubjects ? 'sm:col-span-3' : ''}`} style={{ color: 'var(--lime)' }}>{t('stats.health')}</div>
            <div>
              <div className="text-xs" style={{ color: 'var(--muted)' }}>{t('stats.average')}</div>
              <div className="disp text-3xl mt-1">{formatDuration(sumSeconds(sessions) / sessions.length)}</div>
            </div>
            <div>
              <div className="text-xs" style={{ color: 'var(--muted)' }}>{t('stats.longest')}</div>
              <div className="disp text-3xl mt-1">{formatDuration(longestSeconds(sessions))}</div>
            </div>
            <div>
              <div className="text-xs" style={{ color: 'var(--muted)' }}>{t('stats.lateNight')}</div>
              <div className="disp text-3xl mt-1">{lateNightCount(sessions, now)}</div>
            </div>
          </div>
        </div>

        {/* list the recent sessions; a mistaken one can be removed (with undo in the toast) */}
        <div className="card p-6 sm:p-7 mt-4" style={{ borderRadius: 30 }}>
          <div className="flex justify-between items-baseline">
            <div className="text-sm font-semibold" style={{ color: 'var(--lime)' }}>{t('stats.recent')}</div>
            <div className="text-xs" style={{ color: 'var(--muted)' }}>{t('stats.recentHint')}</div>
          </div>
          <ul className="mt-4">
            {recent.map(session => {
              const subject = subjectName(session.subject, t);
              return (
                <li key={session.id} data-cy="recent-session" className="flex items-center gap-4 py-3" style={{ borderTop: '1px solid var(--line)' }}>
                  <span className="flex-1 min-w-0">
                    <span className="text-sm block truncate">{subject}</span>
                    <span className="text-xs" style={{ color: 'var(--muted)' }}>
                      {when(session.endedAt)} · {modeName(session.mode, t)}
                    </span>
                  </span>
                  <span className="disp text-lg">{formatDuration(session.seconds)}</span>
                  <button
                    type="button"
                    onClick={() => setEditing(session)}
                    data-cy="session-edit"
                    className="w-9 h-9 rounded-full flex items-center justify-center transition-colors hover:text-white"
                    style={{ color: 'var(--muted)', border: '1px solid var(--line)' }}
                    aria-label={t('stats.editAria', { subject, when: when(session.endedAt) })}
                    title={t('edit.title')}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(session)}
                    data-cy="session-delete"
                    className="w-9 h-9 rounded-full flex items-center justify-center transition-colors hover:text-white"
                    style={{ color: 'var(--muted)', border: '1px solid var(--line)' }}
                    aria-label={t('stats.deleteAria', { subject, when: when(session.endedAt) })}
                    title={t('stats.delete')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* show the achievements from the same session data (informational, no liquid effect) */}
        <section className="mt-16">
          <h2 className="disp text-3xl">{t('stats.achievements')}</h2>
          <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
            {t('stats.unlockedCount', { count: achievements.filter(a => a.unlocked).length, total: achievements.length })}
          </p>
          <Reveal variant="stagger" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
            {achievements.map(({ id, Icon, unlocked, reward, fur }, index) => (
              <div
                key={id}
                className="card p-4 sm:p-5 flex items-start gap-4 relative"
                style={{
                  '--i': index,
                  opacity: unlocked ? 1 : 0.6,
                  borderColor: unlocked ? 'var(--olive)' : 'var(--line)',
                  boxShadow: unlocked ? '0 0 32px color-mix(in srgb, var(--olive) 25%, transparent)' : 'none',
                }}
              >
                <div
                  className="w-14 h-14 shrink-0 rounded-2xl flex items-center justify-center"
                  style={{ background: unlocked ? 'color-mix(in srgb, var(--lime) 18%, transparent)' : 'var(--surface-off)' }}
                >
                  <Icon className="w-7 h-7" style={{ color: unlocked ? 'var(--lime)' : 'var(--muted)' }} />
                </div>
                <div className="min-w-0">
                  <div className="disp text-lg" style={{ color: unlocked ? 'var(--text)' : 'var(--cream)' }}>{t(`ach.${id}`)}</div>
                  <div className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--muted)' }}>{t(`ach.${id}.text`)}</div>
                  {/* show the reward theme by its three colours (themes have no names on screen) */}
                  {reward && THEMES[reward] && (
                    <div className="flex items-center gap-2 text-xs mt-2" style={{ color: unlocked ? 'var(--lime)' : 'var(--muted)' }}>
                      {t(unlocked ? 'stats.rewardUnlocked' : 'stats.reward')}
                      <span className="flex -space-x-1" aria-hidden="true">
                        {['--card', '--fluid-mid', '--lime'].map(v => (
                          <span key={v} className="w-3 h-3 rounded-full" style={{ background: THEMES[reward].vars[v], border: '1px solid rgba(255,255,255,.15)' }} />
                        ))}
                      </span>
                      {t('stats.rewardTheme')}
                    </div>
                  )}
                  {/* show the reward fur colour as a swatch */}
                  {fur && (
                    <div className="flex items-center gap-2 text-xs mt-2" style={{ color: unlocked ? 'var(--lime)' : 'var(--muted)' }}>
                      {t(unlocked ? 'stats.rewardUnlocked' : 'stats.reward')}
                      <span className="w-3 h-3 rounded-full" style={{ background: furHex(fur), border: '1px solid rgba(255,255,255,.15)' }} aria-hidden="true" />
                      {t('stats.rewardFur', { fur: t(`fur.${fur}`).toLowerCase() })}
                    </div>
                  )}
                </div>
                {!unlocked && <Lock className="absolute top-4 right-4 w-4 h-4" style={{ color: 'var(--muted)' }} />}
              </div>
            ))}
          </Reveal>
        </section>
      </main>

      {/* ask before deleting, like every other action that cannot be undone */}
      {deleting && (
        <Modal title={t('stats.delete')} onClose={() => setDeleting(null)}>
          <h2 className="disp text-3xl">{t('stats.deleteQuestion')}</h2>
          <p className="text-sm mt-3" style={{ color: 'var(--cream)' }}>
            {t('stats.deleteText', { subject: subjectName(deleting.subject, t), when: when(deleting.endedAt), time: formatDuration(deleting.seconds) })}
          </p>
          <div className="grid grid-cols-2 gap-3 mt-7">
            <button type="button" className="solid-pill py-3 text-sm" onClick={() => setDeleting(null)} data-cy="cancel-delete">
              {t('common.cancel')}
            </button>
            <button
              data-cy="confirm-delete"
              type="button"
              className="btn-caps py-3 text-sm rounded-full font-semibold"
              style={dangerButtonStyle}
              onClick={() => {
                onDeleteSession(deleting);
                setDeleting(null);
              }}
            >
              {t('common.delete')}
            </button>
          </div>
        </Modal>
      )}

      {editing && (
        <EditSessionModal
          session={editing}
          subjects={subjectList}
          onClose={() => setEditing(null)}
          onSave={updated => {
            onEditSession(updated);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}