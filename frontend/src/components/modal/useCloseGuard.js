import { useEffect, useRef, useState } from 'react';

// close a dialog on Escape, on × and on a click outside, but ask first while it holds unsaved changes
// (used by Modal and AuthModal); returns { asking, requestClose, stay }: `asking` shows the DiscardPrompt
export default function useCloseGuard({ dirty, onClose }) {
  const [asking, setAsking] = useState(false);

  // keep the latest values for the key handler, without binding it again
  const latest = useRef({ dirty, onClose });
  latest.current = { dirty, onClose };

  const requestClose = () => (latest.current.dirty ? setAsking(true) : latest.current.onClose());

  useEffect(() => {
    const onKey = e => {
      if (e.key !== 'Escape') return;
      if (latest.current.dirty) setAsking(true);
      else latest.current.onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return { asking, requestClose, stay: () => setAsking(false) };
}
