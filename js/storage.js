/**
 * Storage Manager for G0407 - Magnetic Field
 * Persists level unlocks, best scores, completion times, ratings, and audio/visual settings.
 */
(function (MF) {
  class StorageManager {
  constructor(storageKey = 'g0407_magnetic_field_save_v1') {
    this.storageKey = storageKey;
    this.data = this._load();
  }

  _defaultData() {
    return {
      unlockedLevel: 1,
      levels: {
        1: { completed: false, bestScore: 0, bestTime: null, rating: null },
        2: { completed: false, bestScore: 0, bestTime: null, rating: null },
        3: { completed: false, bestScore: 0, bestTime: null, rating: null },
        4: { completed: false, bestScore: 0, bestTime: null, rating: null },
      },
      settings: {
        soundEnabled: true,
        musicEnabled: true,
        showFieldLines: true,
        showForceVectors: true,
      },
    };
  }

  _load() {
    const defaults = this._defaultData();
    try {
      const raw = window.localStorage.getItem(this.storageKey);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: Math.max(1, Math.min(4, Number(parsed.unlockedLevel) || 1)),
        levels: {
          1: { ...defaults.levels[1], ...(parsed.levels?.[1] || {}) },
          2: { ...defaults.levels[2], ...(parsed.levels?.[2] || {}) },
          3: { ...defaults.levels[3], ...(parsed.levels?.[3] || {}) },
          4: { ...defaults.levels[4], ...(parsed.levels?.[4] || {}) },
        },
        settings: {
          ...defaults.settings,
          ...(parsed.settings || {}),
        },
      };
    } catch {
      return defaults;
    }
  }

  _save() {
    try {
      window.localStorage.setItem(this.storageKey, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  }

  getUnlockedLevel() {
    return this.data.unlockedLevel;
  }

  getLevelData(levelId) {
    return this.data.levels[levelId] || {
      completed: false,
      bestScore: 0,
      bestTime: null,
      rating: null,
    };
  }

  getAllLevelsData() {
    return this.data.levels;
  }

  getCompletedCount() {
    return Object.values(this.data.levels).filter((lvl) => lvl.completed).length;
  }

  getTotalBestScore() {
    return Object.values(this.data.levels).reduce(
      (sum, lvl) => sum + (lvl.bestScore || 0),
      0
    );
  }

  getTotalBestTime() {
    return Object.values(this.data.levels).reduce(
      (sum, lvl) => sum + (typeof lvl.bestTime === 'number' ? lvl.bestTime : 0),
      0
    );
  }

  recordLevelCompletion(levelId, score, elapsedTime, rating) {
    const prev = this.getLevelData(levelId);
    const ratingRank = { Bronze: 1, Silver: 2, Gold: 3 };
    const prevRank = ratingRank[prev.rating] || 0;
    const newRank = ratingRank[rating] || 0;

    this.data.levels[levelId] = {
      completed: true,
      bestScore: Math.max(prev.bestScore || 0, score),
      bestTime:
        prev.bestTime === null
          ? elapsedTime
          : Math.min(prev.bestTime, elapsedTime),
      rating: newRank >= prevRank ? rating : prev.rating,
    };

    if (levelId < 4 && this.data.unlockedLevel < levelId + 1) {
      this.data.unlockedLevel = levelId + 1;
    }

    this._save();
  }

  getSettings() {
    return { ...this.data.settings };
  }

  updateSettings(partial) {
    this.data.settings = { ...this.data.settings, ...partial };
    this._save();
  }

  resetProgress() {
    const settings = this.getSettings();
    this.data = this._defaultData();
      this.data.settings = settings;
      this._save();
    }
  }

  MF.StorageManager = StorageManager;
})((window.MF = window.MF || {}));
