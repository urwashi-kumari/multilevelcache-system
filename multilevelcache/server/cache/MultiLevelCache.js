import LRUCache from './LRUCache.js';
import LFUCache from './LFUCache.js';

const LEVEL_SIZES = {
  L1: 3,
  L2: 5,
  L3: 7,
};

export default class MultiLevelCache {
  constructor() {
    this.policy = 'LRU';
    this.reset();
    this.hits = 0;
    this.misses = 0;
  }

  _buildCache(level) {
    const capacity = LEVEL_SIZES[level] || 3;
    return this.policy === 'LFU' ? new LFUCache(capacity) : new LRUCache(capacity);
  }

  reset() {
    this.L1 = this._buildCache('L1');
    this.L2 = this._buildCache('L2');
    this.L3 = this._buildCache('L3');
    this.hits = 0;
    this.misses = 0;
  }

  setPolicy(policy) {
    if (policy !== 'LRU' && policy !== 'LFU') {
      throw new Error('Policy must be LRU or LFU');
    }
    if (policy === this.policy) return;
    this.policy = policy;
    this.reset();
  }

  _demote(entry, cache) {
    if (!entry || !cache) return null;
    const evicted = cache.put(entry.key, entry.value, entry.ttl);
    if (cache === this.L2 && evicted) {
      this.L3.put(evicted.key, evicted.value, evicted.ttl);
    }
    return evicted;
  }

  put(key, value, ttl = 0) {
    this.L1.remove(key);
    this.L2.remove(key);
    this.L3.remove(key);

    const evictedFromL1 = this.L1.put(key, value, ttl);
    if (evictedFromL1) {
      const evictedFromL2 = this.L2.put(evictedFromL1.key, evictedFromL1.value, evictedFromL1.ttl);
      if (evictedFromL2) {
        this.L3.put(evictedFromL2.key, evictedFromL2.value, evictedFromL2.ttl);
      }
    }
  }

  get(key) {
    const l1Item = this.L1.get(key);
    if (l1Item) {
      this.hits += 1;
      return { value: l1Item.value, level: 'L1' };
    }

    const l2Item = this.L2.get(key);
    if (l2Item) {
      this.L2.remove(key);
      const evictedFromL1 = this.L1.put(key, l2Item.value, l2Item.ttl);
      if (evictedFromL1) {
        const evictedFromL2 = this.L2.put(evictedFromL1.key, evictedFromL1.value, evictedFromL1.ttl);
        if (evictedFromL2) {
          this.L3.put(evictedFromL2.key, evictedFromL2.value, evictedFromL2.ttl);
        }
      }
      this.hits += 1;
      return { value: l2Item.value, level: 'L2' };
    }

    const l3Item = this.L3.get(key);
    if (l3Item) {
      this.L3.remove(key);
      const evictedFromL1 = this.L1.put(key, l3Item.value, l3Item.ttl);
      if (evictedFromL1) {
        const evictedFromL2 = this.L2.put(evictedFromL1.key, evictedFromL1.value, evictedFromL1.ttl);
        if (evictedFromL2) {
          this.L3.put(evictedFromL2.key, evictedFromL2.value, evictedFromL2.ttl);
        }
      }
      this.hits += 1;
      return { value: l3Item.value, level: 'L3' };
    }

    this.misses += 1;
    return { value: null, level: 'MISS' };
  }

  getStats() {
    return {
      policy: this.policy,
      hits: this.hits,
      misses: this.misses,
      capacity: LEVEL_SIZES,
      sizes: {
        L1: this.L1.size(),
        L2: this.L2.size(),
        L3: this.L3.size(),
      },
    };
  }
}
