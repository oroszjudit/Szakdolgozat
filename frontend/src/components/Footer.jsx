import Logo from './Logo';
import { useI18n } from '../i18n';

const APP_LINKS = [
  { id: 'focus', labelKey: 'nav.study' },
  { id: 'stats', labelKey: 'nav.stats' },
  { id: 'sanctuary', labelKey: 'nav.sanctuary' },
  { id: 'settings', labelKey: 'nav.settings' },
];

// show the site footer on every page; signed-out visitors get a sign-up link instead of the app links
export default function Footer({ go, user, openAuth }) {
  const { t } = useI18n();
  const linkStyle = { color: 'var(--muted)' };

  return (
    <footer className="relative z-10 mx-auto px-4 sm:px-6 pb-28 sm:pb-10" style={{ width: 'min(96vw, 1680px)' }}>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-8 pt-10" style={{ borderTop: '1px solid var(--line)' }}>
        <div>
          <button onClick={() => go(user ? 'focus' : 'landing')} className="flex items-center gap-2.5" aria-label={t('nav.home')}>
            <Logo />
            <span className="font-bold tracking-widest text-sm" style={{ color: 'var(--text)' }}>CATSLOCK</span>
          </button>
          <p className="text-sm mt-3 max-w-xs" style={linkStyle}>
            {t('footer.tagline')}
          </p>
        </div>

        <nav aria-label={t('footer.nav')} className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
          {/* call the landing page "About" when signed in and "Home" when signed out */}
          <button onClick={() => go(user ? 'about' : 'landing')} className="hover:text-white transition-colors" style={linkStyle}>
            {user ? t('footer.about') : t('footer.home')}
          </button>
          {user ? (
            APP_LINKS.map(({ id, labelKey }) => (
              <button key={id} onClick={() => go(id)} className="hover:text-white transition-colors" style={linkStyle}>
                {t(labelKey)}
              </button>
            ))
          ) : (
            <button onClick={() => openAuth('signup')} className="hover:text-white transition-colors" style={linkStyle}>
              {t('auth.tab.signup')}
            </button>
          )}
        </nav>
      </div>

      <p className="text-xs mt-10" style={{ color: 'var(--muted)', opacity: 0.7 }}>
        {t('footer.note')}
      </p>
    </footer>
  );
}