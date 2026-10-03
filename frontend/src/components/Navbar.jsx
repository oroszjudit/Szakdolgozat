import React, { useRef, useState, useEffect, useLayoutEffect } from 'react';

const Logo = () => (
  <svg width="18" height="14" viewBox="0 0 18 14" fill="none">
    <path d="M1 1l5 6-5 6V1zM17 1l-5 6 5 6V1z" fill="#4fae95" />
  </svg>
);

const TABS = [
  ["landing", "Landing", "Landing"],
  ["focus", "Focus Hub", "Focus"],
  ["stats", "Analytics", "Analytics"],
  ["settings", "Sanctuary & Settings", "Settings"]
];

const initials = n => n.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?";

export default function Navbar({ tab, go, user, openAuth }) {
  const box = useRef();
  const btn = useRef({});
  const [pos, setPos] = useState({ l: 0, w: 0 });

  const measure = () => {
    const el = btn.current[tab];
    if (el) setPos({ l: el.offsetLeft, w: el.offsetWidth });
  };

  useLayoutEffect(measure, [tab]);

  useEffect(() => {
    if (!box.current) return;
    const ro = new ResizeObserver(measure);
    ro.observe(box.current);
    if (document.fonts) document.fonts.ready.then(measure);
    return () => ro.disconnect();
  }, [tab]);

  return (
    <header className="fixed inset-x-0 z-50 px-3 sm:px-6" style={{ top: "calc(12px + env(safe-area-inset-top,0px))" }}>
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-2 sm:gap-4 rounded-full pl-4 pr-2 py-2 backdrop-blur-md" style={{ background: "rgba(30,17,26,0.75)", border: "1px solid var(--line)", boxShadow: "0 10px 40px rgba(0,0,0,.35)" }}>
        <button onClick={() => go("landing")} className="flex items-center gap-2 text-sm font-semibold shrink-0" aria-label="Catslock home">
          <Logo />
          <span className="hidden md:inline">CATSLOCK</span>
        </button>

        <nav aria-label="Main" className="min-w-0 overflow-x-auto">
          <div ref={box} className="relative inline-flex p-1 rounded-full" style={{ background: "rgba(21,11,18,.55)" }}>
            <span
              className="absolute rounded-full"
              style={{
                left: pos.l,
                width: pos.w,
                top: 4,
                bottom: 4,
                opacity: TABS.some(x => x[0] === tab) ? 1 : 0,
                background: "var(--lime)",
                boxShadow: "0 0 18px rgba(169,189,79,.35)",
                transition: "opacity .3s, left .4s cubic-bezier(.5,1.3,.5,1), width .4s cubic-bezier(.5,1.3,.5,1)"
              }}
            />
            {TABS.map(([k, long, short]) => (
              <button
                key={k}
                ref={el => btn.current[k] = el}
                onClick={() => go(k)}
                aria-current={tab === k ? "page" : undefined}
                className="relative z-10 rounded-full px-3 sm:px-4 py-1.5 text-xs sm:text-sm whitespace-nowrap transition-colors duration-300"
                style={{
                  color: tab === k ? "var(--ink)" : "var(--muted)",
                  fontWeight: tab === k ? 600 : 400
                }}
              >
                <span className="hidden lg:inline">{long}</span>
                <span className="lg:hidden">{short}</span>
              </button>
            ))}
          </div>
        </nav>

        {user ? (
          <div className="flex items-center gap-2 shrink-0">
            <div className="pill px-3 py-1.5 text-sm hidden sm:block" style={{ color: "var(--cream)" }} title="Day streak">🔥 5</div>
            <button
              onClick={() => go("settings")}
              className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold"
              style={{ background: "var(--lime)", color: "var(--ink)" }}
              aria-label={"Profile: " + user.name}
            >
              {initials(user.name)}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button onClick={() => openAuth("signin")} className="hidden sm:block text-sm px-3 py-1.5" style={{ color: "var(--muted)" }}>Log in</button>
            <button onClick={() => openAuth("signup")} className="lime hidden sm:block px-5 py-2 text-sm">Get started</button>
            <button onClick={() => openAuth("signin")} className="lime sm:hidden px-4 py-2 text-xs">Log in</button>
          </div>
        )}
      </div>
    </header>
  );
}