import { Lock } from 'lucide-react';
import { FluidCard } from '../fluid';
import { Reveal } from '../../motion';
import { useI18n } from '../../i18n';
import { FURS, furAchievementId, unlockedFurIds } from './furs';

// the model's own black, shown on the swatch (the 3D cat is not tinted for it)
const BLACK_SWATCH = '#16131c';

// show a colour as a round swatch, the size of an item icon
function Swatch({ hex, stripe, pattern }) {
  // a tabby swatch shows its stripes, a Siamese one its dark points round a light middle, socks a white bottom
  const background =
    pattern === 'points'
      ? `radial-gradient(circle, ${hex} 45%, ${stripe} 75%)`
      : pattern === 'socks'
        ? `linear-gradient(${hex} 60%, ${stripe} 60%)`
        : stripe ? `repeating-linear-gradient(115deg, ${hex} 0 5px, ${stripe} 5px 8px)` : hex || BLACK_SWATCH;
  return <span className="block w-9 h-9 rounded-full" style={{ background, border: '1px solid var(--line)' }} aria-hidden="true" />;
}

// let the user pick the cat's fur colour, with the same cards as the items (ItemShelf);
// locked colours show which achievement opens them
//
// props
// - feeds     feed times (the cat-care achievements are counted from them)
// - fur       the chosen fur id
// - onChoose(furId)
export default function FurPicker({ feeds, fur, onChoose }) {
  const { t } = useI18n();
  const unlocked = unlockedFurIds(feeds);

  return (
    <Reveal variant="stagger" className="grid grid-cols-2 sm:grid-cols-3 gap-3" role="radiogroup" aria-label={t('sanctuary.fur')}>
      {FURS.map(({ id, hex, stripe, pattern }, index) => {
        if (!unlocked.has(id)) {
          const how = t(`ach.${furAchievementId(id)}.text`);
          return (
            <div
              key={id}
              className="relative rounded-2xl p-4"
              style={{ border: '1px dashed var(--line)', opacity: 0.55, '--i': index }}
              aria-label={t('fur.lockedAria', { fur: t(`fur.${id}`), how })}
            >
              <Lock className="absolute top-3 right-3 w-3.5 h-3.5" style={{ color: 'var(--muted)' }} />
              <Swatch hex={hex} stripe={stripe} pattern={pattern} />
              <span className="text-sm font-semibold mt-2 block">{t(`fur.${id}`)}</span>
              <span className="text-xs block" style={{ color: 'var(--muted)' }}>{how}</span>
            </div>
          );
        }

        const selected = id === fur;
        return (
          <FluidCard
            key={id}
            as="button"
            type="button"
            role="radio"
            aria-checked={selected}
            selected={selected}
            onClick={() => onChoose(id)}
            data-cy={`fur-${id}`}
            className="text-left rounded-2xl p-4"
            style={{ background: 'var(--card)', border: `1px solid ${selected ? 'var(--lime)' : 'var(--line)'}`, '--i': index }}
          >
            <Swatch hex={hex} stripe={stripe} pattern={pattern} />
            <span className="text-sm font-semibold mt-2 block">{t(`fur.${id}`)}</span>
            <span className="text-xs block" style={{ color: selected ? 'var(--lime)' : 'var(--muted)' }}>
              {selected ? t('items.wearing') : t('sanctuary.fur')}
            </span>
          </FluidCard>
        );
      })}
    </Reveal>
  );
}
