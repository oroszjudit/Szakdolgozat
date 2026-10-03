import React, { useState, useEffect } from 'react';
import Cat from './Cat';

const MODES = {
  classic: ["Pomodoro (25m)", 25],
  focused: ["Focused (45m)", 45],
  deep: ["Deep Session (90m)", 90],
  flow: ["Flow (Open)", 0]
};

export default function FocusHub({ subjects, rhythm }) {
  const [mode, setMode] = useState(rhythm);
  const [t, setT] = useState(rhythm === "flow" ? 0 : MODES[rhythm][1] * 60);
  const [run, setRun] = useState(false);
  const [note, setNote] = useState(false);
  const [subject, setSubject] = useState("Thesis");
  const flow = mode === "flow";
  const total = MODES[mode][1] * 60;

  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setT(x => flow ? x + 1 : x - 1), 1000);
    return () => clearInterval(id);
  }, [run, flow]);

  useEffect(() => {
    if (!flow && t <= 0) {
      setRun(false);
      setT(total);
    }
  }, [t, flow, total]);

  const pick = k => {
    setMode(k);
    setRun(false);
    setNote(false);
    setT(k === "flow" ? 0 : MODES[k][1] * 60);
  };

  const mm = String(Math.floor(t / 60)).padStart(2, "0");
  const ss = String(t % 60).padStart(2, "0");
  const sp = run ? "8s" : "16s";

  return (
    <div className="pb-32">
      <main className="relative max-w-6xl mx-auto px-4 sm:px-6 min-h-[calc(100vh-150px)] flex flex-col items-center justify-center">
        <div className="flex flex-wrap justify-center gap-2">
          {Object.entries(MODES).map(([k, [n]]) => (
            <button key={k} onClick={() => pick(k)} className={"pill px-4 py-2 text-sm " + (mode === k ? "on" : "")}>
              {n}
            </button>
          ))}
          <button onClick={() => setNote(!note)} className="pill px-4 py-2 text-sm" style={{ borderStyle: "dashed" }}>Custom Timer</button>
        </div>
        <p className="text-xs mt-3 h-4 text-center" style={{ color: "var(--muted)" }}>
          {note ? "Custom durations are coming soon. You'll set your own focus and break lengths." : ""}
        </p>

        <div className="relative my-10" style={{ width: "min(78vw,380px)", height: "min(78vw,380px)" }}>
          <div className="blob absolute -inset-10" style={{ background: "radial-gradient(circle,#8a8a45,transparent 70%)", filter: "blur(45px)", opacity: .5, "--sp": "20s" }} />
          <div className="blob absolute inset-0" style={{ background: "radial-gradient(circle at 35% 28%,#8d8d47 0%,#5f6030 50%,#2f2a1c 100%)", boxShadow: "0 0 100px 8px rgba(125,122,62,.3), inset 0 0 70px rgba(214,209,192,.1)", "--sp": sp }} />
          <div className="blob absolute inset-4" style={{ border: "1px solid rgba(214,209,192,.16)", animationDirection: "reverse", "--sp": run ? "11s" : "22s" }} />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="disp text-7xl sm:text-8xl" style={{ color: "#ece7d6", letterSpacing: ".05em", fontVariantNumeric: "tabular-nums", textShadow: "0 2px 24px rgba(20,12,10,.5)" }}>{mm}:{ss}</div>
            <div className="text-xs mt-2" style={{ color: "rgba(236,231,214,.75)" }}>{subjects.includes(subject) ? subject : (subjects[0] || "General")}{flow ? " · open session" : ""}</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button className="lime px-10 py-3.5 text-sm min-w-[140px]" onClick={() => setRun(!run)}>
            {run ? "Pause" : (flow ? t > 0 : t < total) ? "Resume" : "Start"}
          </button>
          <button className="pill px-6 py-3.5 text-sm" onClick={() => { setRun(false); setT(flow ? 0 : total); }}>Reset</button>
        </div>

        <div className="flex flex-wrap justify-center gap-2 mt-8">
          {subjects.map(x => (
            <button key={x} onClick={() => setSubject(x)} className="text-sm px-2 py-1 transition-colors" style={{ color: subject === x ? "var(--lime)" : "#6f6560", fontWeight: subject === x ? 600 : 400 }}>
              {x}
            </button>
          ))}
        </div>

        <aside className="relative lg:absolute lg:right-[3%] lg:bottom-4 mt-12 lg:mt-0 w-56 lg:w-72 flex flex-col items-center">
          <div className="glow" style={{ width: 280, height: 200, top: 30, left: "50%", marginLeft: -140, background: "#7d7a3e", opacity: .38 }} />
          <div className="relative w-full" style={{ aspectRatio: "200/190" }}>
            <Cat mood={run ? "focus" : "rest"} />
          </div>
          <div className="relative text-sm mt-1" style={{ color: "#b7c05c" }}>Vibe: {run ? "Focusing" : "Resting"}</div>
        </aside>
      </main>
    </div>
  );
}