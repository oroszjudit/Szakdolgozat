import { useState } from 'react';
import RequiredMark from './RequiredMark';
import EmptyState from './EmptyState';
import AccountSection from './settings/AccountSection';
import { FluidCard } from './fluid';
import { useToast } from '../toast';
import { requestNotificationPermission } from '../lib/alerts';
import { CHRONOTYPES, chronotypeOf, hourLabel } from '../lib/health';
import { useI18n } from '../i18n';
import { hasSubject, subjectName } from '../lib/subjects';
import { CAT_NAME_MAX, MAJOR_MAX, NAME_MAX, NAME_RE, SUBJECT_MAX, cleanText, hasVisibleText } from '../lib/validation';
import { dangerButtonStyle, pillStyle } from './ui/styles';
import Modal from './modal/Modal';

// let the user pick the language with two pills (I18nProvider saves the choice in localStorage)
function LanguagePicker() {
  const { lang, setLang, languages, t, tIn } = useI18n();
  const { showToast } = useToast();
  return (
    <div role="radiogroup" aria-label={t('settings.language')} className="grid grid-cols-3 gap-2.5">
      {Object.keys(languages).map(key => {
        const isSelected = lang === key;
        return (
          <FluidCard
            key={key}
            as="button"
            type="button"
            role="radio"
            aria-checked={isSelected}
            selected={isSelected}
            onClick={() => {
              if (isSelected) return;
              setLang(key);
              showToast(tIn(key, 'settings.language.toast'), { tone: 'success' }); // already in the new language
            }}
            data-cy={`lang-${key}`}
            className="pill px-5 py-3 text-sm"
            style={pillStyle(isSelected)}
            curtain={0.4}
          >
            {t(`lang.${key}`)}
          </FluidCard>
        );
      })}
    </div>
  );
}

const Toggle = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className="relative shrink-0 rounded-full transition-all duration-300"
    style={{
      width: 50,
      height: 28,
      background: checked ? 'linear-gradient(90deg, var(--olive), var(--lime))' : 'var(--surface-off)',
      boxShadow: checked ? '0 0 18px color-mix(in srgb, var(--lime) 50%, transparent)' : 'none',
      border: '1px solid var(--line)',
    }}
  >
    <span
      className="absolute top-[3px] rounded-full transition-all duration-300"
      style={{ width: 20, height: 20, left: checked ? 26 : 4, background: checked ? 'var(--ink)' : 'var(--muted)' }}
    />
  </button>
);

// list the healthy-study switches; the night-time texts follow the chronotype
const healthSettings = (chronotype, t, locale) => {
  const { late, quiet } = CHRONOTYPES[chronotype];
  return [
    { id: 'late', title: t('settings.health.late', { time: hourLabel(late[0], locale) }), description: t('settings.health.late.text') },
    { id: 'long', title: t('settings.health.long'), description: t('settings.health.long.text') },
    {
      id: 'quiet',
      title: t('settings.health.quiet', { from: hourLabel(quiet[0], locale), to: hourLabel(quiet[1], locale) }),
      description: t('settings.health.quiet.text'),
    },
  ];
};

const ALERT_IDS = ['chime', 'purr', 'notify'];
const alertSettings = t => ALERT_IDS.map(id => ({ id, title: t(`settings.alert.${id}`), description: t(`settings.alert.${id}.text`) }));

// list the rhythm ids; their names and descriptions are in the dictionaries (rhythm.<id>, rhythm.<id>.text)
const RHYTHM_IDS = ['classic', 'focused', 'deep', 'flow'];

