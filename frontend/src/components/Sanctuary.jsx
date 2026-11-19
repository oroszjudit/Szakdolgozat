import { useState } from 'react';
import { BookOpen, Fish } from 'lucide-react';
import { useToast } from '../toast';
import { useI18n } from '../i18n';
import CatStage from './sanctuary/CatStage';
import ThemePicker from './sanctuary/ThemePicker';
import ItemShelf from './sanctuary/ItemShelf';
import FeedTray from './sanctuary/FeedTray';
import FurPicker from './sanctuary/FurPicker';
import { computeMood } from '../lib/mood';
import { sumSeconds } from '../lib/stats';
import { playPurr } from '../lib/alerts';
import { feedStatus, feedsToday, pantryCount } from '../lib/feeding';
import { baseAnimation, makeReaction } from './cat3d/catAnimation';

// draw one labelled meter (0–100) under the mood
function Meter({ label, value, Icon }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-1.5">
        <span className="flex items-center gap-1.5" style={{ color: 'var(--cream)' }}>
          <Icon className="w-4 h-4" style={{ color: 'var(--lime)' }} /> {label}
        </span>
        <span style={{ color: 'var(--text)' }}>{value}%</span>
      </div>
      <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--slot)' }}>
        <div
          className="h-full rounded-full transition-all duration-700"
          role="meter"
          aria-label={label}
          aria-valuenow={value}
          aria-valuemin={0}
          aria-valuemax={100}
          style={{ width: `${value}%`, background: 'linear-gradient(90deg, var(--olive), var(--lime))' }}
        />
      </div>
    </div>
  );
}

// show the companion (mood and feeding), the app theme and the items it can wear
// (account and app preferences live on the Settings page)
//
// onFeed() saves the feed on the server and resolves to true if it worked;
// the server checks the same pantry and daily limit as lib/feeding.js
export default function Sanctuary({ catName, sessions, feeds, onFeed, equipped, setEquipped, fur = 'black', setFur = () => {}, purr = true }) {
  const { showToast } = useToast();
  const { t } = useI18n();
  const [expecting, setExpecting] = useState(false); // a fish is being dragged
  const [hearts, setHearts] = useState(null); // replays the hearts after a feed
  const [catReaction, setCatReaction] = useState(() => makeReaction('greet')); // waves when the page opens
  const [feeding, setFeeding] = useState(false); // one feed request at a time

  const studyMinutes = Math.floor(sumSeconds(sessions) / 60); // items unlock by total study time
  const mood = computeMood(sessions, new Date(), feeds);
  const status = feedStatus(sessions, feeds);

  async function feed() {
    if (!status.canFeed || feeding) return;
    setFeeding(true);
    const before = mood.fullness;
    const after = computeMood(sessions, new Date(), [...feeds, new Date().toISOString()]).fullness;
    const ok = await onFeed();
    setFeeding(false);
    if (!ok) return; // App has already shown why
    setHearts(Date.now());
    setCatReaction(makeReaction('fed'));
    if (purr) playPurr('fed');
    showToast(t('sanctuary.toast.fed', { catName, before, after }), { tone: 'success' });
  }

  // be happy and purr when the cat is clicked
  function petCat() {
    setCatReaction(makeReaction('pet'));
    if (purr) playPurr('petted');
  }

  // change the fur colour
  function chooseFur(id) {
    if (id === fur) return;
    setFur(id);
    showToast(t('sanctuary.toast.fur', { catName, fur: t(`fur.${id}`).toLowerCase() }), { tone: 'success' });
  }

  // wear an item, change the colour of the worn one, or take it off
  function selectItem(item, color) {
    const worn = equipped[item.slot];
    const colorName = t(`color.${color}`).toLowerCase();
    const itemName = t(`item.${item.id}`);

    if (worn?.id === item.id && worn.color === color) {
      setEquipped(prev => {
        const next = { ...prev };
        delete next[item.slot];
        return next;
      });
      showToast(t('sanctuary.toast.removed', { item: itemName }));
      return;
    }

    setEquipped(prev => ({ ...prev, [item.slot]: { id: item.id, color } }));
    if (worn?.id === item.id) showToast(t('sanctuary.toast.recoloured', { item: itemName, color: colorName }), { tone: 'success' });
    else showToast(t('sanctuary.toast.wearing', { catName, item: itemName.toLowerCase(), color: colorName }), { tone: 'success' });
  }

  return (
    <div className="pb-32 relative">
      <main data-cy="sanctuary-page" className="page-enter relative mx-auto px-4 sm:px-6 mt-4" style={{ width: 'min(96vw, 1680px)' }}>
        <h1 className="disp text-4xl">{t('nav.sanctuary')}</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
          {t('sanctuary.subtitle', { catName })}
        </p>

        <div className="grid lg:grid-cols-[1fr_1.5fr] gap-x-16 gap-y-12 mt-10">
          <aside className="card p-8 sm:p-10 flex flex-col items-center self-start lg:sticky lg:top-28" style={{ borderRadius: 30 }}>
            <div className="w-60 lg:w-72">
              <CatStage
                equipped={equipped}
                catName={catName}
                base={baseAnimation({ expecting, moodKey: mood.key })}
                reaction={catReaction}
                feedTarget
                expecting={expecting}
                hearts={hearts}
                onPet={petCat}
                fur={fur}
              />
            </div>
            <div className="disp text-3xl mt-6">{catName}</div>

            {/* show the mood as two meters: desire to learn (70%) and fullness (30%), see lib/mood.js */}
            <div className="w-full mt-8">
              <div className="flex justify-between items-baseline text-base mb-6">
                <span style={{ color: 'var(--cream)' }}>{t('sanctuary.mood')}</span>
                <span className="font-semibold" style={{ color: 'var(--lime)' }}>{t(`mood.${mood.key}`)}</span>
              </div>
              <div className="flex flex-col gap-4">
                <Meter label={t('sanctuary.desire')} value={mood.desire} Icon={BookOpen} />
                <Meter label={t('sanctuary.fullness')} value={mood.fullness} Icon={Fish} />
              </div>
            </div>

            <div className="w-full mt-8" />

            <FeedTray
              pantry={pantryCount(sessions, feeds)}
              fedToday={feedsToday(feeds)}
              status={status}
              catName={catName}
              onFeed={feed}
              onDragChange={setExpecting}
            />
          </aside>

          <div className="flex flex-col gap-16">
            <section>
              <h2 className="disp text-2xl mb-2">{t('sanctuary.theme')}</h2>
              <p className="text-sm mb-7" style={{ color: 'var(--muted)' }}>
                {t('sanctuary.themeText')}
              </p>
              <ThemePicker sessions={sessions} />
            </section>

            <section>
              <h2 className="disp text-2xl mb-2">{t('sanctuary.fur')}</h2>
              <p className="text-sm mb-7" style={{ color: 'var(--muted)' }}>
                {t('sanctuary.furText')}
              </p>
              <FurPicker feeds={feeds} fur={fur} onChoose={chooseFur} />
            </section>

            <section>
              <h2 className="disp text-2xl mb-2">{t('sanctuary.items')}</h2>
              <p className="text-sm mb-7" style={{ color: 'var(--muted)' }}>
                {t('sanctuary.itemsText')}
              </p>
              <ItemShelf studyMinutes={studyMinutes} equipped={equipped} onSelect={selectItem} />
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}