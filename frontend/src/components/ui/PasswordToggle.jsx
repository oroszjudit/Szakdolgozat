import { Eye, EyeOff } from 'lucide-react';
import { useI18n } from '../../i18n';

// show the eye button inside a password field: it shows or hides what was typed
export default function PasswordToggle({ shown, onToggle }) {
  const { t } = useI18n();
  const label = shown ? t('auth.pw.hideAria') : t('auth.pw.showAria');
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={shown}
      aria-label={label}
      title={label}
      className="w-9 h-9 flex items-center justify-center rounded-full"
      style={{ color: 'var(--lime)' }}
    >
      {shown ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
    </button>
  );
}
