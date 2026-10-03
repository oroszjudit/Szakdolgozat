import React, { useState, useEffect } from 'react';
import { LiquidBackdrop } from './Liquid';

const Logo = () => (
  <svg width="18" height="14" viewBox="0 0 18 14" fill="none">
    <path d="M1 1l5 6-5 6V1zM17 1l-5 6 5 6V1z" fill="#4fae95" />
  </svg>
);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COMMON = ["password", "password1", "12345678", "123456789", "qwerty123", "qwertyuiop", "iloveyou", "catslock", "abc12345", "11111111"];

const pwCheck = p => {
  const len = p.length >= 8;
  const mix = /[A-Za-z]/.test(p) && /\d/.test(p);
  const common = !COMMON.includes(p.toLowerCase());
  let score = 0;
  if (len) score++;
  if (mix) score++;
  if (p.length >= 12) score++;
  if ((/[a-z]/.test(p) && /[A-Z]/.test(p)) || /[^A-Za-z0-9]/.test(p)) score++;
  if (!(len && mix && common)) score = Math.min(score, 1);
  return { len, mix, common, ok: len && mix && common, score };
};

const LV = [["", ""], ["Weak", "#c9786f"], ["Fair", "#c7a24a"], ["Good", "#a9bd4f"], ["Strong", "#c4d46a"]];

const Field = ({ id, label, optional, error, right, ...p }) => (
  <div>
    <label htmlFor={id} className="text-xs mb-1.5 block" style={{ color: "var(--muted)" }}>{label}{optional && " (optional)"}</label>
    <div className="fld rounded-full pl-5 pr-2 flex items-center transition" style={{ border: "1px solid " + (error ? "#c9786f" : "var(--line)"), background: "rgba(21,11,18,.55)" }}>
      <input id={id} aria-invalid={!!error} aria-describedby={error ? id + "-e" : undefined} className="flex-1 min-w-0 bg-transparent py-3 text-sm outline-none" style={{ color: "var(--cream)" }} {...p} />
      {right}
    </div>
    <div id={id + "-e"} role="alert" className="text-xs mt-1.5 pl-2 min-h-[16px]" style={{ color: "#e0958a" }}>{error || ""}</div>
  </div>
);

function PwField({ id, label, value, onChange, onBlur, error, auto }) {
  const [show, setShow] = useState(false);
  return (
    <Field
      id={id}
      label={label}
      type={show ? "text" : "password"}
      value={value}
      onChange={e => onChange(e.target.value)}
      onBlur={onBlur}
      error={error}
      autoComplete={auto}
      maxLength={128}
      spellCheck={false}
      right={
        <button type="button" onClick={() => setShow(!show)} aria-pressed={show} aria-label={show ? "Hide password" : "Show password"} className="px-3 py-1.5 text-xs rounded-full" style={{ color: "var(--lime)" }}>
          {show ? "Hide" : "Show"}
        </button>
      }
    />
  );
}

function Strength({ pw }) {
  const c = pwCheck(pw);
  const sc = pw ? Math.max(c.score, 1) : 0;
  const [lab, col] = LV[sc];
  return (
    <div className="-mt-2 mb-4 px-1">
      <div className="flex gap-1.5">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="h-1.5 flex-1 rounded-full transition-all duration-300" style={{ background: i <= sc ? col : "#2a1a24", boxShadow: i <= sc && sc >= 3 ? "0 0 8px " + col : "none" }} />
        ))}
      </div>
      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 mt-2 text-[11px]" style={{ color: "var(--muted)" }} aria-live="polite">
        <span>{pw ? "Strength: " + lab : "Choose a strong password"}</span>
        <span className="flex gap-3">
          {[[c.len, "8+ characters"], [c.mix, "Letters + numbers"], [c.common && !!pw, "Not common"]].map(([ok, t]) => (
            <span key={t} style={{ color: ok ? "var(--lime)" : "var(--muted)" }}>{ok ? "✓" : "○"} {t}</span>
          ))}
        </span>
      </div>
    </div>
  );
}

const Note = () => <p className="text-[11px] text-center mt-4" style={{ color: "#6f6560" }}>Prototype: nothing is sent or stored. Your password never leaves this form.</p>;

