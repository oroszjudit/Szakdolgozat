import { Suspense, lazy, useState, useEffect, useCallback, useRef } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Landing from './components/Landing';
import FocusHub from './components/FocusHub';
import AuthModal from './components/AuthModal';
import NotFound from './components/NotFound';
// load the less used pages only when they are first opened (a smaller first download)
const Analytics = lazy(() => import('./components/Analytics'));
const Settings = lazy(() => import('./components/Settings'));
const Sanctuary = lazy(() => import('./components/Sanctuary'));
const Onboarding = lazy(() => import('./components/Onboarding'));
const AdminPanel = lazy(() => import('./components/admin/AdminPanel'));
import ErrorBoundary from './components/errors/ErrorBoundary';
import ErrorScreen from './components/errors/ErrorScreen';
import Logo from './components/Logo';
import { useToast } from './toast';
import { useI18n } from './i18n';
import { useTheme, DEFAULT_THEME_ID } from './theme';
import { unlockedThemeIds } from './components/sanctuary/achievements';
import { DEFAULT_FUR } from './components/sanctuary/furs';
import { FOCUS_STORAGE_KEY, TIMER_STORAGE_KEY } from './components/timer/timerModes';
import { dayStreak } from './lib/stats';
import { useRoute } from './lib/router';
import { chronotypeOf, isQuietHours } from './lib/health';
import useSyncedState from './lib/useSyncedState';
import useSessions from './lib/useSessions';
import { saveJSON } from './lib/storage';
import { DEFAULT_SUBJECTS } from './lib/subjects';
import { DEFAULT_CAT_NAME, DEFAULT_PREFERENCES } from './lib/defaults';
import * as api from './lib/api';
import './styles/overrides.css';

// pages that need a signed-in user
const PROTECTED_TABS = ['focus', 'stats', 'sanctuary', 'settings', 'onboarding', 'admin'];

// start from a clean, stopped timer on sign-in and sign-out: the Study page keeps the running
// timer and the chosen mode and subject in this browser (so a reload continues the session),
// but those belong to the previous person
const resetLocalTimer = () => {
  saveJSON(TIMER_STORAGE_KEY, null);
  saveJSON(FOCUS_STORAGE_KEY, null);
};

// start downloading the 3D cat (three.js + the model) right away, so it is ready by the time a page shows it
import('./components/cat3d/CatScene').catch(() => {});

// show only the logo while the first request decides whether someone is signed in:
// it locks and unlocks in a loop; the text stays for screen readers only
// if the server is slow to answer (a hosted server waking up), tell the user after a few seconds
const SLOW_START_MS = 3000;

function BootScreen() {
  const { t } = useI18n();
  const [locked, setLocked] = useState(false);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setLocked(l => !l), 1400);
    const slowId = setTimeout(() => setSlow(true), SLOW_START_MS);
    return () => {
      clearInterval(id);
      clearTimeout(slowId);
    };
  }, []);
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-8 px-6 text-center" style={{ background: 'var(--bg)' }} role="status" aria-label={t('app.loading')}>
      <Logo size={96} locked={locked} />
      {slow && (
        <p className="text-sm max-w-xs leading-relaxed" style={{ color: 'var(--muted)' }} aria-live="polite">
          {t('app.slowStart')}
        </p>
      )}
    </div>
  );
}

