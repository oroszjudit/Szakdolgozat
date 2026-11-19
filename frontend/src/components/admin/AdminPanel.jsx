import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, Clock, Search, ShieldCheck, Timer, UserX, Users } from 'lucide-react';
import Modal from '../modal/Modal';
import { dangerButtonStyle } from '../ui/styles';
import { Reveal } from '../../motion';
import { useToast } from '../../toast';
import { useI18n } from '../../i18n';
import { deleteUser, errorText, getAuditLog, getSystemStats, listUsers, setUserRole, setUserStatus } from '../../lib/api';

const TABS = ['overview', 'users', 'audit']; // labels: admin.tab.<id>

const formatDate = (iso, locale) => new Date(iso).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' });
const formatDateTime = (iso, locale) => new Date(iso).toLocaleString(locale, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

// show a small pill for the role and the status
function Badge({ children, tone = 'muted' }) {
  const colors = {
    accent: { color: 'var(--ink)', background: 'var(--lime)' },
    muted: { color: 'var(--muted)', background: 'var(--field)', border: '1px solid var(--line)' },
    danger: { color: 'var(--danger)', background: 'color-mix(in srgb, var(--danger) 12%, transparent)' },
  };
  return (
    <span className="text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap" style={colors[tone]}>
      {children}
    </span>
  );
}

function StatCard({ Icon, label, value, index = 0 }) {
  return (
    <div className="card p-5 flex items-center gap-4" style={{ borderRadius: 24, '--i': index }}>
      <span className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style={{ background: 'color-mix(in srgb, var(--lime) 15%, transparent)' }}>
        <Icon className="w-5 h-5" style={{ color: 'var(--lime)' }} />
      </span>
      <div>
        <div className="text-xs" style={{ color: 'var(--muted)' }}>{label}</div>
        <div className="disp text-2xl">{value}</div>
      </div>
    </div>
  );
}

// show aggregated, anonymous numbers: no personal data needed
function Overview({ stats }) {
  const { t, locale } = useI18n();
  const max = Math.max(1, ...stats.daily.map(d => d.sessions)); // use at least 1, so a quiet fortnight never divides by zero
  return (
    <div className="flex flex-col gap-4">
      <Reveal variant="stagger" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard index={0} Icon={Users} label={t('admin.stat.users')} value={stats.totalUsers} />
        <StatCard index={1} Icon={Activity} label={t('admin.stat.active')} value={stats.activeThisWeek} />
        <StatCard index={2} Icon={Timer} label={t('admin.stat.sessions')} value={stats.totalSessions} />
        <StatCard index={3} Icon={Clock} label={t('admin.stat.hours')} value={stats.totalHours} />
      </Reveal>
      <div className="card p-6" style={{ borderRadius: 28 }}>
        <div className="flex justify-between items-baseline">
          <div className="text-sm font-semibold" style={{ color: 'var(--lime)' }}>{t('admin.daily')}</div>
          <div className="text-xs" style={{ color: 'var(--muted)' }}>{t('admin.suspendedCount', { count: stats.suspended })}</div>
        </div>
        <div className="flex items-end gap-2 mt-6" style={{ height: 160 }}>
          {stats.daily.map((day, index) => (
            <div key={day.date} className="flex-1 flex flex-col items-center justify-end h-full gap-1.5" title={`${formatDate(day.date, locale)}: ${day.sessions}`}>
              <span className="text-xs" style={{ color: 'var(--muted)' }}>{day.sessions}</span>
              <span
                className="bar-grow w-full rounded-lg"
                style={{ '--i': index, height: `${Math.max(2, (day.sessions / max) * 120)}px`, background: 'linear-gradient(to top, var(--olive), var(--lime))' }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// show a read-only summary of one user; session details stay private to the user
function UserDetails({ user, onClose }) {
  const { t, locale } = useI18n();
  const rows = [
    [t('auth.email'), user.email],
    [t('admin.user.major'), user.major || '—'],
    [t('admin.user.joined'), formatDate(user.joinedAt, locale)],
    [t('admin.user.lastActive'), formatDateTime(user.lastActiveAt, locale)],
    [t('admin.user.sessions'), user.sessions],
    [t('admin.stat.hours'), user.hours],
    [t('admin.user.streak'), t('common.days', { count: user.streak })],
    [t('stats.achievements'), `${user.achievements} / ${user.achievementTotal}`],
    [t('sanctuary.theme'), t(`theme.${user.theme}`)],
  ];
  return (
    <Modal title={t('admin.user.title', { name: user.name })} onClose={onClose}>
      <h2 className="disp text-3xl pr-10">{user.name}</h2>
      <div className="flex gap-2 mt-2">
        <Badge tone={user.role === 'admin' ? 'accent' : 'muted'}>{t(`admin.role.${user.role}`)}</Badge>
        <Badge tone={user.status === 'suspended' ? 'danger' : 'muted'}>{t(`admin.status.${user.status}`)}</Badge>
      </div>
      <dl className="mt-6">
        {rows.map(([label, value], index) => (
          <div key={label} className="rise flex justify-between gap-4 py-2.5 text-sm" style={{ borderTop: '1px solid var(--line)', '--i': index, '--delay': '120ms' }}>
            <dt style={{ color: 'var(--muted)' }}>{label}</dt>
            <dd className="text-right truncate">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs mt-5" style={{ color: 'var(--muted)' }}>
        {t('admin.user.privacy')}
      </p>
    </Modal>
  );
}

function ConfirmDelete({ user, onCancel, onConfirm }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={t('admin.delete.title')} onClose={onCancel}>
      <h2 className="disp text-3xl pr-10">{t('admin.delete.question')}</h2>
      <p className="text-sm mt-3" style={{ color: 'var(--cream)' }}>
        {t('admin.delete.text', { name: user.name, email: user.email })}
      </p>
      <div className="grid grid-cols-2 gap-3 mt-7">
        <button type="button" className="solid-pill py-3 text-sm" onClick={onCancel}>
          {t('common.cancel')}
        </button>
        <button
          type="button"
          disabled={busy}
          className="btn-caps py-3 text-sm rounded-full font-semibold disabled:opacity-50"
          style={dangerButtonStyle}
          onClick={async () => {
            setBusy(true);
            await onConfirm();
            setBusy(false);
          }}
        >
          {t('common.delete')}
        </button>
      </div>
    </Modal>
  );
}

function UsersTab({ currentUser, users, reload }) {
  const { showToast } = useToast();
  const { t, locale } = useI18n();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all'); // all | admin | suspended
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busyId, setBusyId] = useState(null); // one action at a time per row

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter(u => {
      if (filter === 'admin' && u.role !== 'admin') return false;
      if (filter === 'suspended' && u.status !== 'suspended') return false;
      return !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [users, query, filter]);

  const isSelf = u => u.id === currentUser.id;

  // run an admin action; the server's refusal (e.g. last admin) becomes a toast
  async function run(u, action, successText) {
    setBusyId(u.id);
    try {
      await action();
      if (successText) showToast(successText.text, { tone: successText.tone });
      await reload();
    } catch (error) {
      showToast(errorText(error, t));
    } finally {
      setBusyId(null);
    }
  }

  const toggleRole = u => {
    const role = u.role === 'admin' ? 'user' : 'admin';
    return run(u, () => setUserRole(u.id, role), { text: t(role === 'admin' ? 'admin.toast.nowAdmin' : 'admin.toast.nowUser', { name: u.name }), tone: 'success' });
  };

  const toggleStatus = u => {
    const status = u.status === 'active' ? 'suspended' : 'active';
    return run(u, () => setUserStatus(u.id, status), { text: t(status === 'suspended' ? 'admin.toast.suspended' : 'admin.toast.reactivated', { name: u.name }) });
  };

  async function confirmDelete() {
    const target = deleting;
    await run(target, () => deleteUser(target.id), { text: t('admin.toast.deleted', { name: target.name }) });
    setDeleting(null);
  }

  return (
    <>
    <div className="card p-5 sm:p-6" style={{ borderRadius: 28 }}>
      <div className="flex flex-wrap items-center gap-3">
        <label className="fld flex items-center gap-2 rounded-full px-4 flex-1 min-w-[220px]" style={{ border: '1px solid var(--line)', background: 'var(--field)' }}>
          <Search className="w-4 h-4" style={{ color: 'var(--muted)' }} />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={t('admin.search')}
            aria-label={t('admin.search')}
            className="flex-1 bg-transparent py-2.5 text-sm outline-none"
            style={{ color: 'var(--cream)' }}
          />
        </label>
        <div className="flex gap-2" role="radiogroup" aria-label={t('admin.filter')}>
          {['all', 'admin', 'suspended'].map(id => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={filter === id}
              onClick={() => setFilter(id)}
              className="pill px-4 py-2 text-xs"
              style={{ borderColor: filter === id ? 'var(--lime)' : 'var(--line)', color: filter === id ? 'var(--lime)' : 'var(--muted)' }}
            >
              {t(`admin.filter.${id}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto mt-5">
        <table className="w-full text-sm min-w-[920px]">
          <thead>
            <tr className="text-left text-xs" style={{ color: 'var(--muted)' }}>
              <th className="py-2 pr-6 font-normal whitespace-nowrap">{t('admin.col.user')}</th>
              <th className="py-2 pr-6 font-normal whitespace-nowrap">{t('admin.col.role')}</th>
              <th className="py-2 pr-6 font-normal whitespace-nowrap">{t('admin.col.status')}</th>
              <th className="py-2 pr-6 font-normal whitespace-nowrap">{t('admin.user.sessions')}</th>
              <th className="py-2 pr-6 font-normal whitespace-nowrap">{t('admin.user.lastActive')}</th>
              <th className="py-2 font-normal text-right">{t('admin.col.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((u, index) => {
              const locked = isSelf(u) || busyId === u.id;
              return (
              <tr key={u.id} className="rise" style={{ borderTop: '1px solid var(--line)', '--i': Math.min(index, 12) }}>
                <td className="py-3 pr-6">
                  <button type="button" className="text-left hover:underline" onClick={() => setViewing(u)}>
                    <span className="block">{u.name}{isSelf(u) ? ` (${t('admin.you')})` : ''}</span>
                    <span className="block text-xs" style={{ color: 'var(--muted)' }}>{u.email}</span>
                  </button>
                </td>
                <td className="py-3 pr-6"><Badge tone={u.role === 'admin' ? 'accent' : 'muted'}>{t(`admin.role.${u.role}`)}</Badge></td>
                <td className="py-3 pr-6"><Badge tone={u.status === 'suspended' ? 'danger' : 'muted'}>{t(`admin.status.${u.status}`)}</Badge></td>
                <td className="py-3 pr-6 tabular-nums">{u.sessions}</td>
                <td className="py-3 pr-6 whitespace-nowrap" style={{ color: 'var(--muted)' }}>{formatDate(u.lastActiveAt, locale)}</td>
                <td className="py-3">
                  {/* disable the actions on the admin's own row (no lock-out); the server checks it too */}
                  <div className="flex justify-end gap-2">
                    <button type="button" className="pill px-3 py-1.5 text-xs disabled:opacity-30 disabled:cursor-not-allowed" disabled={locked} onClick={() => toggleRole(u)}>
                      {u.role === 'admin' ? t('admin.makeUser') : t('admin.makeAdmin')}
                    </button>
                    <button type="button" className="pill px-3 py-1.5 text-xs disabled:opacity-30 disabled:cursor-not-allowed" disabled={locked} onClick={() => toggleStatus(u)}>
                      {u.status === 'active' ? t('admin.suspend') : t('admin.reactivate')}
                    </button>
                    <button
                      type="button"
                      className="w-8 h-8 rounded-full flex items-center justify-center disabled:opacity-30"
                      style={{ border: '1px solid var(--line)', color: 'var(--danger)' }}
                      disabled={locked}
                      onClick={() => setDeleting(u)}
                      aria-label={t('admin.deleteAria', { name: u.name })}
                      title={t('admin.delete.title')}
                    >
                      <UserX className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
        {shown.length === 0 && <p className="text-sm py-8 text-center" style={{ color: 'var(--muted)' }}>{t('admin.noMatch')}</p>}
      </div>
    </div>

    {/* render the modals outside the card: a .card has backdrop-filter, which would trap the fixed modal inside it */}
    {viewing && <UserDetails user={viewing} onClose={() => setViewing(null)} />}
    {deleting && <ConfirmDelete user={deleting} onCancel={() => setDeleting(null)} onConfirm={confirmDelete} />}
    </>
  );
}

// turn the stored action code (role, suspend, reactivate, delete) into text
const auditText = (e, t) => (['role', 'suspend', 'reactivate', 'delete'].includes(e.action) ? t(`admin.audit.${e.action}`, { role: e.value && t(`admin.role.${e.value}`) }) : e.action);

function AuditTab({ entries }) {
  const { t, locale } = useI18n();
  return (
    <div className="card p-6" style={{ borderRadius: 28 }}>
      <div className="text-sm font-semibold" style={{ color: 'var(--lime)' }}>{t('admin.audit.title')}</div>
      {entries.length === 0 ? (
        <p className="text-sm mt-4" style={{ color: 'var(--muted)' }}>{t('admin.audit.empty')}</p>
      ) : (
        <ul className="mt-4">
          {entries.map((e, index) => (
            <li key={e.id} className="rise flex justify-between gap-4 py-3 text-sm" style={{ borderTop: '1px solid var(--line)', '--i': Math.min(index, 12) }}>
              <span>
                <strong>{e.admin}</strong> {auditText(e, t)}: <span style={{ color: 'var(--cream)' }}>{e.target}</span>
              </span>
              <span className="text-xs whitespace-nowrap" style={{ color: 'var(--muted)' }}>{formatDateTime(e.at, locale)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// show the admin panel (App.jsx hides it from non-admins; the server checks the
// permissions on every request anyway)
export default function AdminPanel({ user }) {
  const { showToast } = useToast();
  const { t } = useI18n();
  const [tab, setTab] = useState('overview');
  const [users, setUsers] = useState(null);
  const [stats, setStats] = useState(null);
  const [auditLog, setAuditLog] = useState([]);

  const reload = useCallback(async () => {
    try {
      const [u, s, a] = await Promise.all([listUsers(), getSystemStats(), getAuditLog()]);
      setUsers(u);
      setStats(s);
      setAuditLog(a);
    } catch (error) {
      showToast(errorText(error, t));
    }
  }, [showToast, t]);

  useEffect(() => {
    reload();
  }, [reload]);

  return (
    <div className="pb-32">
      <main data-cy="admin-page" className="page-enter mx-auto px-4 sm:px-6 mt-4" style={{ width: 'min(96vw, 1680px)' }}>
        <div>
          <h1 className="disp text-4xl flex items-center gap-3">
            <ShieldCheck className="w-8 h-8" style={{ color: 'var(--lime)' }} /> {t('admin.title')}
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
            {t('admin.subtitle')}
          </p>
        </div>

        <div className="flex gap-2 mt-8" role="tablist">
          {TABS.map(id => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              data-cy={`admin-tab-${id}`}
              className="pill px-5 py-2 text-sm"
              style={{ borderColor: tab === id ? 'var(--lime)' : 'var(--line)', color: tab === id ? 'var(--lime)' : 'var(--muted)' }}
            >
              {t(`admin.tab.${id}`)}
            </button>
          ))}
        </div>

        {/* use the tab as key, so the new tab's content rises in on every switch */}
        <div key={tab} className="tab-in mt-6">
          {!users || !stats ? (
            <p className="text-sm" style={{ color: 'var(--muted)' }}>{t('common.loading')}</p>
          ) : tab === 'overview' ? (
            <Overview stats={stats} />
          ) : tab === 'users' ? (
            <UsersTab currentUser={user} users={users} reload={reload} />
          ) : (
            <AuditTab entries={auditLog} />
          )}
        </div>
      </main>
    </div>
  );
}