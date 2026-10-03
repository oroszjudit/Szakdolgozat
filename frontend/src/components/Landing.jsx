import React, { useState, useRef } from 'react';
import Cat from './Cat';
import { Liquid } from './Liquid';

function GlowCard({ t, d }) {
  const ref = useRef();
  const [rp, setRp] = useState(null);
  const pos = e => {
    const r = ref.current.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const move = e => {
    const [x, y] = pos(e);
    ref.current.style.setProperty("--mx", x + "px");
    ref.current.style.setProperty("--my", y + "px");
  };
  const enter = e => {
    const [x, y] = pos(e);
    setRp({ x, y, k: Date.now() });
    move(e);
  };
  return (
    <div ref={ref} onMouseMove={move} onMouseEnter={enter} className="gc card p-5" style={{ borderRadius: 16 }}>
      <div className="sheen" />
      {rp && <span key={rp.k} className="rip" style={{ left: rp.x, top: rp.y }} />}
      <div className="relative">
        <div className="text-sm font-semibold" style={{ color: "var(--lime)" }}>{t}</div>
        <p className="text-xs mt-3 leading-relaxed">{d}</p>
      </div>
    </div>
  );
}

const Bar = ({ label, val, icon }) => (
  <div>
    <div className="flex justify-between text-xs mb-1.5" style={{ color: "var(--muted)" }}>
      <span>{icon} {label}</span>
      <span>{Math.round(val)}%</span>
    </div>
    <div className="h-2.5 rounded-full" style={{ background: "#2a1a24" }}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: val + "%", background: "linear-gradient(90deg,#7d7a3e,#a9bd4f)" }} />
    </div>
  </div>
);

const Section = ({ title, sub, children }) => (
  <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-24">
    <h2 className="disp text-3xl sm:text-4xl" style={{ color: "var(--cream)" }}>{title}</h2>
    <p className="mt-2 mb-8 max-w-xl text-sm leading-relaxed" style={{ color: "var(--muted)" }}>{sub}</p>
    {children}
  </section>
);

const STYLES = {
  Pomodoro: { blurb: "Short, steady sprints with built-in rests. Good when a topic feels big and you need to start.", seg: [[25, 1], [5, 0], [25, 1], [5, 0], [25, 1], [5, 0], [25, 1], [15, 0]], note: "4 rounds, then a 15 min break" },
  "Deep Work": { blurb: "One long block with a single short pause. Made for proofs, writing and debugging.", seg: [[50, 1], [10, 0]], note: "50 min focus, 10 min rest" },
  Flow: { blurb: "No fixed clock. Laci tracks your pace and only nudges you when you start to fade.", seg: [[70, 1], [8, 0], [40, 1]], note: "Open-ended, adapts to you" },
};

