import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import ModalBackdrop from './modal/ModalBackdrop';
import DiscardPrompt from './modal/DiscardPrompt';
import useBodyScrollLock from './modal/useBodyScrollLock';
import useCloseGuard from './modal/useCloseGuard';
import PasswordToggle from './ui/PasswordToggle';
import Logo from './Logo';
import RequiredMark from './RequiredMark';
import { FluidCard } from './fluid';
import { useI18n } from '../i18n';
import { errorText } from '../lib/api';
import { EMAIL_RE, MAJOR_MAX, NAME_MAX, NAME_RE, PASSWORD_MAX, cleanText, passwordChecks } from '../lib/validation';

const TABS = ['signin', 'signup']; // labels: auth.tab.<id>

// score a password from 0 to 4 for the strength bar; a password that breaks a rule stays at 1 (weak)
function passwordScore(password) {
  const checks = passwordChecks(password);
  let score = 0;
  if (checks.longEnough) score++;
  if (checks.lettersAndNumbers) score++;
  if (password.length >= 12) score++;
  if ((/[a-z]/.test(password) && /[A-Z]/.test(password)) || /[^A-Za-z0-9]/.test(password)) score++;
  return checks.ok ? score : Math.min(score, 1);
}

// map the strength levels 1–4 to a dictionary key and a bar colour (index 0 = nothing typed yet)
const STRENGTH_LEVELS = [
  { key: '', color: '' },
  { key: 'auth.pw.weak', color: 'var(--danger-line)' },
  { key: 'auth.pw.fair', color: '#c7a24a' },
  { key: 'auth.pw.good', color: 'var(--olive)' },
  { key: 'auth.pw.strong', color: 'var(--lime)' },
];

// show one form field: label, input, an optional button on the right and the error line under it
// (the error line always keeps its height, so the form does not jump)
const Field = ({ id, label, required, error, right, ...inputProps }) => (
  <div>
    <label htmlFor={id} className="text-xs mb-1.5 block" style={{ color: 'var(--muted)' }}>
      {label}
      {required && <RequiredMark />}
    </label>
    <div
      className="fld rounded-full pl-5 pr-2 flex items-center transition"
      style={{ border: '1px solid ' + (error ? 'var(--danger-line)' : 'var(--line)'), background: 'var(--field)' }}
    >
      <input
        id={id}
        aria-invalid={!!error}
        aria-required={required || undefined}
        aria-describedby={error ? id + '-e' : undefined}
        className="flex-1 min-w-0 bg-transparent py-3 text-sm outline-none"
        style={{ color: 'var(--cream)' }}
        {...inputProps}
      />
      {right}
    </div>
    <div id={id + '-e'} role="alert" className="text-sm leading-snug mt-1.5 mb-2 pl-2 min-h-[1.375rem]" style={{ color: 'var(--danger)' }}>
      {error || ''}
    </div>
  </div>
);

// show a password field with the eye button
function PasswordField({ id, label, value, onChange, onBlur, error, autoComplete, required }) {
  const [shown, setShown] = useState(false);
  return (
    <Field
      id={id}
      label={label}
      required={required}
      type={shown ? 'text' : 'password'}
      value={value}
      onChange={e => onChange(e.target.value)}
      onBlur={onBlur}
      error={error}
      autoComplete={autoComplete}
      maxLength={PASSWORD_MAX}
      spellCheck={false}
      right={<PasswordToggle shown={shown} onToggle={() => setShown(s => !s)} />}
    />
  );
}

// show the strength bar and the three rules under the new password
function Strength({ password }) {
  const { t } = useI18n();
  const checks = passwordChecks(password);
  const level = password ? Math.max(passwordScore(password), 1) : 0;
  const { key, color } = STRENGTH_LEVELS[level];
  const rules = [
    [checks.longEnough, t('auth.pw.len')],
    [checks.lettersAndNumbers, t('auth.pw.mix')],
    [checks.notCommon && !!password, t('auth.pw.common')],
  ];
  return (
    <div className="mb-5 px-1">
      <div className="flex gap-1.5" role="img" aria-label={password ? t('auth.pw.strength', { level: t(key) }) : t('auth.pw.choose')}>
        {[1, 2, 3, 4].map(i => (
          <div
            key={i}
            className="h-1.5 flex-1 rounded-full transition-all duration-300"
            style={{ background: i <= level ? color : 'var(--surface-off)', boxShadow: i <= level && level >= 3 ? '0 0 8px ' + color : 'none' }}
          />
        ))}
      </div>
      {/* spread the three rules over the bar's full width, with clear space below it */}
      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 mt-3.5 text-xs" style={{ color: 'var(--muted)' }} aria-live="polite">
        {rules.map(([ok, text]) => (
          <span key={text} style={{ color: ok ? 'var(--lime)' : 'var(--muted)' }}>
            {ok ? '✓' : '○'} {text}
          </span>
        ))}
      </div>
    </div>
  );
}