export default function App() {
  const { showToast } = useToast();
  const { t } = useI18n();
  const { themeId, setThemeId } = useTheme();
  const [tab, go] = useRoute(); // the current page comes from the URL

  const [booting, setBooting] = useState(true);
  const [auth, setAuth] = useState(null); // 'signin' | 'signup' while the sign-in modal is open

  // tell the user when saving failed (the setter has already rolled the value back)
  const syncFailed = useCallback(error => showToast(t('app.toast.syncFailed', { reason: api.errorText(error, t) })), [showToast, t]);

  // --- keep the data that lives on the server: each setter saves its own change (see lib/useSyncedState.js) ---
  const [user, setUser] = useSyncedState(null, (next, prev) =>
    next && prev && (next.name !== prev.name || next.major !== prev.major) ? api.updateProfile({ name: next.name, major: next.major }) : null,
  syncFailed);
  const [rhythm, setRhythm] = useSyncedState('classic', next => api.updateSettings({ rhythm: next }), syncFailed);
  const [prefs, setPrefs] = useSyncedState([], next => api.updateSettings({ prefs: next }), syncFailed);
  const [preferences, setPreferences] = useSyncedState(DEFAULT_PREFERENCES, next => api.updateSettings({ preferences: next }), syncFailed);
  const [equipped, setEquipped] = useSyncedState({}, next => api.updateSettings({ equipped: next }), syncFailed);
  const [subjects, setSubjects] = useSyncedState(DEFAULT_SUBJECTS, next => api.setSubjects(next), syncFailed);
  const [catName, setCatName] = useSyncedState(DEFAULT_CAT_NAME, next => api.renameCat(next), syncFailed);
  const [customTimer, setCustomTimer] = useSyncedState(null, next => (next ? api.setCustomTimer(next) : api.deleteCustomTimer()), syncFailed);
  const [feeds, setFeeds] = useState([]); // timestamps of the fish given to the cat
  const [fur, setFur] = useSyncedState(DEFAULT_FUR, next => api.setCatFur(next), syncFailed);
  const [sessionActive, setSessionActive] = useState(false); // a focus session is in progress (the logo "locks")

  const savedThemeRef = useRef(null); // the theme the server has, so only real changes are saved

  // apply the server's answer after a session change: new achievements, and a theme or items locked again
  const applyProgress = useCallback(
    progress => {
      if (!progress) return;
      for (const id of progress.newlyUnlocked || []) {
        showToast(t('app.toast.achievement', { name: t(`ach.${id}`) }), { tone: 'success', duration: 6000 });
      }
      if (progress.equipped) setEquipped(progress.equipped, { sync: false });
      if (progress.themeId && progress.themeId !== savedThemeRef.current) {
        savedThemeRef.current = progress.themeId;
        setThemeId(progress.themeId);
      }
    },
    [setEquipped, setThemeId, showToast, t],
  );

  const { sessions, setSessions, addSession, editSession, deleteSession } = useSessions({ customTimer, applyProgress, syncFailed });

  // put the server state on screen (after sign-in or a reload)
  const applyState = useCallback(
    state => {
      const quiet = { sync: false };
      setUser(state.user, quiet);
      setRhythm(state.settings.rhythm, quiet);
      setPrefs(state.settings.prefs, quiet);
      setPreferences({ ...DEFAULT_PREFERENCES, ...state.settings.preferences }, quiet);
      setEquipped(state.settings.equipped, quiet);
      setSubjects(state.subjects, quiet);
      setCatName(state.catName, quiet);
      setFur(state.catFur || DEFAULT_FUR, quiet);
      setCustomTimer(state.customTimer, quiet);
      setSessions(state.sessions);
      setFeeds(state.feeds);
      savedThemeRef.current = state.settings.themeId;
      setThemeId(state.settings.themeId);

      // keep the time zone up to date, because achievements use the user's local clock
      const tz = api.browserTimezone();
      if (tz && tz !== state.settings.timezone) api.updateSettings({ timezone: tz }).catch(() => {});
    },
    [setUser, setRhythm, setPrefs, setPreferences, setEquipped, setSubjects, setCatName, setCustomTimer, setSessions, setThemeId],
  );

  // clear everything from the screen after a sign-out (by the user or by the server)
  const clearState = useCallback(() => {
    const quiet = { sync: false };
    setUser(null, quiet);
    setRhythm('classic', quiet);
    setPrefs([], quiet);
    setPreferences(DEFAULT_PREFERENCES, quiet);
    setEquipped({}, quiet);
    setSubjects(DEFAULT_SUBJECTS, quiet);
    setCatName(DEFAULT_CAT_NAME, quiet);
    setCustomTimer(null, quiet);
    setSessions([]);
    setFeeds([]);
    savedThemeRef.current = null;
    setThemeId(DEFAULT_THEME_ID);
    resetLocalTimer();
  }, [setUser, setRhythm, setPrefs, setPreferences, setEquipped, setSubjects, setCatName, setCustomTimer, setSessions, setThemeId]);

  // check on the first load whether someone is signed in (cookie), and if so, load their data
  useEffect(() => {
    let cancelled = false;
    api
      .getState({ quiet: true })
      .then(state => !cancelled && applyState(state))
      .catch(error => {
        if (!cancelled && error.status !== 401 && error.status !== 403) showToast(t('app.toast.loadFailed', { reason: api.errorText(error, t) }));
      })
      .finally(() => !cancelled && setBooting(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once on start
  }, []);

  // sign out on screen when the sign-in expires or the account is suspended while the app is open
  useEffect(() => {
    api.setUnauthorizedHandler(() => {
      clearState();
      go('landing');
      showToast(t('app.toast.sessionExpired'));
    });
    return () => api.setUnauthorizedHandler(null);
  }, [clearState, go, showToast, t]);

  // save the theme on the server when the user picks one (ThemePicker calls setThemeId)
  useEffect(() => {
    if (!user || !savedThemeRef.current || themeId === savedThemeRef.current) return;
    const previous = savedThemeRef.current;
    savedThemeRef.current = themeId;
    api.updateSettings({ themeId }).catch(error => {
      savedThemeRef.current = previous;
      setThemeId(previous);
      syncFailed(error);
    });
  }, [themeId, user, setThemeId, syncFailed]);

  // keep a theme only while its achievement holds (e.g. after deleting sessions), otherwise go back to the default
  // (the server checks the same rule and answers with the theme to use)
  useEffect(() => {
    if (user && !unlockedThemeIds(sessions).has(themeId)) setThemeId(DEFAULT_THEME_ID);
  }, [user, sessions, themeId, setThemeId]);

  // send signed-out visitors to the landing page, and signed-in users from "/" to Study
  // (the landing page stays reachable for them at /about); the URL is corrected too
  const blocked = !user && PROTECTED_TABS.includes(tab);
  const redirectHome = user && tab === 'landing';
  const notAdmin = tab === 'admin' && user?.role !== 'admin'; // the server checks the permission too
  const currentTab = blocked ? 'landing' : redirectHome || notAdmin ? 'focus' : tab;
  useEffect(() => {
    if (!booting && currentTab !== tab) go(currentTab, { replace: true });
  }, [booting, currentTab, tab, go]);

  // move the late-night window and the quiet hours with the chronotype from onboarding
  const chronotype = chronotypeOf(prefs);
  const studyPreferences = { ...preferences, chronotype };

  // dim the app during the quiet hours (checked again every minute)
  const [quietNow, setQuietNow] = useState(() => isQuietHours(new Date(), chronotype));
  useEffect(() => {
    const check = () => setQuietNow(isQuietHours(new Date(), chronotype));
    check();
    const id = setInterval(check, 60 * 1000);
    return () => clearInterval(id);
  }, [chronotype]);
  const dimmed = preferences.quiet && quietNow;

  const openAuth = mode => (user ? go('focus') : setAuth(mode));

  // feed the cat one fish; returns true if it worked (Sanctuary shows the hearts only then)
  const feedCat = async () => {
    try {
      const { feeds: saved, progress } = await api.feedCat();
      setFeeds(saved);
      applyProgress(progress); // a feed can bring a cat-care achievement (and a new fur colour)
      return true;
    } catch (error) {
      showToast(api.errorText(error, t));
      return false;
    }
  };

  // ---------- Sign up, sign in, sign out ----------
  // throw the errors on to AuthModal, which shows them in the form

  const signUp = async form => {
    await api.register(form);
    resetLocalTimer();
    applyState(await api.getState());
    setAuth(null);
    go('onboarding');
    showToast(t('app.toast.welcome', { name: form.name }), { tone: 'success' });
  };

  const signIn = async form => {
    await api.login(form);
    resetLocalTimer();
    const state = await api.getState();
    applyState(state);
    setAuth(null);
    go(state.settings.onboarded ? 'focus' : 'onboarding');
    showToast(t('app.toast.welcomeBack', { name: state.user.name }), { tone: 'success' });
  };

  const signOut = async () => {
    await api.logout().catch(() => {}); // sign out on screen even if the server is unreachable
    clearState();
    go('landing');
    showToast(t('app.toast.signedOut'));
  };

  // clear the screen after the user deleted their own account (Settings): everything is gone on the server too
  const accountDeleted = () => {
    clearState();
    go('landing');
    showToast(t('settings.account.deleted'));
  };

  const finishOnboarding = useCallback(() => {
    api.updateSettings({ onboarded: true }).catch(() => {});
    go('focus');
  }, [go]);

  if (booting) return <BootScreen />;

  return (
    <div className="min-h-screen relative" style={{ background: 'var(--bg)', color: 'var(--text)' }}>
      {/* hide the navigation during onboarding, the steps lead the user through */}
      {currentTab !== 'onboarding' && <Navbar tab={currentTab} go={go} user={user} openAuth={openAuth} streak={dayStreak(sessions)} onSignOut={signOut} locked={!!user && sessionActive} />}

      <main className={`relative z-10 ${currentTab === 'onboarding' ? 'pt-12' : 'pt-24'} pb-12`}>
        {/* show a fallback inside the crashed page and keep the navigation working; reset on page change (key) */}
        <ErrorBoundary
          key={currentTab}
          fallback={({ reset }) => <ErrorScreen onRetry={reset} onHome={user ? () => go('focus') : undefined} />}
        >
          {/* never keep the previous page on screen while something loads lazily (e.g. the 3D cat) */}
          {/* keep the page's height while a page's code loads, so the footer does not jump up (no layout shift) */}
          <Suspense fallback={<div className="min-h-screen" />}>
            {(currentTab === 'landing' || currentTab === 'about') && (
              <Landing go={() => openAuth('signup')} ctaLabel={user ? t('landing.open') : t('nav.getStarted')} catName={catName} purr={!user || preferences.purr} fur={user ? fur : DEFAULT_FUR} />
            )}
            {currentTab === 'focus' && (
              <FocusHub
                onSessionActiveChange={setSessionActive}
                subjects={subjects}
                rhythm={rhythm}
                customTimer={customTimer}
                setCustomTimer={setCustomTimer}
                catName={catName}
                sessions={sessions}
                feeds={feeds}
                preferences={studyPreferences}
                equipped={equipped}
                fur={fur}
                onSessionComplete={addSession}
                go={go}
              />
            )}
            {currentTab === 'stats' && (
              <Analytics sessions={sessions} feeds={feeds} subjectList={subjects} go={go} onEditSession={editSession} onDeleteSession={deleteSession} />
            )}
            {currentTab === 'settings' && (
              <Settings
                subjects={subjects}
                setSubjects={setSubjects}
                rhythm={rhythm}
                setRhythm={setRhythm}
                user={user}
                setUser={setUser}
                catName={catName}
                setCatName={setCatName}
                onSignOut={signOut}
                onAccountDeleted={accountDeleted}
                preferences={preferences}
                setPreferences={setPreferences}
                prefs={prefs}
                setPrefs={setPrefs}
              />
            )}
            {currentTab === 'sanctuary' && (
              <Sanctuary catName={catName} sessions={sessions} feeds={feeds} onFeed={feedCat} equipped={equipped} setEquipped={setEquipped} fur={fur} setFur={setFur} purr={preferences.purr} />
            )}
            {currentTab === 'admin' && <AdminPanel user={user} />}
            {currentTab === 'onboarding' && (
              <Onboarding setRhythm={setRhythm} setPrefs={setPrefs} setCatName={setCatName} done={finishOnboarding} />
            )}
            {currentTab === 'notFound' && <NotFound go={go} signedIn={!!user} catName={catName} />}
          </Suspense>
        </ErrorBoundary>
      </main>

      {currentTab !== 'onboarding' && <Footer go={go} user={user} openAuth={openAuth} />}

      {dimmed && <div className="quiet-dim" aria-hidden="true" />}

      {auth && <AuthModal mode={auth} setMode={setAuth} close={() => setAuth(null)} onSignIn={signIn} onSignUp={signUp} />}
    </div>
  );
}
