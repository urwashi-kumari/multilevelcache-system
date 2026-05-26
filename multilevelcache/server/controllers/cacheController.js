import MultiLevelCache from '../cache/MultiLevelCache.js';

// Single shared cache instance for the lifetime of the server process
const cache = new MultiLevelCache();

// ── PUT /api/cache/put ────────────────────────────────────────────────────────
export const putKey = (req, res) => {
  try {
    const { key, value, ttl } = req.body;

    if (!key || key.toString().trim() === '') {
      return res.status(400).json({ success: false, error: 'key is required and must be non-empty' });
    }
    if (value === undefined || value === null || value.toString().trim() === '') {
      return res.status(400).json({ success: false, error: 'value is required and must be non-empty' });
    }

    const parsedTtl = ttl !== undefined ? Number(ttl) : 0;
    if (isNaN(parsedTtl) || parsedTtl < 0) {
      return res.status(400).json({ success: false, error: 'ttl must be a non-negative number (0 = no expiry)' });
    }

    cache.put(key.toString().trim(), value.toString().trim(), parsedTtl);

    return res.status(200).json({
      success: true,
      message: `PUT ${key} → Added to L1`,
      key,
      value,
      ttl: parsedTtl,
    });
  } catch (err) {
    console.error('[putKey]', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

// ── GET /api/cache/get/:key ───────────────────────────────────────────────────
export const getKey = (req, res) => {
  try {
    const { key } = req.params;
    if (!key || key.trim() === '') {
      return res.status(400).json({ success: false, error: 'key param is required' });
    }

    const result = cache.get(key.trim());

    return res.status(200).json({
      success: true,
      key,
      value: result.value,
      level: result.level,          // 'L1' | 'L2' | 'L3' | 'MISS'
      hit: result.level !== 'MISS',
    });
  } catch (err) {
    console.error('[getKey]', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

// ── DELETE /api/cache/delete/:key ─────────────────────────────────────────────
export const deleteKey = (req, res) => {
  try {
    const { key } = req.params;
    if (!key || key.trim() === '') {
      return res.status(400).json({ success: false, error: 'key param is required' });
    }

    const removed = cache.L1.remove(key) || cache.L2.remove(key) || cache.L3.remove(key);
    if (removed) {
      return res.status(200).json({ success: true, message: `Deleted key ${key}` });
    }
    return res.status(404).json({ success: false, error: `Key not found: ${key}` });
  } catch (err) {
    console.error('[deleteKey]', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

// ── POST /api/cache/reset ─────────────────────────────────────────────────────
export const resetCache = (req, res) => {
  try {
    cache.reset();
    return res.status(200).json({ success: true, message: 'Cache fully reset' });
  } catch (err) {
    console.error('[resetCache]', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

// ── GET /api/cache/stats ──────────────────────────────────────────────────────
export const getStats = (req, res) => {
  try {
    const stats = cache.getStats();
    return res.status(200).json({ success: true, ...stats });
  } catch (err) {
    console.error('[getStats]', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

// ── POST /api/cache/policy ────────────────────────────────────────────────────
export const setPolicy = (req, res) => {
  try {
    const { policy } = req.body;
    if (!policy || (policy !== 'LRU' && policy !== 'LFU')) {
      return res.status(400).json({ success: false, error: 'policy must be "LRU" or "LFU"' });
    }
    console.log(`[setPolicy] Changing policy to ${policy}`);
    cache.setPolicy(policy);
    console.log('[setPolicy] Policy change complete.');
    return res.status(200).json({ success: true, message: `Policy set to ${policy}` });
  } catch (err) {
    console.error('[setPolicy]', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

// ── POST /api/cache/simulate ──────────────────────────────────────────────────
export const simulateRequests = (req, res) => {
  try {
    console.log('[simulateRequests] Starting simulation with policy:', cache.policy);
    const operations = 20;
    let puts = 0;
    let gets = 0;

    for (let i = 0; i < operations; i++) {
      const isPut = Math.random() > 0.4;
      const key = `sim_${Math.floor(Math.random() * 15)}`;

      if (isPut) {
        const value = `val-${Math.floor(Math.random() * 100)}`;
        const ttl = Math.random() > 0.7 ? Math.floor(Math.random() * 10) + 5 : 0;
        cache.put(key, value, ttl);
        puts++;
      } else {
        cache.get(key);
        gets++;
      }
    }

    return res.status(200).json({
      success: true,
      message: `Simulated ${operations} operations (${puts} PUTs, ${gets} GETs)`,
      operations,
      puts,
      gets,
    });
  } catch (err) {
    console.error('[simulateRequests]', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};
