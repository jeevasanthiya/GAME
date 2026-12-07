/**
 * Storage Manager for G0407 - Magnetic Field
 * Persists 8-level unlocks, best scores, completion times, star ratings,
 * unlocked achievements, lifetime lab stats, and accessibility/visual settings.
 */
(function (MF) {
  const TOTAL_LEVELS = 8;

  class StorageManager {
    constructor(storageKey = 'g0407_magnetic_field_save_v2') {
      this.storageKey = storageKey;
      this.legacyKey = 'g0407_magnetic_field_save_v1';
      this.data = this._load();
    }

    _defaultLevelEntry() {
      return {
        completed: false,
        bestScore: 0,
        bestTime: null,
        rating: null,
      };
    }

    _defaultData() {
      const levels = {};
      for (let i = 1; i <= TOTAL_LEVELS; i++) {
        levels[i] = this._defaultLevelEntry();
      }
      return {
        unlockedLevel: 1,
        levels,
        achievements: {},
        stats: {
          totalDeliveries: 0,
          totalSwitches: 0,
          totalPortals: 0,
          totalHazardHits: 0,
          hintsUsed: 0,
        },
        settings: {
          soundEnabled: true,
          musicEnabled: true,
          showFieldLines: true,
          showForceVectors: true,
          showTrajectoryPreview: true,
          colorblindLabels: false,
          screenShake: true,
        },
      };
    }

    _load() {
      const defaults = this._defaultData();
      try {
        let raw = window.localStorage.getItem(this.storageKey);
        if (!raw) {
          raw = window.localStorage.getItem(this.legacyKey);
        }
        if (!raw) return defaults;

        const parsed = JSON.parse(raw);
        const levels = {};
        for (let i = 1; i <= TOTAL_LEVELS; i++) {
          levels[i] = { ...defaults.levels[i], ...(parsed.levels?.[i] || {}) };
        }
        return {
          unlockedLevel: Math.max(
            1,
            Math.min(TOTAL_LEVELS, Number(parsed.unlockedLevel) || 1)
          ),
          levels,
          achievements: { ...(parsed.achievements || {}) },
          stats: { ...defaults.stats, ...(parsed.stats || {}) },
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

    getTotalLevels() {
      return TOTAL_LEVELS;
    }

    getUnlockedLevel() {
      return this.data.unlockedLevel;
    }

    getLevelData(levelId) {
      return this.data.levels[levelId] || this._defaultLevelEntry();
    }

    getAllLevelsData() {
      return this.data.levels;
    }

    getCompletedCount() {
      return Object.values(this.data.levels).filter((lvl) => lvl.completed).length;
    }

    getTotalStars() {
      const starMap = { Bronze: 1, Silver: 2, Gold: 3 };
      return Object.values(this.data.levels).reduce(
        (sum, lvl) => sum + (starMap[lvl.rating] || 0),
        0
      );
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

      if (levelId < TOTAL_LEVELS && this.data.unlockedLevel < levelId + 1) {
        this.data.unlockedLevel = levelId + 1;
      }

      this._save();
    }

    hasAchievement(id) {
      return Boolean(this.data.achievements[id]);
    }

    getUnlockedAchievements() {
      return { ...this.data.achievements };
    }

    unlockAchievement(id) {
      if (this.data.achievements[id]) return false;
      this.data.achievements[id] = Date.now();
      this._save();
      return true;
    }

    getStats() {
      return { ...this.data.stats };
    }

    incrementStat(key, amount = 1) {
      if (!(key in this.data.stats)) {
        this.data.stats[key] = 0;
      }
      this.data.stats[key] += amount;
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

  MF.TOTAL_LEVELS = TOTAL_LEVELS;
  MF.StorageManager = StorageManager;
})((window.MF = window.MF || {}));
