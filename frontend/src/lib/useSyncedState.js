import { useCallback, useRef, useState } from 'react';

// keep a state that also saves itself to the server
//
// the setter works like React's (a value or an updater function), so the
// pages that receive it (Settings, Onboarding, Sanctuary...) need no change;
// the screen updates at once (optimistic update), and if saving fails, the old
// value comes back and onError is called
//
// set(value, { sync: false }) only changes the screen: use it when the value
// itself came from the server (loading the state, signing out)
//
// - initial  the starting value
// - save(next, prev)  returns a Promise that saves the change
// - onError(error)  called when saving failed
export default function useSyncedState(initial, save, onError) {
  const [value, setValue] = useState(initial);
  const valueRef = useRef(value);
  const saveRef = useRef(save);
  const errorRef = useRef(onError);
  saveRef.current = save;
  errorRef.current = onError;

  const set = useCallback((next, { sync = true } = {}) => {
    const prev = valueRef.current;
    const resolved = typeof next === 'function' ? next(prev) : next;
    if (Object.is(resolved, prev)) return;
    valueRef.current = resolved;
    setValue(resolved);
    if (!sync) return;

    Promise.resolve()
      .then(() => saveRef.current(resolved, prev))
      .catch(error => {
        // roll back only if nothing newer was set in the meantime
        if (valueRef.current === resolved) {
          valueRef.current = prev;
          setValue(prev);
        }
        errorRef.current?.(error);
      });
  }, []);

  return [value, set];
}
