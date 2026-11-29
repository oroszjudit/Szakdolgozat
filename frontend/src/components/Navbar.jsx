import { useRef, useState, useEffect, useLayoutEffect } from 'react';
import { Timer, BarChart3, Sparkles, LogOut, Settings as SettingsIcon, Flame, Moon, ShieldCheck, User } from 'lucide-react';
import { isWeekendDay } from '../lib/stats';
import Logo from './Logo';
import { useI18n } from '../i18n';

// list the app pages, shown only when signed in; there is no Home tab: when signed in,
// the logo and "/" open Study, and the landing page is under About in the footer
const APP_TABS = [
  { id: 'focus', labelKey: 'nav.study', Icon: Timer },
  { id: 'stats', labelKey: 'nav.stats', Icon: BarChart3 },
  { id: 'sanctuary', labelKey: 'nav.sanctuary', Icon: Sparkles },
];

// show the current language (HU / EN); a click switches to the other one
function LanguageToggle() {
  const { lang, setLang, languages, t } = useI18n();
  const next = lang === 'hu' ? 'en' : 'hu';
  const label = t('nav.switchLanguage', { language: t(`lang.${next}`) }); // the language name in the current language
  return (
    <button
      type="button"
      onClick={() => setLang(next)}
      data-cy="nav-language"
      className="pill h-9 min-w-[3rem] px-3 inline-flex items-center justify-center text-xs font-semibold leading-none"
      style={{ color: 'var(--cream)', background: 'var(--card)' }}
      aria-label={label}
      title={label}
    >
      {languages[lang].short}
    </button>
  );
}

// show the avatar with a dropdown: Settings, Admin (admins only) and Sign out;
// close it on an outside click, on Escape, or after choosing an item
function ProfileMenu({ user, go, onSignOut }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = e => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = e => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const choose = action => {
    setOpen(false);
    action();
  };

  const itemClass = 'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-left transition-colors hover:bg-white/5';

  return (
    <div ref={rootRef} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold shadow-md transition-transform hover:scale-105"
        style={{ background: 'var(--lime)', color: 'var(--ink)' }}
        aria-label={t('nav.profile', { name: user.name })}
        aria-haspopup="menu"
        data-cy="profile-menu"
        aria-expanded={open}
      >
        <User className="w-5 h-5" strokeWidth={2.2} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 p-2 rounded-2xl fadeup"
          style={{ background: 'var(--card)', border: '1px solid var(--line)', boxShadow: '0 16px 40px rgba(0,0,0,.5)', animationDuration: '.2s' }}
        >
          <div className="px-3 pt-2 pb-3 mb-1" style={{ borderBottom: '1px solid var(--line)' }}>
            <div className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{user.name}</div>
            <div className="text-xs truncate" style={{ color: 'var(--muted)' }}>{user.email}</div>
          </div>
          <button role="menuitem" className={itemClass} style={{ color: 'var(--cream)' }} onClick={() => choose(() => go('settings'))} data-cy="menu-settings">
            <SettingsIcon className="w-4 h-4" style={{ color: 'var(--muted)' }} />
            {t('nav.settings')}
          </button>
          {user.role === 'admin' && (
            <button role="menuitem" className={itemClass} style={{ color: 'var(--cream)' }} onClick={() => choose(() => go('admin'))} data-cy="menu-admin">
              <ShieldCheck className="w-4 h-4" style={{ color: 'var(--lime)' }} />
              {t('nav.admin')}
            </button>
          )}
          <button role="menuitem" className={itemClass} style={{ color: 'var(--cream)' }} onClick={() => choose(onSignOut)} data-cy="menu-signout">
            <LogOut className="w-4 h-4" style={{ color: 'var(--muted)' }} />
            {t('nav.signOut')}
          </button>
        </div>
      )}
    </div>
  );
}

