// read and write localStorage safely: storage can fail (private mode, full disk)

export function loadJSON(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

// save a value as JSON; null removes the key
export function saveJSON(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // keep the data in memory for this session when the storage is unavailable
  }
}
