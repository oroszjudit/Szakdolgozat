import React, { useState, useEffect, useRef } from 'react';
import Navbar from './components/Navbar';
import Landing from './components/Landing';
import FocusHub from './components/FocusHub';
import Analytics from './components/Analytics';
import Settings from './components/Settings';
import AuthModal from './components/AuthModal';
import Onboarding from './components/Onboarding';
import { Aurora } from './components/Liquid';

const STORAGE_KEYS = {
  USER: 'catslock_user',
  RHYTHM: 'catslock_rhythm',
  SUBJECTS: 'catslock_subjects',
  PREFS: 'catslock_prefs',
  ACTIVE_TAB: 'catslock_tab',
};

const DEFAULT_SUBJECTS = ['Mathematics', 'Computer Science', 'Thesis', 'Statistics'];

export default function App() {
  const [tab, setTab] = useState(() => {
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_TAB) || 'landing';
  });

  const [rhythm, setRhythm] = useState(() => {
    return localStorage.getItem(STORAGE_KEYS.RHYTHM) || 'classic';
  });

  const [subjects, setSubjects] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SUBJECTS);
    try {
      return saved ? JSON.parse(saved) : DEFAULT_SUBJECTS;
    } catch {
      return DEFAULT_SUBJECTS;
    }
  });

  const [prefs, setPrefs] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PREFS);
    try {
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.USER);
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [auth, setAuth] = useState(null);
  const registry = useRef({});

  // Automatikus perzisztencia LocalStorage-be
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_TAB, tab);
  }, [tab]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.RHYTHM, rhythm);
  }, [rhythm]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SUBJECTS, JSON.stringify(subjects));
  }, [subjects]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PREFS, JSON.stringify(prefs));
  }, [prefs]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.USER);
    }
  }, [user]);

  const go = k => {
    setTab(k);
    window.scrollTo(0, 0);
  };

  const openAuth = m => (user ? go('focus') : setAuth(m));

  const signUp = u => {
    registry.current[u.email] = u;
    setUser(u);
    setAuth(null);
    go('onboarding');
  };

  const signIn = ({ email }) => {
    const local = email.split('@')[0];
    const signedUser = registry.current[email] || {
      name: local.charAt(0).toUpperCase() + local.slice(1),
      email,
      major: '',
    };
    setUser(signedUser);
    setAuth(null);
    go('focus');
  };

  const signOut = () => {
    setUser(null);
    go('landing');
  };

  return (
    <div className="min-h-screen relative" style={{ background: 'var(--bg)' }}>
      {/* SVG gooey filter a háttéreffektekhez */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <filter id="goo" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="22" result="b" />
            <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -10" />
          </filter>
        </defs>
      </svg>

      <Aurora />
      <Navbar tab={tab} go={go} user={user} openAuth={openAuth} />

      <div className="relative z-10 pt-24">
        {tab === 'landing' && <Landing go={() => openAuth('signup')} />}
        {tab === 'focus' && <FocusHub subjects={subjects} rhythm={rhythm} />}
        {tab === 'stats' && <Analytics />}
        {tab === 'settings' && (
          <Settings
            subjects={subjects}
            setSubjects={setSubjects}
            rhythm={rhythm}
            setRhythm={setRhythm}
            user={user}
            onSignOut={signOut}
          />
        )}
        {tab === 'onboarding' && user && (
          <Onboarding setRhythm={setRhythm} setPrefs={setPrefs} done={() => go('focus')} />
        )}
      </div>

      {auth && (
        <AuthModal
          mode={auth}
          setMode={setAuth}
          close={() => setAuth(null)}
          onSignIn={signIn}
          onSignUp={signUp}
        />
      )}
    </div>
  );
}