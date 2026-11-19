import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { FluidCard } from '../fluid';
import { Reveal } from '../../motion';
import ItemIcon from './ItemIcon';
import { useI18n } from '../../i18n';
import { ITEMS, colorHex, isUnlocked, nextUnlock } from './items';
import { formatDuration } from '../../lib/stats';

// draw the icon on the card always in one neutral colour (white on dark themes, dark on light ones);
// the chosen colour shows on the cat itself
const ICON_COLOR = 'var(--text)';

// show all items; click an unlocked card to wear or remove it; the small dot in the card's corner
// shows the item's colour, and clicking it opens a small panel with the colours: a colour wears the item in that
// colour, or recolours it if it is already worn; only a worn item has a highlighted colour;
// locked items show how much study time opens them
//
// props
// - studyMinutes  minutes studied in total (items unlock by this)
// - equipped  { slot: { id, color } }
// - onSelect(item, color)  wear, recolour or remove (Sanctuary decides which)
export default function ItemShelf({ studyMinutes, equipped, onSelect }) {
  const { t } = useI18n();
  const next = nextUnlock(studyMinutes);
  const time = minutes => formatDuration(minutes * 60);

  // remember the last colour of each item, so wearing it again by the card uses that colour
  const [lastColor, setLastColor] = useState({});
  const wornColor = item => {
    const worn = equipped[item.slot];
    return worn && worn.id === item.id ? worn.color : null;
  };

  // the item whose colour panel is open (only one at a time)
  const [openId, setOpenId] = useState(null);

  // close the panel on a click anywhere else or on Escape
  useEffect(() => {
    if (!openId) return undefined;
    const close = () => setOpenId(null);
    const onKey = e => e.key === 'Escape' && close();
    document.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [openId]);

  function pickColor(item, color) {
    setOpenId(null);
    setLastColor(prev => ({ ...prev, [item.id]: color }));
    if (wornColor(item) !== color) onSelect(item, color); // wear it in this colour, or recolour it
  }

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-6">
        <span className="text-sm">
          {t('items.earned', { time: time(studyMinutes) })}
        </span>
        <span className="text-xs" style={{ color: 'var(--muted)' }}>
          {next ? t('items.next', { time: time(next.cost - studyMinutes), item: t(`item.${next.id}`).toLowerCase() }) : t('items.all')}
        </span>
      </div>

      <Reveal variant="stagger" className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {ITEMS.map((item, index) => {
          if (!isUnlocked(item, studyMinutes)) {
            return (
              <div key={item.id} className="relative rounded-2xl p-4" style={{ border: '1px dashed var(--line)', opacity: 0.55, '--i': index }}>
                <Lock className="absolute top-3 right-3 w-3.5 h-3.5" style={{ color: 'var(--muted)' }} />
                <ItemIcon id={item.id} color="var(--muted)" size={36} />
                <span className="text-sm font-semibold mt-2 block">{t(`item.${item.id}`)}</span>
                <span className="text-xs block" style={{ color: 'var(--muted)' }}>
                  {t('items.unlocksAt', { time: time(item.cost) })}
                </span>
              </div>
            );
          }

          const color = wornColor(item);
          const isWorn = color !== null;

          const shown = color ?? lastColor[item.id] ?? item.colors[0];
          const isOpen = openId === item.id;
          const wear = () => onSelect(item, color ?? lastColor[item.id] ?? item.colors[0]);
          return (
            // the card is a div acting as a button, so the colour buttons can sit inside it: the
            // pointer stays on the card over them and its liquid effect keeps running
            <FluidCard
              key={item.id}
              as="div"
              role="button"
              tabIndex={0}
              aria-pressed={isWorn}
              selected={isWorn}
              onClick={wear}
              onKeyDown={e => {
                if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
                e.preventDefault();
                wear();
              }}
              className="group relative w-full text-left rounded-2xl p-4 cursor-pointer"
              style={{ '--i': index, background: 'var(--card)', border: `1px solid ${isWorn ? 'var(--lime)' : 'var(--line)'}` }}
            >
              <ItemIcon id={item.id} color={ICON_COLOR} size={36} />
              <span className="text-sm font-semibold mt-2 block">{t(`item.${item.id}`)}</span>
              <span
                className="text-xs block"
                style={{ color: isWorn ? 'var(--lime)' : 'var(--muted)' }}
              >
                {isWorn ? t('items.wearing') : t(`slot.${item.slot}`)}
              </span>

              {/* the colour dot: shows the item's colour, a click opens the colour panel */}
              <button
                type="button"
                aria-label={t('items.colourOf', { item: t(`item.${item.id}`) })}
                aria-expanded={isOpen}
                title={t(`color.${shown}`)}
                onClick={e => {
                  e.stopPropagation(); // open the panel only, do not also click the card
                  setOpenId(isOpen ? null : item.id);
                }}
                className="absolute right-0 top-0 h-5 w-5 rounded-full transition-transform hover:scale-110"
                style={{ background: colorHex(shown), boxShadow: '0 0 0 2px var(--card), 0 0 0 3px var(--line)' }}
              />

              {/* the colour panel: a 3x3 grid of rectangles (grey left out) over the card's right side */}
              {isOpen && (
                <div
                  className="absolute -right-2 -top-2 z-20 grid grid-cols-3 gap-1.5 rounded-xl p-2"
                  style={{ background: 'var(--card)', border: '1px solid var(--line)', boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)' }}
                  role="radiogroup"
                  aria-label={t('items.colourOf', { item: t(`item.${item.id}`) })}
                  onClick={e => e.stopPropagation()}
                >
                  {item.colors.filter(key => key !== 'grey').map(key => (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={color === key}
                      aria-label={t(`color.${key}`)}
                      title={t(`color.${key}`)}
                      onClick={() => pickColor(item, key)}
                      className="h-6 w-10 rounded-md transition-[filter] hover:brightness-125"
                      style={{
                        background: colorHex(key),
                        boxShadow: color === key ? 'inset 0 0 0 2px var(--lime)' : 'inset 0 0 0 1px rgba(255, 255, 255, 0.15)',
                      }}
                    />
                  ))}
                </div>
              )}
            </FluidCard>
          );
        })}
      </Reveal>
    </div>
  );
}