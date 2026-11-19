import { Heart } from 'lucide-react';
import Cat3D from '../cat3d/Cat3D';
import { useI18n } from '../../i18n';
import './sanctuary.css';

// show the companion with the items it wears (3D model, see components/cat3d)
//
// props
// - equipped    worn items { slot: { id, color } }
// - catName
// - base        looping animation (catAnimation.js: baseAnimation)
// - reaction    { name, id } one-off animation (catAnimation.js: makeReaction)
// - framing     camera framing, see Cat3D (default: close)
// - loopBase, facing, lookAtPointer: passed on to Cat3D
// - onPet       optional: the cat can be clicked (petted)
// - fur         fur colour id (see furs.js)
//
// feeding (optional)
// - feedTarget  this cat accepts dropped fish (marks it with data-feed-target)
// - expecting   a fish is being dragged: the stage glows and leans in
// - hearts      changes after each feed (e.g. a timestamp): replays the hearts
export default function CatStage({ equipped, catName, base = 'Idle', reaction = null, feedTarget = false, expecting = false, hearts = null, framing = 'close', onPet = null, fur = 'black', ...motion }) {
  const { t } = useI18n();
  const description = Object.values(equipped || {})
    .filter(Boolean)
    .map(({ id, color }) => `${t(`color.${color}`).toLowerCase()} ${t(`item.${id}`).toLowerCase()}`)
    .join(', ');

  const stage = (
    <div
      className={`cat-stage ${expecting ? 'cat-stage--expecting' : ''}`}
      role="img"
      aria-label={description ? t('cat.wearing', { catName, items: description }) : catName}
      data-feed-target={feedTarget ? '' : undefined}
    >
      <div className="cat-stage__glow" />
      <Cat3D base={base} reaction={reaction} equipped={equipped} fur={fur} framing={framing} {...motion} />
      {hearts && (
        <div key={hearts} className="cat-stage__hearts" aria-hidden="true">
          {[0, 1, 2].map(i => (
            <Heart key={i} className="cat-stage__heart" style={{ '--i': i }} />
          ))}
        </div>
      )}
    </div>
  );

  if (!onPet) return stage;
  // make the cat clickable: a click pets it
  return (
    <button type="button" onClick={onPet} className="block w-full cursor-pointer rounded-3xl" aria-label={t('cat.pet', { catName })} data-cy="cat-pet">
      {stage}
    </button>
  );
}