// limit failed attempts in memory (no extra package): at most `max` per key within `windowMs`
// good enough for one server process; several processes would need a shared store (e.g. Redis)
function createLimiter({ max, windowMs }) {
  const hits = new Map(); // key -> timestamps of the recent failures

  const recent = (key, now) => (hits.get(key) || []).filter((t) => now - t < windowMs);

  // forget keys whose failures are all older than the window, so the map does not grow forever
  setInterval(() => {
    const now = Date.now();
    for (const key of hits.keys()) if (!recent(key, now).length) hits.delete(key);
  }, windowMs).unref(); // unref: this timer alone does not keep the process running

  return {
    isBlocked(key) {
      return recent(key, Date.now()).length >= max;
    },
    fail(key) {
      const now = Date.now();
      hits.set(key, [...recent(key, now), now]);
    },
    reset(key) {
      hits.delete(key);
    },
  };
}

module.exports = { createLimiter };