// edit the name, the major and the companion's name, saved with one button
function ProfileForm({ user, setUser, catName, setCatName }) {
  const { showToast } = useToast();
  const { t } = useI18n();
  const [form, setForm] = useState({ name: user.name, major: user.major || '', catName });
  const set = key => e => setForm(prev => ({ ...prev, [key]: e.target.value }));

  const trimmed = { name: cleanText(form.name), major: cleanText(form.major), catName: cleanText(form.catName) };
  const changed = trimmed.name !== user.name || trimmed.major !== (user.major || '') || trimmed.catName !== catName;
  const valid = NAME_RE.test(trimmed.name) && hasVisibleText(trimmed.catName); // name: same rule as at sign-up

  function save(e) {
    e.preventDefault();
    if (!valid || !changed) return;
    if (trimmed.name !== user.name || trimmed.major !== (user.major || '')) setUser(prev => ({ ...prev, name: trimmed.name, major: trimmed.major }));
    if (trimmed.catName !== catName) setCatName(trimmed.catName);
    showToast(t('settings.profile.saved'), { tone: 'success' });
  }

  const fields = [
    { key: 'name', label: t('settings.profile.name'), max: NAME_MAX, required: true },
    { key: 'major', label: t('settings.profile.major'), max: MAJOR_MAX },
    { key: 'catName', label: t('settings.profile.catName'), max: CAT_NAME_MAX, required: true },
  ];

  return (
    <form onSubmit={save} className="grid sm:grid-cols-3 gap-4 items-end">
      {fields.map(({ key, label, max, required }) => (
        <label key={key} className="block">
          <span className="text-sm" style={{ color: 'var(--muted)' }}>
            {label}
            {required && <RequiredMark />}
          </span>
          <span className="fld mt-1.5 flex rounded-full px-5 py-1" style={{ border: '1px solid var(--line)', background: 'var(--field)' }}>
            <input
              value={form[key]}
              onChange={set(key)}
              data-cy={`profile-${key}`}
              maxLength={max}
              aria-required={required || undefined}
              className="flex-1 min-w-0 bg-transparent py-2 text-sm outline-none"
              style={{ color: 'var(--cream)' }}
            />
          </span>
        </label>
      ))}
      <div className="sm:col-span-3 flex flex-wrap items-center gap-4">
        <button type="submit" data-cy="profile-save" className="lime px-7 py-2.5 text-sm disabled:opacity-40 disabled:cursor-not-allowed" disabled={!valid || !changed}>
          {t('settings.profile.save')}
        </button>
        <span className="text-sm" style={{ color: 'var(--muted)' }}>
          {!valid ? t('settings.profile.invalid') : t('settings.profile.signedIn', { email: user.email })}
        </span>
      </div>
    </form>
  );
}

// show a titled list of toggles; the rows rise in one after another (delay = when the group starts, in ms)
const SettingGroup = ({ title, items, values, onToggle, delay = 0 }) => (
  <section className="rise" style={{ '--delay': `${delay}ms` }}>
    <h3 className="disp text-2xl mb-5">{title}</h3>
    <div>
      {items.map(({ id, title: itemTitle, description }, index) => (
        <div
          key={id}
          className="rise flex items-center justify-between gap-6 py-5"
          style={{ borderTop: '1px solid var(--line)', '--i': index + 1, '--delay': `${delay}ms` }}
        >
          <div>
            <div className="text-base">{itemTitle}</div>
            <div className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{description}</div>
          </div>
          <Toggle checked={!!values[id]} onChange={val => onToggle(id, val, itemTitle)} label={itemTitle} />
        </div>
      ))}
    </div>
  </section>
);