// show the server's answer when it refused (wrong password, email taken, suspended...)
const ServerError = ({ message }) =>
  message ? (
    <p
      role="alert"
      data-cy="auth-server-error"
      className="text-sm text-center mb-4 px-4 py-2.5 rounded-2xl"
      style={{ color: 'var(--danger)', background: 'color-mix(in srgb, var(--danger) 10%, transparent)', border: '1px solid var(--danger-line)' }}
    >
      {message}
    </p>
  ) : null;

// handle the parts both forms share: the values, the touched fields, the busy flag and the server error;
// `send` gets the values and throws if the server refuses
function useAuthForm(initial, onDirty, isFilled) {
  const [values, setValues] = useState(initial);
  const [touched, setTouched] = useState({}); // a field shows its error only after it was left once
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');

  const filled = isFilled(values);
  useEffect(() => onDirty(filled), [filled, onDirty]);

  const change = patch => {
    setServerError('');
    setValues(v => ({ ...v, ...patch }));
  };
  const touch = key => () => setTouched(x => ({ ...x, [key]: true }));

  async function submit(e, valid, send, onFail) {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setServerError('');
    try {
      await send(); // success: the modal closes, nothing else to do here
    } catch (error) {
      setServerError(error);
      onFail?.();
      setBusy(false);
    }
  }

  return { values, setValues, touched, busy, serverError, change, touch, submit };
}

function SignUp({ onDone, onDirty }) {
  const { t } = useI18n();
  const form = useAuthForm({ name: '', email: '', password: '', password2: '', major: '' }, onDirty, v => Object.values(v).some(x => x.trim() !== ''));
  const { values, touched } = form;
  const name = cleanText(values.name);

  const errors = {
    name: !NAME_RE.test(name) ? t('auth.err.name') : '',
    email: !EMAIL_RE.test(values.email.trim()) ? t('auth.err.email') : '',
    password: !values.password ? t('auth.err.pwCreate') : !passwordChecks(values.password).ok ? t('auth.err.pwWeak') : '',
    password2: !values.password2 ? t('auth.err.pwConfirm') : values.password2 !== values.password ? t('auth.err.pwMatch') : '',
  };
  const valid = Object.values(errors).every(e => !e);
  // show an error once the field was left; the repeat field checks while typing
  const shownError = key => (touched[key] || (key === 'password2' && values.password2) ? errors[key] : '');

  const submit = e =>
    form.submit(e, valid, () => onDone({ name, email: values.email.trim().toLowerCase(), password: values.password, major: cleanText(values.major) }));

  return (
    <form onSubmit={submit} noValidate>
      <ServerError message={form.serverError && errorText(form.serverError, t)} />
      <Field id="su-name" label={t('auth.name')} value={values.name} onChange={e => form.change({ name: e.target.value })} onBlur={form.touch('name')} error={shownError('name')} autoComplete="name" maxLength={NAME_MAX} required autoFocus />
      <Field id="su-email" label={t('auth.email')} type="email" inputMode="email" value={values.email} onChange={e => form.change({ email: e.target.value })} onBlur={form.touch('email')} error={shownError('email')} autoComplete="email" maxLength={254} required />
      <PasswordField id="su-pw" label={t('auth.password')} value={values.password} onChange={v => form.change({ password: v })} onBlur={form.touch('password')} error={shownError('password')} autoComplete="new-password" required />
      <Strength password={values.password} />
      <PasswordField id="su-pw2" label={t('auth.password2')} value={values.password2} onChange={v => form.change({ password2: v })} onBlur={form.touch('password2')} error={shownError('password2')} autoComplete="new-password" required />
      <Field id="su-major" label={t('auth.major')} value={values.major} onChange={e => form.change({ major: e.target.value })} placeholder={t('auth.major.placeholder')} autoComplete="off" maxLength={MAJOR_MAX} />
      <button type="submit" data-cy="auth-submit" disabled={!valid || form.busy} className="lime w-full py-3.5 text-sm mt-1 disabled:opacity-40 disabled:cursor-not-allowed">
        {form.busy ? t('auth.creating') : t('auth.create')}
      </button>
    </form>
  );
}

