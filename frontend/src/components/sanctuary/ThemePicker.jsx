import { Check, Lock } from 'lucide-react';
import { useTheme } from '../../theme';
import { useToast } from '../../toast';
import { useI18n } from '../../i18n';
import { Reveal } from '../../motion';
import { themeAchievementId, unlockedThemeIds } from './achievements';
import './themepicker.css';

// turn the theme id into a small number, so each card gets its own, but stable, blob layout
function seed(id, n) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return ((h >>> (n * 4)) % 60) + 20; // 20–79
}

// paint the theme's colours as a softly moving liquid: the card colour as the base,
// a large blob of the liquid colour and two smaller ones of the accent
function ThemeLiquid({ theme }) {
  const base = theme.vars['--card'];
  const mid = theme.vars['--fluid-mid'];
  const accent = theme.vars['--lime'];
  const [a, b, c, d] = [0, 1, 2, 3].map(n => seed(theme.id, n));
  return (
    <span className="theme-liquid" style={{ background: base }} aria-hidden="true">
      <i style={{ background: mid, left: `${a - 40}%`, top: `${b - 50}%`, width: '80%', height: '120%' }} />
      <i style={{ background: accent, left: `${c - 10}%`, top: `${d - 20}%`, width: '45%', height: '80%' }} />
      <i style={{ background: accent, left: `${90 - a}%`, top: `${80 - d}%`, width: '22%', height: '45%', opacity: 0.8 }} />
    </span>
  );
}

// show the theme cards without names, each filled with the theme's own colours;
// locked themes show a lock and how to open them (see achievements.js) and cannot be selected,
// and screen readers still hear the theme's name and colours
export default function ThemePicker({ sessions }) {
  const { themeId, setThemeId, themes } = useTheme();
  const { showToast } = useToast();
  const { t } = useI18n();
  const unlocked = unlockedThemeIds(sessions);

  function choose(theme) {
    if (theme.id === themeId) return;
    setThemeId(theme.id);
    showToast(t('theme.toast'), { tone: 'success' });
  }

  // put the unlocked themes first and the locked ones after them (each group keeps its order)
  const sorted = [...themes.filter(x => unlocked.has(x.id)), ...themes.filter(x => !unlocked.has(x.id))];
  const describe = theme => `${t(`theme.${theme.id}`)}: ${t(`theme.${theme.id}.text`)}`;

  return (
    <Reveal variant="stagger" className="grid sm:grid-cols-3 gap-3" role="radiogroup" aria-label={t('sanctuary.theme')}>
      {sorted.map((theme, index) => {
        if (!unlocked.has(theme.id)) {
          const achievementId = themeAchievementId(theme.id);
          const how = achievementId ? t(`ach.${achievementId}.text`) : t('theme.locked');
          return (
            <div
              key={theme.id}
              className="theme-card theme-card--locked"
              style={{ '--i': index }}
              aria-label={t('theme.lockedAria', { theme: describe(theme), how })}
            >
              <ThemeLiquid theme={theme} />
              <span className="theme-card__scrim" aria-hidden="true" />
              <Lock className="theme-card__corner w-4 h-4" aria-hidden="true" />
              <span className="theme-card__how" aria-hidden="true">{how}</span>
            </div>
          );
        }

        const isSelected = theme.id === themeId;
        return (
          <button
            key={theme.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={describe(theme)}
            onClick={() => choose(theme)}
            className={`theme-card ${isSelected ? 'theme-card--selected' : ''}`}
            style={{ '--i': index }}
          >
            <ThemeLiquid theme={theme} />
            {isSelected && (
              <span className="theme-card__check" aria-hidden="true">
                <Check className="w-3.5 h-3.5" strokeWidth={3} />
              </span>
            )}
          </button>
        );
      })}
    </Reveal>
  );
}