function SignUp({ onDone }) {
  const [f, setF] = useState({ name: "", email: "", pw: "", pw2: "", major: "" });
  const [t, setT] = useState({});
  const [busy, setBusy] = useState(false);
  const set = k => v => setF(x => ({ ...x, [k]: v }));
  const blur = k => () => setT(x => ({ ...x, [k]: 1 }));
  const pc = pwCheck(f.pw);
  const nm = f.name.trim();
  const e = {
    name: nm.length < 2 ? "Enter a name (2+ characters)" : "",
    email: !EMAIL_RE.test(f.email.trim()) ? "Enter a valid email address" : "",
    pw: !f.pw ? "Create a password" : !pc.ok ? "Password too weak: use 8+ characters with letters and numbers" + (pc.common ? "" : " (this one is too common)") : "",
    pw2: !f.pw2 ? "Confirm your password" : f.pw2 !== f.pw ? "Passwords do not match" : "",
  };
  const valid = !e.name && !e.email && !e.pw && !e.pw2;
  const vis = k => (t[k] || (k === "pw2" && f.pw2) || (k === "pw" && f.pw && t.pw)) ? e[k] : "";
  const submit = ev => {
    ev.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    const u = { name: nm, email: f.email.trim().toLowerCase(), major: f.major.trim() };
    setF(x => ({ ...x, pw: "", pw2: "" }));
    setTimeout(() => onDone(u), 500);
  };

  return (
    <form onSubmit={submit} noValidate>
      <Field id="su-name" label="Name or nickname" value={f.name} onChange={x => set("name")(x.target.value)} onBlur={blur("name")} error={vis("name")} autoComplete="name" maxLength={40} autoFocus />
      <Field id="su-email" label="Email address" type="email" inputMode="email" value={f.email} onChange={x => set("email")(x.target.value)} onBlur={blur("email")} error={vis("email")} autoComplete="email" maxLength={254} />
      <PwField id="su-pw" label="Password" value={f.pw} onChange={set("pw")} onBlur={blur("pw")} error={vis("pw")} auto="new-password" />
      <Strength pw={f.pw} />
      <PwField id="su-pw2" label="Confirm password" value={f.pw2} onChange={set("pw2")} onBlur={blur("pw2")} error={vis("pw2")} auto="new-password" />
      <Field id="su-major" label="Field of study" optional value={f.major} onChange={x => set("major")(x.target.value)} placeholder="e.g. Computer Science" autoComplete="off" maxLength={60} />
      <button type="submit" disabled={!valid || busy} className="lime w-full py-3.5 text-sm mt-1 disabled:opacity-40 disabled:cursor-not-allowed">
        {busy ? "Creating your account..." : "Create Account & Continue"}
      </button>
      <Note />
    </form>
  );
}

function SignIn({ onDone }) {
  const [f, setF] = useState({ email: "", pw: "", remember: false });
  const [t, setT] = useState({});
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const e = { email: !EMAIL_RE.test(f.email.trim()) ? "Enter a valid email address" : "", pw: !f.pw ? "Enter your password" : "" };
  const valid = !e.email && !e.pw;
  const submit = ev => {
    ev.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    const email = f.email.trim().toLowerCase();
    setF(x => ({ ...x, pw: "" }));
    setTimeout(() => onDone({ email, remember: f.remember }), 400);
  };

  return (
    <form onSubmit={submit} noValidate>
      <Field id="si-email" label="Email address" type="email" inputMode="email" value={f.email} onChange={x => setF({ ...f, email: x.target.value })} onBlur={() => setT(x => ({ ...x, email: 1 }))} error={t.email ? e.email : ""} autoComplete="email" maxLength={254} autoFocus />
      <PwField id="si-pw" label="Password" value={f.pw} onChange={v => setF({ ...f, pw: v })} onBlur={() => setT(x => ({ ...x, pw: 1 }))} error={t.pw ? e.pw : ""} auto="current-password" />
      <div className="flex items-center justify-between text-xs mb-5 -mt-1">
        <label className="flex items-center gap-2 cursor-pointer" style={{ color: "var(--muted)" }}>
          <input type="checkbox" checked={f.remember} onChange={x => setF({ ...f, remember: x.target.checked })} style={{ accentColor: "#a9bd4f" }} />
          Remember me
        </label>
        <button type="button" onClick={() => setForgot(true)} style={{ color: "var(--lime)" }}>Forgot password?</button>
      </div>
      {forgot && <p className="text-xs mb-4 text-center" style={{ color: "var(--muted)" }} role="status">Password reset will be available once accounts are connected.</p>}
      <button type="submit" disabled={!valid || busy} className="lime w-full py-3.5 text-sm disabled:opacity-40 disabled:cursor-not-allowed">
        {busy ? "Signing in..." : "Sign in"}
      </button>
      <Note />
    </form>
  );
}

export default function AuthModal({ mode, setMode, close, onSignIn, onSignUp }) {
  useEffect(() => {
    const k = e => e.key === "Escape" && close();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [close]);

  const up = mode === "signup";
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={up ? "Create account" : "Sign in"}>
      <LiquidBackdrop wash={0.35} />
      <div className="absolute inset-0 overflow-y-auto flex px-4 py-8" onMouseDown={e => e.target === e.currentTarget && close()}>
        <div className="card relative z-10 w-full max-w-md m-auto p-6 sm:p-8" style={{ borderRadius: 30, background: "rgba(30,17,26,0.85)", border: "1px solid var(--line)", boxShadow: "0 30px 90px rgba(0,0,0,.5),0 0 80px rgba(125,122,62,.18)" }}>
          <button onClick={close} aria-label="Close" className="absolute top-4 right-4 w-9 h-9 rounded-full pill text-lg leading-none">×</button>
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Logo />CATSLOCK
          </div>
          <h2 className="disp text-3xl mt-5">{up ? "Create your account" : "Welcome back"}</h2>
          <p className="text-sm mt-1 mb-5" style={{ color: "var(--muted)" }}>{up ? "Set up your cozy study space." : "Laci kept your spot warm."}</p>
          <div className="flex p-1 rounded-full mb-6" style={{ background: "rgba(21,11,18,.55)" }} role="tablist">
            {[["signin", "Sign in"], ["signup", "Create account"]].map(([k, n]) => (
              <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)} className={"pill flex-1 py-2 text-sm border-transparent " + (mode === k ? "on" : "")}>
                {n}
              </button>
            ))}
          </div>
          {up ? <SignUp key="u" onDone={onSignUp} /> : <SignIn key="i" onDone={onSignIn} />}
          <button onClick={close} className="block mx-auto mt-5 text-xs" style={{ color: "var(--muted)" }}>← Back to landing</button>
        </div>
      </div>
    </div>
  );
}