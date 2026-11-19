import { lazy, Suspense } from 'react';
import Cat from '../Cat';
import ErrorBoundary from '../errors/ErrorBoundary';
import ItemIcon from '../sanctuary/ItemIcon';
import { colorHex, getEquippedItems } from '../sanctuary/items';
import usePrefersReducedMotion from '../../motion/usePrefersReducedMotion';
import '../sanctuary/sanctuary.css';

// download three.js only when a cat is first shown, because it is large
const CatScene = lazy(() => import('./CatScene'));

// check once whether the browser can draw WebGL (3D)
let webglCache = null;
function hasWebGL() {
  if (webglCache !== null) return webglCache;
  try {
    const canvas = document.createElement('canvas');
    webglCache = Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    webglCache = false;
  }
  return webglCache;
}

// show the old 2D cat with its 2D items, only without WebGL or if the model fails
function FlatCat({ base, equipped }) {
  const worn = getEquippedItems(equipped);
  return (
    <>
      <div className="cat-stage__cat">
        <Cat mood={base === 'Sleeping' ? 'rest' : 'awake'} />
      </div>
      {Object.entries(worn).map(([slot, { item, color }]) => (
        <ItemIcon key={slot} id={item.id} color={colorHex(color)} className={`cat-stage__item cat-stage__item--${slot}`} size={null} />
      ))}
    </>
  );
}

// show the companion in 3D
//
// props
// - base      looping animation name (see catAnimation.js: baseAnimation)
// - reaction  { name, id } one-off animation; a new id plays it again
//             ({ name: null, id } stops the reaction that is playing)
// - equipped  worn items { slot: { id, color } }
// - fur       fur colour id (see sanctuary/furs.js), default: the model's own black
// - loopBase  repeat the base clip (e.g. Walk while moving) instead of playing it once
// - facing    'front' | 'right' | 'left' (turns smoothly)
// - lookAtPointer  the pupils follow the mouse (default; not during clips with their own eye work)
// - framing   'full' (whole cat, room to lie down), 'close' (sitting cat fills the box)
//             or 'portrait' (head and shoulders, for small boxes)
// - maxSeconds  optional: one-off clips are sped up to take at most this long
//
// fall back to the 2D cat if WebGL is missing or the model cannot load;
// with "reduce motion" the cat only idles (or sleeps), without reactions
export default function Cat3D({ base = 'Idle', reaction = null, equipped = {}, fur = 'black', framing = 'full', loopBase = false, facing = 'front', lookAtPointer = true, maxSeconds = null }) {
  const reducedMotion = usePrefersReducedMotion();

  const flat = <FlatCat base={base} equipped={equipped} />;
  if (!hasWebGL()) return flat;

  return (
    <ErrorBoundary fallback={() => flat}>
      {/* show an empty stage while loading (never the 2D placeholder cat) */}
      <Suspense fallback={<div className="cat-stage__cat" />}>
        <div className="cat-stage__cat">
          <CatScene
            base={base}
            reaction={reaction}
            equipped={equipped}
            fur={fur}
            reducedMotion={reducedMotion}
            framing={framing}
            loopBase={loopBase}
            facing={facing}
            lookAtPointer={lookAtPointer}
            maxSeconds={maxSeconds}
          />
        </div>
      </Suspense>
    </ErrorBoundary>
  );
}