// show the settings; every setter comes from App.jsx and saves its change on the
// server (see lib/useSyncedState.js), and a failed save rolls back with a toast
// (the role is not a setting here: only an admin can change it)
export default function Settings({
  subjects,
  setSubjects,
  rhythm,
  setRhythm,
  user,
  setUser,
  catName,
  setCatName,
  onSignOut,
  onAccountDeleted,
  preferences,
  setPreferences,
  prefs = [],
  setPrefs,
}) {
  const { showToast } = useToast();
  const { t, locale } = useI18n();
  const [newSubject, setNewSubject] = useState('');
  const chronotype = chronotypeOf(prefs);

  // store the study profile in the same list the onboarding fills
  function chooseChronotype(key) {
    if (key === chronotype) return;
    setPrefs(list => [...list.filter(p => p !== 'morning' && p !== 'night'), ...(key === 'neutral' ? [] : [key])]);
    const { late } = CHRONOTYPES[key];
    showToast(t('settings.profile.chronoToast', { label: t(`chrono.${key}`), time: hourLabel(late[0], locale) }), { tone: 'success' });
  }

  // confirm every change on this page with a toast
  function handleToggle(key, value, title) {
    setPreferences(prev => ({ ...prev, [key]: value }));
    if (key === 'notify' && value) requestNotificationPermission();
    showToast(t(value ? 'settings.toggle.on' : 'settings.toggle.off', { title }), { tone: value ? 'success' : 'info' });
  }

  function chooseRhythm(key) {
    if (key === rhythm) return;
    setRhythm(key);
    showToast(t('settings.rhythm.toast', { label: t(`rhythm.${key}`) }), { tone: 'success' });
  }

  // ask first, like every other removal (the old sessions keep the subject's name)
  const [removing, setRemoving] = useState(null);

  function removeSubject(subject) {
    setRemoving(null);
    setSubjects(subjects.filter(s => s !== subject));
    showToast(t('settings.subjects.removed', { subject: subjectName(subject, t) }));
  }

  function handleAddSubject(e) {
    e.preventDefault();
    const trimmed = cleanText(newSubject);
    if (!hasVisibleText(trimmed)) return; // ignore white space only
    if (hasSubject(subjects, trimmed, t)) {
      showToast(t('settings.subjects.duplicate', { subject: trimmed }));
    } else {
      setSubjects([...subjects, trimmed]);
      showToast(t('settings.subjects.added', { subject: trimmed }), { tone: 'success' });
    }
    setNewSubject('');
  }

  return (
    <div className="pb-32 relative">
      <main data-cy="settings-page" className="page-enter relative mx-auto px-4 sm:px-6 mt-4" style={{ width: 'min(96vw, 1680px)' }}>
        <h1 className="disp text-4xl">{t('nav.settings')}</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
          {t('settings.subtitle')}
        </p>

        {user && (
          <section className="mt-10">
            <div className="flex flex-wrap items-baseline justify-between gap-3 mb-4">
              <h3 className="disp text-2xl">{t('settings.profile')}</h3>
              <button type="button" className="pill px-4 py-1.5 text-xs" onClick={onSignOut} data-cy="settings-signout">
                {t('nav.signOut')}
              </button>
            </div>
            <ProfileForm user={user} setUser={setUser} catName={catName} setCatName={setCatName} />
          </section>
        )}

        <div className="grid lg:grid-cols-2 gap-x-20 gap-y-16 mt-14">
          <div className="flex flex-col gap-16">
            <section className="rise" style={{ '--delay': '200ms' }}>
              <h3 className="disp text-2xl mb-2">{t('settings.rhythm')}</h3>
              <p className="text-sm mb-7" style={{ color: 'var(--muted)' }}>{t('settings.rhythm.text')}</p>
              <div role="radiogroup" aria-label={t('settings.rhythm')} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {RHYTHM_IDS.map(key => {
                  const isSelected = rhythm === key;
                  return (
                    <FluidCard
                      key={key}
                      as="button"
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      selected={isSelected}
                      onClick={() => chooseRhythm(key)}
                      className="pill px-5 py-3 text-sm"
                      style={pillStyle(isSelected)}
                      curtain={0.4}
                    >
                      {t(`rhythm.${key}`)}
                    </FluidCard>
                  );
                })}
              </div>
              <p className="text-sm mt-3" style={{ color: 'var(--muted)' }}>{t(`rhythm.${RHYTHM_IDS.includes(rhythm) ? rhythm : 'classic'}.text`)}</p>
            </section>

            <section className="rise" style={{ '--delay': '320ms' }}>
              <h3 className="disp text-2xl mb-6">{t('settings.subjects')}</h3>
              {subjects.length > 0 ? (
                <div className="flex flex-wrap gap-2.5">
                  {subjects.map((subject, index) => (
                    <span
                      key={subject}
                      className="rise flex items-center gap-2 pl-4 pr-2 py-1.5 rounded-full text-sm"
                      style={{ background: 'color-mix(in srgb, var(--olive) 20%, transparent)', color: 'var(--cream)', '--i': index, '--delay': '400ms' }}
                    >
                      {subjectName(subject, t)}
                      <button
                        type="button"
                        aria-label={t('settings.subjects.remove', { subject: subjectName(subject, t) })}
                        onClick={() => setRemoving(subject)}
                        className="w-5 h-5 rounded-full text-xs flex items-center justify-center"
                        style={{ background: 'color-mix(in srgb, var(--lime) 20%, transparent)' }}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <EmptyState compact title={t('focus.noSubjects.title')} description={t('settings.subjects.empty')} />
              )}
              <form
                onSubmit={handleAddSubject}
                className="fld mt-6 flex items-center rounded-full pl-5 pr-1.5 py-1.5 w-full"
                style={{ border: '1px solid var(--line)', background: 'var(--field)' }}
              >
                <input
                  value={newSubject}
                  onChange={e => setNewSubject(e.target.value)}
                  placeholder={t('settings.subjects.add')}
                  aria-label={t('settings.subjects.new')}
                  maxLength={SUBJECT_MAX}
                  className="flex-1 min-w-0 bg-transparent py-2 text-sm outline-none"
                  style={{ color: 'var(--cream)' }}
                />
                <button type="submit" className="lime px-5 py-2 text-sm disabled:opacity-40 disabled:cursor-not-allowed" disabled={!hasVisibleText(cleanText(newSubject))}>
                  {t('common.add')}
                </button>
              </form>
            </section>
          </div>

          <div className="flex flex-col gap-16">
            {/* choose the language of the whole app: Hungarian or English */}
            <section className="rise" style={{ '--delay': '120ms' }}>
              <h3 className="disp text-2xl mb-2">{t('settings.language')}</h3>
              <p className="text-sm mb-7" style={{ color: 'var(--muted)' }}>{t('settings.language.text')}</p>
              <LanguagePicker />
            </section>

            {/* edit the study profile from onboarding here; it moves the night-time window */}
            <section className="rise" style={{ '--delay': '180ms' }}>
              <h3 className="disp text-2xl mb-2">{t('settings.studyProfile')}</h3>
              <p className="text-sm mb-7" style={{ color: 'var(--muted)' }}>
                {t('settings.studyProfile.text')}
              </p>
              <div role="radiogroup" aria-label={t('settings.studyProfile')} className="grid grid-cols-3 gap-2.5">
                {Object.keys(CHRONOTYPES).map(key => {
                  const isSelected = chronotype === key;
                  return (
                    <FluidCard
                      key={key}
                      as="button"
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      selected={isSelected}
                      onClick={() => chooseChronotype(key)}
                      className="pill px-3 py-3 text-sm"
                      style={pillStyle(isSelected)}
                      curtain={0.4}
                    >
                      {t(`chrono.${key}`)}
                    </FluidCard>
                  );
                })}
              </div>
            </section>

            <SettingGroup title={t('settings.health')} items={healthSettings(chronotype, t, locale)} values={preferences} onToggle={handleToggle} delay={260} />
            <SettingGroup title={t('settings.alerts')} items={alertSettings(t)} values={preferences} onToggle={handleToggle} delay={420} />
          </div>
        </div>

        {/* put the account section (password change, deleting the account) at the end, full width */}
        {user && (
          <div className="mt-16">
            <AccountSection onAccountDeleted={onAccountDeleted} />
          </div>
        )}
      </main>

      {removing && (
        <Modal title={t('settings.subjects.remove', { subject: subjectName(removing, t) })} onClose={() => setRemoving(null)}>
          <h2 className="disp text-3xl">{t('settings.subjects.removeQuestion', { subject: subjectName(removing, t) })}</h2>
          <p className="text-sm mt-3" style={{ color: 'var(--cream)' }}>
            {t('settings.subjects.removeText')}
          </p>
          <div className="grid grid-cols-2 gap-3 mt-7">
            <button type="button" className="solid-pill py-3 text-sm" onClick={() => setRemoving(null)} data-cy="subject-remove-cancel">
              {t('common.cancel')}
            </button>
            <button
              type="button"
              className="btn-caps py-3 text-sm rounded-full font-semibold"
              style={dangerButtonStyle}
              onClick={() => removeSubject(removing)}
              data-cy="subject-remove-confirm"
            >
              {t('common.delete')}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}