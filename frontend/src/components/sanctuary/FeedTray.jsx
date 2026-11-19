import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Fish } from 'lucide-react';
import { FEEDS_PER_DAY } from '../../lib/feeding';
import { useI18n } from '../../i18n';
import './feedtray.css';

const DRAG_THRESHOLD = 6; // px before a press counts as a drag

// tell whether a screen point is over the element marked as the feeding target (the cat)
const overTarget = (x, y) => document.elementsFromPoint(x, y).some(el => el.closest('[data-feed-target]'));

// show the pantry: fish waiting to be given to the companion
//
// the box is a cat-food tray sealed with foil: press it and the foil peels back,
// drag the fish onto the cat and release it to feed (pointer events, so it works
// with mouse, touch and pen); let go elsewhere and the fish goes back and the foil closes;
// an empty pantry shows the fish dimmed, without foil;
// the Feed button does the same without dragging, for keyboard and screen-reader users
//
// props
// - pantry        number of fish not fed yet
// - fedToday      feeds since midnight
// - status        { canFeed, reason } from lib/feeding.js
// - catName
// - onFeed()      a fish was given
// - onDragChange(bool)  a fish is being dragged (the cat looks up)
export default function FeedTray({ pantry, fedToday, status, catName, onFeed, onDragChange }) {
  const { t } = useI18n();
  const [ghost, setGhost] = useState(null); // { x, y, over } while dragging
  const [pressed, setPressed] = useState(false); // the foil is peeled back
  const start = useRef(null);

  function handleDown(e) {
    if (!status.canFeed) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY, dragging: false };
    setPressed(true);
  }

  function handleMove(e) {
    const s = start.current;
    if (!s) return;
    if (!s.dragging && Math.hypot(e.clientX - s.x, e.clientY - s.y) < DRAG_THRESHOLD) return;
    if (!s.dragging) {
      s.dragging = true;
      onDragChange(true);
    }
    setGhost({ x: e.clientX, y: e.clientY, over: overTarget(e.clientX, e.clientY) });
  }

  function handleUp(e) {
    const s = start.current;
    start.current = null;
    if (s?.dragging) {
      onDragChange(false);
      if (overTarget(e.clientX, e.clientY)) onFeed();
    }
    setGhost(null);
    setPressed(false); // close the foil over the next fish
  }

  function handleCancel() {
    if (start.current?.dragging) onDragChange(false);
    start.current = null;
    setGhost(null);
    setPressed(false);
  }

  const hint = status.canFeed ? t('feed.drag', { catName }) : status.reason === 'full' ? t('feed.full', { catName }) : t('feed.empty');
  const empty = pantry === 0;
  const open = pressed && !empty;

  return (
    <div className="w-full mt-2 pt-6" style={{ borderTop: '1px solid var(--line)' }}>
      <div className="flex items-baseline justify-between text-base">
        <span style={{ color: 'var(--cream)' }}>{t('feed.pantry')}</span>
        <span className="text-sm" style={{ color: 'var(--muted)' }}>
          {t('feed.today', { count: fedToday, max: FEEDS_PER_DAY })}
        </span>
      </div>

      <div className="flex items-center gap-3 mt-3">
        <button
          type="button"
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={handleCancel}
          disabled={!status.canFeed}
          aria-label={t('feed.aria', { count: pantry, catName })}
          className={`feed-fish feed-box w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 disabled:cursor-not-allowed ${open ? 'feed-box--open' : ''} ${ghost ? 'feed-box--taken' : ''} ${empty ? 'feed-box--empty' : ''}`}
          style={{ background: 'var(--field)', border: '1px solid var(--line)', touchAction: 'none', opacity: status.canFeed || empty ? 1 : 0.55 }}
        >
          <Fish className="feed-box__fish w-7 h-7" style={{ color: 'var(--lime)', opacity: empty ? 0.35 : 1 }} />
          {/* draw the foil seal, peeled back while the fish is taken out */}
          <span className="feed-foil" aria-hidden="true">
            <span className="feed-foil__mark">
              <Fish className="w-5 h-5" />
            </span>
          </span>
        </button>
        <div className="flex-1 min-w-0">
          <div className="disp text-2xl leading-none">× {pantry}</div>
          <div className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{hint}</div>
        </div>
        <button type="button" className="pill px-4 py-2 text-sm" onClick={onFeed} disabled={!status.canFeed}>
          {t('feed.button')}
        </button>
      </div>

      {/* draw the fish that follows the pointer while dragging into <body> (portal), because the card around the tray has backdrop-filter, which would make position: fixed relative to the card instead of the screen */}
      {ghost &&
        createPortal(
          <div
            className="feed-ghost"
            style={{ left: ghost.x, top: ghost.y, transform: `translate(-50%, -50%) scale(${ghost.over ? 1.25 : 1})` }}
            aria-hidden="true"
          >
            <Fish className="w-8 h-8" style={{ color: 'var(--lime)' }} />
          </div>,
          document.body,
        )}
    </div>
  );
}