// show a bottom tab bar with icons on phones, since the capsule does not fit
function MobileTabBar({ tab, go }) {
  const { t } = useI18n();
  return (
    <nav
      aria-label={t('nav.main')}
      className="sm:hidden fixed inset-x-0 bottom-0 z-50 px-3"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }} // above the phone's home bar
    >
      <div
        className="grid grid-cols-3 gap-1 rounded-full p-1.5 backdrop-blur-md"
        style={{ background: 'color-mix(in srgb, var(--card) 85%, transparent)', border: '1px solid var(--line)' }}
      >
        {APP_TABS.map(({ id, labelKey, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              onClick={() => go(id)}
              aria-current={active ? 'page' : undefined}
              className="min-w-0 flex flex-col items-center gap-0.5 rounded-full py-2 text-[13px] leading-tight outline-none transition-colors"
              style={{
                color: active ? 'var(--lime)' : 'var(--muted)',
                background: active ? 'color-mix(in srgb, var(--lime) 12%, transparent)' : 'transparent',
                fontWeight: active ? 600 : 400,
              }}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="max-w-full truncate px-1">{t(labelKey)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export default function Navbar({ tab, go, user, openAuth, streak, onSignOut, locked = false }) {
  const { t, lang } = useI18n();
  const boxRef = useRef(null);
  const btnRefs = useRef({});
  const [pos, setPos] = useState({ left: 0, width: 0 });

  // darken the bar once the page has scrolled away from the top
  const [scrolled, setScrolled] = useState(() => typeof window !== 'undefined' && window.scrollY > 8);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // move the sliding highlight under the active tab
  const measure = () => {
    const el = btnRefs.current[tab];
    if (el) setPos({ left: el.offsetLeft, width: el.offsetWidth });
  };

  useLayoutEffect(measure, [tab, user, lang]); // tab widths change with the language

  useEffect(() => {
    if (!boxRef.current) return;
    const ro = new ResizeObserver(measure);
    ro.observe(boxRef.current);
    if (document.fonts) document.fonts.ready.then(measure);
    return () => ro.disconnect();
  }, [tab, user]);

  const onAppTab = APP_TABS.some(t => t.id === tab);
  const weekend = isWeekendDay();

  return (
    <>
      {/* fade in a soft dark layer behind the bar once the page scrolls, fading out downwards (no band, no line) */}
      <header className="fixed inset-x-0 top-0 z-50 pt-4 px-4 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 transition-opacity duration-500"
          style={{
            height: 'calc(100% + 3rem)',
            background: 'linear-gradient(to bottom, rgba(0, 0, 0, 0.7) 0%, rgba(0, 0, 0, 0.45) 45%, rgba(0, 0, 0, 0) 100%)',
            opacity: scrolled ? 1 : 0,
          }}
        />
        {/* fill the bar inside its padding, so nothing runs off a phone screen */}
        <div className="mx-auto flex items-center justify-between gap-2 sm:gap-4 py-2" style={{ width: 'min(100%, 1680px)' }}>
          {/* put the logo on the left: it leads home (to Study when signed in) */}
          <button onClick={() => go(user ? 'focus' : 'landing')} className="flex items-center gap-2.5 transition-opacity hover:opacity-80" aria-label={t('nav.home')}>
            {/* lock the logo during a session (cat head up, LED on); otherwise leave it uncontrolled, so hovering still plays it */}
            <Logo size={30} locked={locked || undefined} />
            {/* show only the keycap on a phone when signed out, so the buttons have room */}
            <span className={`brand text-xl sm:text-2xl ${user ? '' : 'hidden sm:inline'}`} style={{ color: 'var(--text)' }}>CATSLOCK</span>
          </button>

          {/* put the app tabs in the centre (desktop, signed in only) */}
          {user && (
            <nav
              aria-label={t('nav.main')}
              className="hidden sm:block p-1 rounded-full backdrop-blur-md"
              style={{ background: 'color-mix(in srgb, var(--card) 75%, transparent)', border: '1px solid var(--line)' }}
            >
              <div ref={boxRef} className="relative inline-flex items-center">
                <span
                  className="absolute rounded-full pointer-events-none"
                  style={{
                    left: pos.left,
                    width: pos.width,
                    top: 2,
                    bottom: 2,
                    opacity: onAppTab ? 1 : 0,
                    background: 'var(--lime)',
                    boxShadow: '0 0 16px color-mix(in srgb, var(--lime) 30%, transparent)',
                    transition: 'opacity .3s, left .35s cubic-bezier(.5,1.3,.5,1), width .35s cubic-bezier(.5,1.3,.5,1)',
                  }}
                />
                {APP_TABS.map(({ id, labelKey }) => (
                  <button
                    key={id}
                    ref={el => (btnRefs.current[id] = el)}
                    onClick={() => go(id)}
                    data-cy={`nav-tab-${id}`}
                    aria-current={tab === id ? 'page' : undefined}
                    className="relative z-10 rounded-full px-5 py-1.5 text-sm whitespace-nowrap transition-colors duration-200"
                    style={{ color: tab === id ? 'var(--ink)' : 'var(--muted)', fontWeight: tab === id ? 600 : 400 }}
                  >
                    {t(labelKey)}
                  </button>
                ))}
              </div>
            </nav>
          )}

          {/* put the profile or the sign-in buttons on the right */}
          {user ? (
            <div className="flex items-center gap-3">
              <LanguageToggle />
              <div className="pill h-9 min-w-[3rem] inline-flex items-center justify-center gap-1.5 px-3.5 text-xs leading-none" style={{ color: 'var(--cream)', background: 'var(--card)' }} title={weekend ? `${t('stats.streak')} · ${t('streak.weekendNote')}` : t('stats.streak')}>
                <Flame className="w-3.5 h-3.5" style={{ color: 'var(--lime)' }} />
                {streak}
                {/* show a moon at the weekend: rest days, the flame does not go out */}
                {weekend && <Moon className="w-3 h-3" style={{ color: 'var(--muted)' }} aria-hidden="true" />}
              </div>
              <ProfileMenu user={user} go={go} onSignOut={onSignOut} />
            </div>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3">
              <LanguageToggle />
              <button
                onClick={() => openAuth('signin')}
                data-cy="nav-login"
                className="text-xs sm:text-sm px-2 sm:px-3 py-1.5 font-medium whitespace-nowrap transition-colors hover:text-white"
                style={{ color: 'var(--muted)' }}
              >
                {t('nav.logIn')}
              </button>
              <button onClick={() => openAuth('signup')} data-cy="nav-signup" className="lime px-4 sm:px-5 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shadow-lg hover:scale-105 transition-transform">
                {t('nav.signUp')}
              </button>
            </div>
          )}
        </div>
      </header>

      {user && <MobileTabBar tab={tab} go={go} />}
    </>
  );
}