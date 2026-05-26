export default class LRUCache {
  constructor(capacity = 3) {
    this.capacity = capacity;
    this.cache = new Map();
  }

  _createEntry(key, value, ttl) {
    const expiresAt = ttl > 0 ? Date.now() + ttl * 1000 : 0;
    return { key, value, ttl, expiresAt, frequency: 1, createdAt: Date.now() };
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

  get(key) {
    const entry = this.cache.get(key);
    if (!entry || this._removeIfExpired(entry, key)) {
      return null;
    }
    this.cache.delete(key);
    this.cache.set(key, entry);
    return entry;
  }

  put(key, value, ttl = 0) {
    const entry = this._createEntry(key, value, ttl);
    if (this.cache.has(key)) {
      this.cache.delete(key);
    }
    this.cache.set(key, entry);

    if (this.cache.size > this.capacity) {
      const oldestKey = this.cache.keys().next().value;
      const oldestEntry = this.cache.get(oldestKey);
      this.cache.delete(oldestKey);
      return oldestEntry;
    }

    return null;
  }

  remove(key) {
    return this.cache.delete(key);
  }

  reset() {
    this.cache.clear();
  }

  size() {
    return this.cache.size;
  }

  entries() {
    return Array.from(this.cache.values()).map((entry) => ({
      key: entry.key,
      value: entry.value,
      ttl: entry.ttl,
      expiresAt: entry.expiresAt,
      frequency: entry.frequency,
    }));
  }
}
