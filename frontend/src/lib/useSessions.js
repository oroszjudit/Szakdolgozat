import { useState } from 'react';
import { useToast } from '../toast';
import { useI18n } from '../i18n';
import { PRESET_MODES } from '../components/timer/timerModes';
import { subjectName } from './subjects';
import * as api from './api';

// keep the list in time order (oldest first), the same order the server sends
const byEndTime = list => [...list].sort((a, b) => new Date(a.endedAt) - new Date(b.endedAt));

// find the break length that belongs to a session's mode (it is saved with the session)
const breakMinutesOf = (modeName, customTimer) =>
  modeName === 'Custom' ? customTimer?.break : Object.values(PRESET_MODES).find(m => m.name === modeName)?.break;

// hold the signed-in user's study sessions and save every change on the server;
// the screen changes at once (optimistic update) and goes back if the server refuses
//  - applyProgress(progress)  the server's answer after a change (achievements, theme, items)
//  - syncFailed(error)        shows why a change could not be saved
export default function useSessions({ customTimer, applyProgress, syncFailed }) {
  const { showToast } = useToast();
  const { t } = useI18n();
  const [sessions, setSessions] = useState([]);

  // show the new session at once with a temporary id, then swap it for the saved one
  async function addSession(session) {
    setSessions(list => [...list, session]);
    try {
      const { session: saved, progress } = await api.createSession({
        subject: session.subject,
        seconds: session.seconds,
        mode: session.mode,
        breakMinutes: breakMinutesOf(session.mode, customTimer),
      });
      setSessions(list => list.map(s => (s.id === session.id ? saved : s)));
      applyProgress(progress);
    } catch (error) {
      setSessions(list => list.filter(s => s.id !== session.id));
      showToast(t('app.toast.sessionNotSaved', { reason: api.errorText(error, t) }));
    }
  }

  // fix a saved session's subject or length (Statistics page)
  async function editSession(updated) {
    const original = sessions.find(s => s.id === updated.id);
    setSessions(list => list.map(s => (s.id === updated.id ? updated : s)));
    try {
      const { session: saved, progress } = await api.updateSession(updated.id, { subject: updated.subject, seconds: updated.seconds });
      setSessions(list => list.map(s => (s.id === saved.id ? saved : s)));
      applyProgress(progress);
      showToast(t('app.toast.updated'), { tone: 'success' });
    } catch (error) {
      if (original) setSessions(list => list.map(s => (s.id === original.id ? original : s)));
      syncFailed(error);
    }
  }

  // delete with an Undo button in the toast (the server only marks it deleted until then: soft delete)
  async function deleteSession(session) {
    setSessions(list => list.filter(s => s.id !== session.id));
    try {
      const { progress } = await api.deleteSession(session.id);
      applyProgress(progress);
    } catch (error) {
      setSessions(list => byEndTime([...list, session]));
      syncFailed(error);
      return;
    }

    const undo = async () => {
      try {
        const { session: restored, progress } = await api.restoreSession(session.id);
        setSessions(list => byEndTime([...list, restored]));
        applyProgress(progress);
      } catch (error) {
        syncFailed(error);
      }
    };
    showToast(t('app.toast.deleted', { subject: subjectName(session.subject, t) }), {
      duration: 6000,
      action: { label: t('common.undo'), onClick: undo },
    });
  }

  return { sessions, setSessions, addSession, editSession, deleteSession };
}
