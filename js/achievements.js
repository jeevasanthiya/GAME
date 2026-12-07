/**
 * Achievement & Lab Badge System for G0407 - Magnetic Field
 */
(function (MF) {
  const ACHIEVEMENTS = [
    {
      id: 'first_spark',
      title: 'First Spark',
      desc: 'Complete Level 1: Magnetic Basics.',
      icon: '⚡',
      tier: 'bronze',
    },
    {
      id: 'switch_operator',
      title: 'Circuit Architect',
      desc: 'Activate 5 environmental magnetic switches.',
      icon: '🔀',
      tier: 'bronze',
    },
    {
      id: 'energy_saver',
      title: 'Zero-Waste Physicist',
      desc: 'Complete a level with at least 60% magnetic energy remaining.',
      icon: '🔋',
      tier: 'silver',
    },
    {
      id: 'gold_standard',
      title: 'Gold Standard',
      desc: 'Achieve a Gold performance rating on any level.',
      icon: '🏆',
      tier: 'silver',
    },
    {
      id: 'flawless_run',
      title: 'Untouchable',
      desc: 'Complete Level 2 or higher with zero plasma hazard hits.',
      icon: '🛡️',
      tier: 'silver',
    },
    {
      id: 'portal_hopper',
      title: 'Quantum Jumper',
      desc: 'Teleport a metal orb through a Quantum Portal.',
      icon: '🌀',
      tier: 'bronze',
    },
    {
      id: 'beam_sniper',
      title: 'Flux Marksman',
      desc: 'Complete a level after shaping a directional Beam field.',
      icon: '🎯',
      tier: 'silver',
    },
    {
      id: 'speed_demon',
      title: 'Overdrive Genius',
      desc: 'Complete any sector in under 15 seconds.',
      icon: '⏱️',
      tier: 'gold',
    },
    {
      id: 'master_quarter',
      title: 'Core Graduate',
      desc: 'Complete all four Training & Core Lab sectors (Levels 1–4).',
      icon: '💠',
      tier: 'gold',
    },
    {
      id: 'omega_master',
      title: 'Singularity Sovereign',
      desc: 'Master all 8 sectors and conquer Singularity Omega!',
      icon: '👑',
      tier: 'gold',
    },
  ];

  class AchievementManager {
    constructor(storage) {
      this.storage = storage;
    }

    getAllWithStatus() {
      const unlocked = this.storage.getUnlockedAchievements();
      return ACHIEVEMENTS.map((a) => ({
        ...a,
        unlocked: Boolean(unlocked[a.id]),
        unlockedAt: unlocked[a.id] || null,
      }));
    }

    evaluateEvent(eventType, context = {}) {
      const newlyUnlocked = [];
      const tryUnlock = (id) => {
        if (this.storage.unlockAchievement(id)) {
          const def = ACHIEVEMENTS.find((a) => a.id === id);
          if (def) newlyUnlocked.push(def);
        }
      };

      const stats = this.storage.getStats();

      if (eventType === 'portalUsed' || stats.totalPortals >= 1) {
        tryUnlock('portal_hopper');
      }

      if (stats.totalSwitches >= 5) {
        tryUnlock('switch_operator');
      }

      if (eventType === 'levelComplete') {
        const {
          levelId,
          rating,
          elapsedTime,
          energyRatio,
          hazardHitsInRun,
          usedBeamInRun,
        } = context;

        if (levelId === 1) tryUnlock('first_spark');
        if (rating === 'Gold') tryUnlock('gold_standard');
        if (energyRatio >= 0.6) tryUnlock('energy_saver');
        if (levelId >= 2 && hazardHitsInRun === 0) tryUnlock('flawless_run');
        if (usedBeamInRun) tryUnlock('beam_sniper');
        if (elapsedTime <= 15) tryUnlock('speed_demon');

        const allData = this.storage.getAllLevelsData();
        const first4 = [1, 2, 3, 4].every((id) => allData[id]?.completed);
        if (first4) tryUnlock('master_quarter');

        const all8 = [1, 2, 3, 4, 5, 6, 7, 8].every((id) => allData[id]?.completed);
        if (all8) tryUnlock('omega_master');
      }

      return newlyUnlocked;
    }
  }

  MF.ACHIEVEMENTS = ACHIEVEMENTS;
  MF.AchievementManager = AchievementManager;
})((window.MF = window.MF || {}));