function SignIn({ onDone, onDirty }) {
  const { t } = useI18n();
  const form = useAuthForm({ email: '', password: '', remember: false }, onDirty, v => v.email.trim() !== '' || v.password !== '');
  const { values, touched } = form;

  const errors = {
    email: !EMAIL_RE.test(values.email.trim()) ? t('auth.err.email') : '',
    password: !values.password ? t('auth.err.pwEnter') : '',
  };
  const valid = !errors.email && !errors.password;

  const submit = e =>
    form.submit(
      e,
      valid,
      () => onDone({ email: values.email.trim().toLowerCase(), password: values.password, remember: values.remember }),
      () => form.setValues(v => ({ ...v, password: '' })), // type the password again after a failed attempt
    );

  return (
    <form onSubmit={submit} noValidate>
      <ServerError message={form.serverError && errorText(form.serverError, t)} />
      <Field id="si-email" label={t('auth.email')} type="email" inputMode="email" value={values.email} onChange={e => form.change({ email: e.target.value })} onBlur={form.touch('email')} error={touched.email ? errors.email : ''} autoComplete="email" maxLength={254} required autoFocus />
      <PasswordField id="si-pw" label={t('auth.password')} value={values.password} onChange={v => form.change({ password: v })} onBlur={form.touch('password')} error={touched.password ? errors.password : ''} autoComplete="current-password" required />
      <div className="flex items-center text-xs mb-5 -mt-1">
        <label className="flex items-center gap-2 cursor-pointer" style={{ color: 'var(--muted)' }}>
          <input type="checkbox" checked={values.remember} onChange={e => form.change({ remember: e.target.checked })} style={{ accentColor: 'var(--lime)' }} />
          {t('auth.remember')}
        </label>
      </div>
      <button type="submit" data-cy="auth-submit" disabled={!valid || form.busy} className="lime w-full py-3.5 text-sm disabled:opacity-40 disabled:cursor-not-allowed">
        {form.busy ? t('auth.signingIn') : t('auth.tab.signin')}
      </button>
    </form>
  );
}

// handle sign-in and sign-up; onSignIn and onSignUp talk to the server and throw on failure,
// then the form shows the reason and stays open
//
// never throw typed-in data away by accident: while a field is filled in,
// Escape, ×, "Back to home" and a click outside ask first (DiscardPrompt)
export default function AuthModal({ mode, setMode, close, onSignIn, onSignUp }) {
  const { t } = useI18n();
  const [dirty, setDirty] = useState(false);
  const { asking, requestClose, stay } = useCloseGuard({ dirty, onClose: close });
  useBodyScrollLock();

  // start an empty form when switching between the tabs
  const switchTab = tab => {
    setDirty(false);
    setMode(tab);
  };

  const isSignUp = mode === 'signup';

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" data-cy="auth-modal" aria-label={isSignUp ? t('auth.tab.signup') : t('auth.tab.signin')}>
      <ModalBackdrop />

      {/* close the modal on a click outside the card */}
      <div className="absolute inset-0 overflow-y-auto flex px-4 py-8" onMouseDown={e => e.target === e.currentTarget && requestClose()}>
        <div
          className="card relative z-10 w-full max-w-xl m-auto p-6 sm:p-10"
          style={{
            borderRadius: 30,
            background: 'var(--glass)',
            border: '1px solid var(--line)',
            boxShadow: '0 30px 90px rgba(0,0,0,.5),0 0 80px var(--accent-glow)',
          }}
        >
          {/* put the logo and the close button on one line */}
          <div className="flex items-center justify-between gap-4">
            <div className="brand flex items-center gap-2.5 text-2xl">
              <Logo size={30} />
              CATSLOCK
            </div>
            <button type="button" onClick={requestClose} aria-label={t('common.close')} className="pill w-11 h-11 rounded-full flex items-center justify-center shrink-0">
              <X className="w-5 h-5" strokeWidth={2.5} />
            </button>
          </div>
          <h2 className="disp text-3xl mt-6">{isSignUp ? t('auth.signup.title') : t('auth.signin.title')}</h2>
          {/* add no extra line for sign-up; keep the short greeting for sign-in */}
          {isSignUp ? (
            <div className="mb-6" />
          ) : (
            <p className="text-sm mt-1 mb-6" style={{ color: 'var(--muted)' }}>
              {t('auth.signin.text')}
            </p>
          )}

          {/* give the tabs the liquid effect, because they are selectable */}
          <div className="flex gap-1 p-1 rounded-full mb-6" style={{ background: 'var(--field)' }} role="tablist">
            {TABS.map(tab => {
              const isSelected = mode === tab;
              return (
                <FluidCard
                  key={tab}
                  as="button"
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  selected={isSelected}
                  onClick={() => switchTab(tab)}
                  data-cy={`auth-tab-${tab}`}
                  className="flex-1 py-2 text-sm rounded-full transition-colors"
                  style={{
                    border: '1px solid ' + (isSelected ? 'var(--lime)' : 'transparent'),
                    color: isSelected ? 'var(--lime)' : 'var(--muted)',
                    fontWeight: isSelected ? 600 : 400,
                  }}
                  curtain={0.4}
                >
                  {t(`auth.tab.${tab}`)}
                </FluidCard>
              );
            })}
          </div>

          {isSignUp ? <SignUp key="signup" onDone={onSignUp} onDirty={setDirty} /> : <SignIn key="signin" onDone={onSignIn} onDirty={setDirty} />}

          <button onClick={requestClose} className="block mx-auto mt-5 text-xs" style={{ color: 'var(--muted)' }}>
            {t('auth.back')}
          </button>

          {asking && <DiscardPrompt onStay={stay} onDiscard={close} />}
        </div>
      </div>
    </div>
  );
}
