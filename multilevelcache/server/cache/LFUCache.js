export default class LFUCache {
  constructor(capacity = 5) {
    this.capacity = capacity;
    this.items = new Map();
    this.frequencyMap = new Map();
    this.minFrequency = 0;
  }

  _createEntry(key, value, ttl) {
    const expiresAt = ttl > 0 ? Date.now() + ttl * 1000 : 0;
    return {
      key,
      value,
      ttl,
      expiresAt,
      frequency: 1,
      createdAt: Date.now(),
    };
  }

  _isExpired(entry) {
    return entry && entry.expiresAt > 0 && Date.now() > entry.expiresAt;
  }

  _removeIfExpired(entry, key) {
    if (!entry) return false;
    if (this._isExpired(entry)) {
      this.remove(key);
      return true;
    }
    return false;
  }

  _addToFrequencyMap(entry) {
    const set = this.frequencyMap.get(entry.frequency) || new Set();
    set.add(entry);
    this.frequencyMap.set(entry.frequency, set);
  }

  _removeFromFrequencyMap(entry) {
    const set = this.frequencyMap.get(entry.frequency);
    if (!set) return;
    set.delete(entry);
    if (set.size === 0) {
      this.frequencyMap.delete(entry.frequency);
      if (this.minFrequency === entry.frequency) {
        this.minFrequency += 1;
      }
    }
  }

  _evict() {
    const lowest = this.frequencyMap.get(this.minFrequency);
    if (!lowest || lowest.size === 0) return null;

    let oldest = null;
    for (const entry of lowest) {
      if (!oldest || entry.createdAt < oldest.createdAt) {
        oldest = entry;
      }
    }

    if (!oldest) return null;
    lowest.delete(oldest);
    if (lowest.size === 0) {
      this.frequencyMap.delete(this.minFrequency);
    }

    this.items.delete(oldest.key);
    return oldest;
  }

  _incrementFrequency(entry) {
    this._removeFromFrequencyMap(entry);
    entry.frequency += 1;
    this._addToFrequencyMap(entry);
  }

  get(key) {
    const entry = this.items.get(key);
    if (!entry || this._removeIfExpired(entry, key)) {
      return null;
    }
    this._incrementFrequency(entry);
    return entry;
  }

  put(key, value, ttl = 0) {
    if (this.capacity === 0) return null;
    const expiresAt = ttl > 0 ? Date.now() + ttl * 1000 : 0;

    if (this.items.has(key)) {
      const entry = this.items.get(key);
      entry.value = value;
      entry.ttl = ttl;
      entry.expiresAt = expiresAt;
      this._incrementFrequency(entry);
      return null;
    }

    const entry = this._createEntry(key, value, ttl);
    this.items.set(key, entry);
    this.minFrequency = 1;
    this._addToFrequencyMap(entry);

    if (this.items.size > this.capacity) {
      return this._evict();
    }

    return null;
  }

  remove(key) {
    const entry = this.items.get(key);
    if (!entry) return false;
    this._removeFromFrequencyMap(entry);
    this.items.delete(key);
    return true;
  }

  reset() {
    this.items.clear();
    this.frequencyMap.clear();
    this.minFrequency = 0;
  }

  size() {
    return this.items.size;
  }

  entries() {
    return Array.from(this.items.values()).map((entry) => ({
      key: entry.key,
      value: entry.value,
      ttl: entry.ttl,
      expiresAt: entry.expiresAt,
      frequency: entry.frequency,
    }));
  }
}