export default function Landing({ go }) {
  const [style, setStyle] = useState("Pomodoro");
  const [pets, setPets] = useState(0);
  const [quiet, setQuiet] = useState(true);
  const s = STYLES[style];
  const tot = s.seg.reduce((a, b) => a + b[0], 0);

  return (
    <div className="pb-32">
      <header className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="relative overflow-hidden card flex flex-col items-center justify-center text-center px-6 py-28 sm:py-40" style={{ borderRadius: 28, background: "rgba(21,11,18,.35)" }}>
          <Liquid />
          <h1 className="disp relative text-6xl sm:text-8xl md:text-9xl" style={{ color: "var(--cream)", letterSpacing: ".08em" }}>CATSLOCK</h1>
          <p className="relative mt-8 max-w-xl text-base sm:text-lg" style={{ color: "#b7c05c" }}>A personal study environment that adapts to you, with a virtual companion that grows alongside your progress.</p>
          <button className="lime relative mt-8 px-7 py-3 text-sm" onClick={go}>Get started</button>
        </div>
        <div className="grid sm:grid-cols-3 gap-4 mt-8">
          {[
            ["Personalized focus", "Sessions tailored to your subject, preferences and past study patterns."],
            ["Study companion", "A virtual cat that reacts to your progress and keeps you company through every session."],
            ["Progress that rewards", "Streaks, achievements and clear insights that make improvement visible."]
          ].map(([t, d]) => <GlowCard key={t} t={t} d={d} />)}
        </div>
      </header>

      <Section title="Timers that match how you learn" sub="Pick a rhythm. You can switch any time without losing your session.">
        <div className="grid lg:grid-cols-[1fr_1.4fr] gap-4">
          <div className="flex lg:flex-col gap-3 overflow-x-auto">
            {Object.keys(STYLES).map(k => (
              <button key={k} onClick={() => setStyle(k)} className="card p-5 text-left flex-1 min-w-[150px]" style={style === k ? { borderColor: "var(--lime)", background: "#242013" } : {}}>
                <div className="disp text-xl" style={{ color: style === k ? "var(--lime)" : "var(--cream)" }}>{k}</div>
                <div className="text-xs mt-1" style={{ color: "var(--muted)" }}>{STYLES[k].note}</div>
              </button>
            ))}
          </div>
          <div className="card p-6 sm:p-8 flex flex-col justify-between gap-8">
            <p className="text-sm leading-relaxed max-w-md">{s.blurb}</p>
            <div>
              <div className="flex gap-1.5 h-12">
                {s.seg.map(([m, f], i) => (
                  <div key={style + i} className="rounded-xl flex items-center justify-center text-[11px] font-semibold transition-all" style={{ flex: m / tot, background: f ? "var(--lime)" : "#2c1d27", color: f ? "var(--ink)" : "var(--muted)" }}>
                    {m}m
                  </div>
                ))}
              </div>
              <div className="flex gap-4 mt-3 text-xs" style={{ color: "var(--muted)" }}>
                <span><span style={{ color: "var(--lime)" }}>■</span> Focus</span>
                <span>■ Rest</span>
              </div>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Meet Laci, your study cat" sub="She naps while you work, perks up when you start, and gets happier with every session you finish.">
        <div className="grid md:grid-cols-[1.2fr_1fr] gap-4">
          <div className="card relative overflow-hidden p-6 flex flex-col items-center" style={{ minHeight: 320 }}>
            <div className="glow" style={{ width: 300, height: 220, top: 20, left: "25%", background: "#7d7a3e", opacity: .45 }} />
            <div className="relative w-56 h-52">
              <Cat mood={pets > 0 ? "awake" : "rest"} onPet={() => setPets(p => p + 1)} />
            </div>
            <div className="relative text-xs mt-2" style={{ color: "var(--muted)" }}>
              {pets > 0 ? `Purr count: ${pets}. Laci is awake now.` : "Tap Laci to wake her up. Your 3D cat will live here."}
            </div>
          </div>
          <div className="card p-6 flex flex-col gap-5 justify-center">
            <Bar icon="🐟" label="Fullness" val={Math.min(100, 60 + pets * 4)} />
            <Bar icon="💚" label="Happiness" val={Math.min(100, 70 + pets * 6)} />
            <p className="text-xs leading-relaxed" style={{ color: "var(--muted)" }}>Her mood follows your habits: regular breaks keep her relaxed, long skipped sessions make her sleepy.</p>
          </div>
        </div>
      </Section>

      <Section title="Rewards that make progress visible" sub="Every focused block earns something small. Keep a streak going to unlock things for her sanctuary.">
        <div className="grid md:grid-cols-3 gap-4">
          <div className="card p-6">
            <div className="text-sm font-semibold" style={{ color: "var(--lime)" }}>Treats</div>
            <div className="flex gap-3 mt-5 text-3xl">
              {["🐟", "🐟", "🥛", "🧶"].map((e, i) => (
                <div key={i} className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: "#2a1a24" }}>{e}</div>
              ))}
            </div>
            <p className="text-xs mt-4" style={{ color: "var(--muted)" }}>1 fish per finished focus session.</p>
          </div>
          <div className="card p-6">
            <div className="text-sm font-semibold" style={{ color: "var(--lime)" }}>Streak: 5 days</div>
            <div className="flex gap-2 mt-5">
              {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                <div key={i} className="flex-1 text-center">
                  <div className="aspect-square rounded-full flex items-center justify-center text-sm" style={{ background: i < 5 ? "var(--lime)" : "#2a1a24" }}>{i < 5 ? "🔥" : ""}</div>
                  <div className="text-[10px] mt-1.5" style={{ color: "var(--muted)" }}>{d}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="card p-6">
            <div className="text-sm font-semibold" style={{ color: "var(--lime)" }}>Unlocks</div>
            {[["Sunlit window", 80], ["Knit cushion", 45], ["Wizard hat", 10]].map(([n, p]) => (
              <div key={n} className="mt-4">
                <div className="flex justify-between text-xs mb-1.5">
                  <span>{n}</span>
                  <span style={{ color: "var(--muted)" }}>{p}%</span>
                </div>
                <div className="h-2 rounded-full" style={{ background: "#2a1a24" }}>
                  <div className="h-full rounded-full" style={{ width: p + "%", background: "var(--lime)" }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      <Section title="Healthy study hours" sub="Late nights add up. Catslock notices when you study in the small hours and helps you stop before it costs you tomorrow.">
        <div className="card p-6 sm:p-8 grid md:grid-cols-[1.4fr_1fr] gap-8 items-center">
          <div>
            <div className="grid grid-cols-12 gap-1.5">
              {Array.from({ length: 24 }, (_, h) => {
                const late = quiet && (h >= 0 && h < 5 || h === 23);
                return (
                  <div key={h} className="aspect-[1/1.3] rounded-lg flex items-end justify-center pb-1 text-[10px] transition-colors" style={{ background: late ? "#5a2b3b" : h >= 8 && h <= 20 ? "#3f4222" : "#2a1a24", color: late ? "#e5b3b3" : "var(--muted)" }}>
                    {h}
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-4 mt-4 text-xs" style={{ color: "var(--muted)" }}>
              <span style={{ color: "#a9bd4f" }}>■ Usual study time</span>
              <span style={{ color: "#d98a9a" }}>■ Quiet hours</span>
            </div>
            <button onClick={() => setQuiet(!quiet)} className={"pill on mt-6 px-4 py-2 text-sm " + (quiet ? "" : "!bg-transparent !text-[#a5a06a] !font-normal")}>
              {quiet ? "Quiet hours on" : "Quiet hours off"}
            </button>
          </div>
          <div className="rounded-2xl p-5 transition-opacity" style={{ background: "#2a1a24", opacity: quiet ? 1 : .4 }}>
            <div className="text-xs mb-3" style={{ color: "var(--muted)" }}>Laci, 1:40 AM</div>
            <p className="text-sm leading-relaxed">You have studied for 2 hours past midnight. Save your progress and rest? Your streak stays safe if you finish tomorrow.</p>
            <div className="flex gap-2 mt-4">
              <span className="lime px-4 py-2 text-xs">Save and sleep</span>
              <span className="pill px-4 py-2 text-xs">10 more min</span>
            </div>
          </div>
        </div>
      </Section>
    </div>
  );
}