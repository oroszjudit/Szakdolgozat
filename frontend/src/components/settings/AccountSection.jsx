import { useState } from 'react';
import RequiredMark from '../RequiredMark';
import Modal from '../modal/Modal';
import PasswordToggle from '../ui/PasswordToggle';
import { dangerButtonStyle } from '../ui/styles';
import { useToast } from '../../toast';
import { useI18n } from '../../i18n';
import { changePassword, deleteAccount, errorText } from '../../lib/api';
import { PASSWORD_MAX, isStrongPassword } from '../../lib/validation';

// show a password field with an eye button, in the look of the other Settings fields
function PasswordField({ id, label, value, onChange, error, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="text-sm block mb-1.5" style={{ color: 'var(--muted)' }}>
        {label}
        <RequiredMark />
      </label>
      <div
        className="fld flex items-center rounded-full pl-5 pr-1.5 py-1"
        style={{ border: `1px solid ${error ? 'var(--danger-line)' : 'var(--line)'}`, background: 'var(--field)' }}
      >
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          autoComplete={autoComplete}
          maxLength={PASSWORD_MAX}
          spellCheck={false}
          aria-invalid={!!error}
          aria-required="true"
          className="flex-1 min-w-0 bg-transparent py-2 text-sm outline-none"
          style={{ color: 'var(--cream)' }}
        />
        <PasswordToggle shown={show} onToggle={() => setShow(s => !s)} />
      </div>
      <div role="alert" className="text-sm leading-snug mt-1.5 pl-2 min-h-[1.375rem]" style={{ color: 'var(--danger)' }}>
        {error || ''}
      </div>
    </div>
  );
}

// change the password: the current one, then the new one twice
function PasswordForm() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [form, setForm] = useState({ current: '', next: '', again: '' });
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const set = key => value => {
    setServerError('');
    setForm(f => ({ ...f, [key]: value }));
  };

  const errors = {
    next: form.next && !isStrongPassword(form.next) ? t('auth.err.pwWeak') : '',
    again: form.again && form.again !== form.next ? t('auth.err.pwMatch') : '',
  };
  const valid = form.current && isStrongPassword(form.next) && form.again === form.next;

  async function submit(e) {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    try {
      await changePassword({ currentPassword: form.current, newPassword: form.next });
      setForm({ current: '', next: '', again: '' });
      showToast(t('settings.account.passwordChanged'), { tone: 'success' });
    } catch (error) {
      setServerError(errorText(error, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="grid sm:grid-cols-3 gap-x-4">
        <PasswordField id="pw-current" label={t('settings.account.current')} value={form.current} onChange={set('current')} error={serverError} autoComplete="current-password" />
        <PasswordField id="pw-new" label={t('settings.account.new')} value={form.next} onChange={set('next')} error={errors.next} autoComplete="new-password" />
        <PasswordField id="pw-again" label={t('auth.password2')} value={form.again} onChange={set('again')} error={errors.again} autoComplete="new-password" />
      </div>
      <button type="submit" data-cy="password-save" className="lime px-7 py-2.5 text-sm mt-1 disabled:opacity-40 disabled:cursor-not-allowed" disabled={!valid || busy}>
        {t('settings.account.changePassword')}
      </button>
    </form>
  );
}

// confirm deleting the account by asking for the password again
function ConfirmDeleteAccount({ onCancel, onDeleted }) {
  const { t } = useI18n();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function confirm(e) {
    e.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    try {
      await deleteAccount(password);
      onDeleted();
    } catch (err) {
      setError(errorText(err, t));
      setBusy(false);
    }
  }

  return (
    <Modal title={t('settings.account.delete')} onClose={onCancel} dirty={password !== ''}>
      <form onSubmit={confirm} noValidate>
        <h2 className="disp text-3xl">{t('settings.account.deleteQuestion')}</h2>
        <p className="text-sm mt-2 mb-6" style={{ color: 'var(--cream)' }}>
          {t('settings.account.deleteText')}
        </p>
        <PasswordField
          id="pw-delete"
          label={t('auth.password')}
          value={password}
          onChange={v => {
            setError('');
            setPassword(v);
          }}
          error={error}
          autoComplete="current-password"
        />
        <div className="grid grid-cols-2 gap-3 mt-4">
          <button type="button" className="solid-pill py-3 text-sm" onClick={onCancel} data-cy="modal-cancel">
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            data-cy="delete-account-confirm"
            disabled={!password || busy}
            className="btn-caps py-3 text-sm rounded-full font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
            style={dangerButtonStyle}
          >
            {t('settings.account.deleteConfirm')}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// show Settings → Account: change the password, and delete the account with all of
// its data (GDPR: right to erasure); both ask for the password again
//
// props
// - onAccountDeleted()  the account is gone: App signs out and goes home
export default function AccountSection({ onAccountDeleted }) {
  const { t } = useI18n();
  const [deleting, setDeleting] = useState(false);

  return (
    <section>
      <h3 className="disp text-2xl mb-2">{t('settings.account')}</h3>
      <p className="text-sm mb-7" style={{ color: 'var(--muted)' }}>
        {t('settings.account.text')}
      </p>

      <PasswordForm />

      <div className="flex flex-wrap items-center justify-between gap-4 mt-10 pt-6" style={{ borderTop: '1px solid var(--line)' }}>
        <div>
          <div className="text-base">{t('settings.account.delete')}</div>
          <div className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
            {t('settings.account.deleteHint')}
          </div>
        </div>
        <button
          type="button"
          className="btn-caps px-6 py-2.5 text-sm rounded-full font-semibold"
          style={{ border: '1px solid var(--danger-line)', color: 'var(--danger)' }}
          onClick={() => setDeleting(true)}
          data-cy="account-delete"
        >
          {t('settings.account.delete')}
        </button>
      </div>

      {deleting && <ConfirmDeleteAccount onCancel={() => setDeleting(false)} onDeleted={onAccountDeleted} />}
    </section>
  );
}