import React, { useState, useRef } from 'react';
import Navbar from './components/Navbar';
import Landing from './components/Landing';
import FocusHub from './components/FocusHub';
import Analytics from './components/Analytics';
import Settings from './components/Settings';
import AuthModal from './components/AuthModal';
import Onboarding from './components/Onboarding';
import { Aurora } from './components/Liquid';

export default function App() {
  const [tab, setTab] = useState("landing");
  const [rhythm, setRhythm] = useState("classic");
  const [subjects, setSubjects] = useState(["Mathematics", "Computer Science", "Thesis", "Statistics"]);
  const [auth, setAuth] = useState(null);
  const [prefs, setPrefs] = useState([]);
  const [user, setUser] = useState(null);
  const registry = useRef({});

  const go = k => {
    setTab(k);
    window.scrollTo(0, 0);
  };

  const openAuth = m => user ? go("focus") : setAuth(m);

  const signUp = u => {
    registry.current[u.email] = u;
    setUser(u);
    setAuth(null);
    go("onboarding");
  };

  const signIn = ({ email }) => {
    const local = email.split("@")[0];
    setUser(registry.current[email] || {
      name: local.charAt(0).toUpperCase() + local.slice(1),
      email,
      major: ""
    });
    setAuth(null);
    go("focus");
  };

  const signOut = () => {
    setUser(null);
    go("landing");
  };

  return (
    <div className="min-h-screen relative" style={{ background: "var(--bg)" }}>
      {/* SVG gooey filter for smooth liquid morphing */}
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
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
        {tab === "landing" && <Landing go={() => openAuth("signup")} />}
        {tab === "focus" && <FocusHub subjects={subjects} rhythm={rhythm} />}
        {tab === "stats" && <Analytics />}
        {tab === "settings" && (
          <Settings
            subjects={subjects}
            setSubjects={setSubjects}
            rhythm={rhythm}
            setRhythm={setRhythm}
            user={user}
            onSignOut={signOut}
          />
        )}
        {tab === "onboarding" && user && (
          <Onboarding
            setRhythm={setRhythm}
            setPrefs={setPrefs}
            done={() => go("focus")}
          />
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