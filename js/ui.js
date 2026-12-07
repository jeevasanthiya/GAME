/**
 * UI & Screen State Manager for G0407 - Magnetic Field
 * Keeps DOM presentation, HUD updates, and modal transitions decoupled from physics.
 */

(function (MF) {
  const GAME_STATES = {
    MENU: 'MENU',
    LEVEL_SELECT: 'LEVEL_SELECT',
    TUTORIAL: 'TUTORIAL',
    ACHIEVEMENTS: 'ACHIEVEMENTS',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETE: 'LEVEL_COMPLETE',
    GAME_OVER: 'GAME_OVER',
    FINAL_VICTORY: 'FINAL_VICTORY',
  };

  function formatTime(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  class UIManager {
  constructor(handlers) {
    this.handlers = handlers;
    this.els = this._cacheElements();
    this._lastScoreDisplayed = null;
    this._confirmReset = false;
    this._bindEvents();
  }

  _cacheElements() {
    const q = (id) => document.getElementById(id);
    return {
      screens: {
        MENU: q('screen-menu'),
        LEVEL_SELECT: q('screen-level-select'),
        TUTORIAL: q('screen-tutorial'),
        ACHIEVEMENTS: q('screen-achievements'),
        PLAYING: q('screen-playing'),
        PAUSED: q('overlay-paused'),
        LEVEL_COMPLETE: q('overlay-level-complete'),
        GAME_OVER: q('overlay-game-over'),
        FINAL_VICTORY: q('screen-victory'),
      },
      settingsModal: q('modal-settings'),
      helpModal: q('modal-help'),
      toastContainer: q('toast-container'),

      // Main Menu
      menuCompletedText: q('menu-completed-text'),
      menuStarsText: q('menu-stars-text'),
      menuScoreText: q('menu-score-text'),
      menuProgressFill: q('menu-progress-fill'),
      btnMenuPlay: q('btn-menu-play'),
      btnMenuLevels: q('btn-menu-levels'),
      btnMenuAchievements: q('btn-menu-achievements'),
      btnMenuTutorial: q('btn-menu-tutorial'),
      btnMenuSettings: q('btn-menu-settings'),
      btnMenuSound: q('btn-menu-sound'),

      // Level Select
      levelGrid: q('level-cards-grid'),
      levelsTotalStars: q('levels-total-stars'),
      btnLevelsBack: q('btn-levels-back'),

      // Achievements
      achievementsStatsBar: q('achievements-stats-bar'),
      achievementsGrid: q('achievements-grid'),
      btnAchievementsBack: q('btn-achievements-back'),

      // Tutorial
      btnTutorialBack: q('btn-tutorial-back'),
      btnTutorialStart: q('btn-tutorial-start'),

      // Settings Modal
      toggleSfx: q('setting-sfx'),
      toggleMusic: q('setting-music'),
      toggleFieldLines: q('setting-field-lines'),
      toggleForceVectors: q('setting-force-vectors'),
      toggleTrajectory: q('setting-trajectory'),
      toggleColorblind: q('setting-colorblind'),
      toggleShake: q('setting-shake'),
      btnResetProgress: q('btn-reset-progress'),
      btnSettingsClose: q('btn-settings-close'),

      // Help Modal
      btnHelpHint: q('btn-help-hint'),
      btnHelpClose: q('btn-help-close'),

      // HUD
      hudLevel: q('hud-level'),
      hudScore: q('hud-score'),
      hudTimer: q('hud-timer'),
      hudEnergyBar: q('hud-energy-bar'),
      hudEnergyText: q('hud-energy-text'),
      hudDelivered: q('hud-delivered'),
      hudProgressFill: q('hud-progress-fill'),
      hudObjective: q('hud-objective'),
      hudTutorialBanner: q('hud-tutorial-banner'),
      hudTutorialText: q('hud-tutorial-text'),
      hudHintPanel: q('hud-hint-panel'),
      hudHintTitle: q('hud-hint-title'),
      hudHintText: q('hud-hint-text'),
      btnHintClose: q('btn-hint-close'),
      canvasHoverTip: q('canvas-hover-tip'),
      btnHudHint: q('btn-hud-hint'),
      btnHudHelp: q('btn-hud-help'),
      btnHudSpeed: q('btn-hud-speed'),
      btnHudSound: q('btn-hud-sound'),
      btnHudRestart: q('btn-hud-restart'),
      btnHudPause: q('btn-hud-pause'),

      // Generator Dock
      genTabs: q('gen-tabs'),
      genSelectedLabel: q('gen-selected-label'),
      btnGenPower: q('btn-gen-power'),
      btnGenPolarity: q('btn-gen-polarity'),
      btnStrength1: q('btn-strength-1'),
      btnStrength2: q('btn-strength-2'),
      btnStrength3: q('btn-strength-3'),
      btnGenMode: q('btn-gen-mode'),
      genAngleWrap: q('gen-angle-wrap'),
      genAngleSlider: q('gen-angle-slider'),
      genAngleVal: q('gen-angle-val'),

      // Pause Overlay
      btnPauseResume: q('btn-pause-resume'),
      btnPauseHelp: q('btn-pause-help'),
      btnPauseRestart: q('btn-pause-restart'),
      btnPauseSettings: q('btn-pause-settings'),
      btnPauseLevels: q('btn-pause-levels'),
      btnPauseMenu: q('btn-pause-menu'),

      // Level Complete Overlay
      completeLevelTitle: q('complete-level-title'),
      completeRatingBadge: q('complete-rating-badge'),
      completeRatingText: q('complete-rating-text'),
      completeScore: q('complete-score'),
      completeTime: q('complete-time'),
      completeEnergy: q('complete-energy'),
      completeBreakdown: q('complete-breakdown'),
      btnCompleteNext: q('btn-complete-next'),
      btnCompleteReplay: q('btn-complete-replay'),
      btnCompleteLevels: q('btn-complete-levels'),

      // Game Over Overlay
      gameOverReason: q('gameover-reason'),
      gameOverScore: q('gameover-score'),
      btnGameOverRetry: q('btn-gameover-retry'),
      btnGameOverLevels: q('btn-gameover-levels'),
      btnGameOverMenu: q('btn-gameover-menu'),

      // Final Victory
      victoryTotalScore: q('victory-total-score'),
      victoryTotalTime: q('victory-total-time'),
      victoryTotalStars: q('victory-total-stars'),
      victoryLevelsSummary: q('victory-levels-summary'),
      btnVictoryReplay: q('btn-victory-replay'),
      btnVictoryMenu: q('btn-victory-menu'),
    };
  }

  _bindEvents() {
    const click = (el, fn) => {
      if (!el) return;
      el.addEventListener('click', () => {
        this.handlers.onButtonClick?.();
        fn();
      });
    };

    click(this.els.btnMenuPlay, () => this.handlers.onPlayGame?.());
    click(this.els.btnMenuLevels, () => this.handlers.onOpenLevelSelect?.());
    click(this.els.btnMenuAchievements, () => this.handlers.onOpenAchievements?.());
    click(this.els.btnMenuTutorial, () => this.handlers.onOpenTutorial?.());
    click(this.els.btnMenuSettings, () => this.openSettings());
    click(this.els.btnMenuSound, () => this.handlers.onToggleSound?.());

    click(this.els.btnLevelsBack, () => this.handlers.onBackToMenu?.());
    click(this.els.btnAchievementsBack, () => this.handlers.onBackToMenu?.());
    click(this.els.btnTutorialBack, () => this.handlers.onBackToMenu?.());
    click(this.els.btnTutorialStart, () => this.handlers.onPlayGame?.());

    click(this.els.btnHudHint, () => this.handlers.onRequestHint?.());
    click(this.els.btnHudHelp, () => this.handlers.onToggleHelp?.());
    click(this.els.btnHudSpeed, () => this.handlers.onToggleSpeed?.());
    click(this.els.btnHudSound, () => this.handlers.onToggleSound?.());
    click(this.els.btnHudRestart, () => this.handlers.onRestartLevel?.());
    click(this.els.btnHudPause, () => this.handlers.onPause?.());
    click(this.els.btnHintClose, () => this.hideHint());

    click(this.els.btnGenPower, () => this.handlers.onGenPower?.());
    click(this.els.btnGenPolarity, () => this.handlers.onGenPolarity?.());
    click(this.els.btnStrength1, () => this.handlers.onGenStrength?.(1));
    click(this.els.btnStrength2, () => this.handlers.onGenStrength?.(2));
    click(this.els.btnStrength3, () => this.handlers.onGenStrength?.(3));
    click(this.els.btnGenMode, () => this.handlers.onGenMode?.());

    if (this.els.genAngleSlider) {
      this.els.genAngleSlider.addEventListener('input', (e) => {
        this.handlers.onGenAngle?.(Number(e.target.value));
      });
    }

    click(this.els.btnPauseResume, () => this.handlers.onResume?.());
    click(this.els.btnPauseHelp, () => this.openHelp());
    click(this.els.btnPauseRestart, () => this.handlers.onRestartLevel?.());
    click(this.els.btnPauseSettings, () => this.openSettings());
    click(this.els.btnPauseLevels, () => this.handlers.onOpenLevelSelect?.());
    click(this.els.btnPauseMenu, () => this.handlers.onBackToMenu?.());

    click(this.els.btnCompleteNext, () => this.handlers.onNextLevel?.());
    click(this.els.btnCompleteReplay, () => this.handlers.onRestartLevel?.());
    click(this.els.btnCompleteLevels, () => this.handlers.onOpenLevelSelect?.());

    click(this.els.btnGameOverRetry, () => this.handlers.onRestartLevel?.());
    click(this.els.btnGameOverLevels, () => this.handlers.onOpenLevelSelect?.());
    click(this.els.btnGameOverMenu, () => this.handlers.onBackToMenu?.());

    click(this.els.btnVictoryReplay, () => this.handlers.onPlayLevel?.(1));
    click(this.els.btnVictoryMenu, () => this.handlers.onBackToMenu?.());

    click(this.els.btnSettingsClose, () => this.closeSettings());
    click(this.els.btnHelpClose, () => this.closeHelp());
    click(this.els.btnHelpHint, () => {
      this.closeHelp();
      this.handlers.onRequestHint?.();
    });

    const bindSetting = (el, key) => {
      if (!el) return;
      el.addEventListener('change', (e) => {
        this.handlers.onSettingChanged?.(key, e.target.checked);
      });
    };
    bindSetting(this.els.toggleSfx, 'soundEnabled');
    bindSetting(this.els.toggleMusic, 'musicEnabled');
    bindSetting(this.els.toggleFieldLines, 'showFieldLines');
    bindSetting(this.els.toggleForceVectors, 'showForceVectors');
    bindSetting(this.els.toggleTrajectory, 'showTrajectoryPreview');
    bindSetting(this.els.toggleColorblind, 'colorblindLabels');
    bindSetting(this.els.toggleShake, 'screenShake');

    if (this.els.btnResetProgress) {
      this.els.btnResetProgress.addEventListener('click', () => {
        this.handlers.onButtonClick?.();
        if (!this._confirmReset) {
          this._confirmReset = true;
          this.els.btnResetProgress.textContent = 'Click Again to Confirm Reset';
          this.els.btnResetProgress.classList.add('danger-confirm');
          window.setTimeout(() => {
            this._confirmReset = false;
            if (this.els.btnResetProgress) {
              this.els.btnResetProgress.textContent = 'Reset Saved Progress';
              this.els.btnResetProgress.classList.remove('danger-confirm');
            }
          }, 3000);
        } else {
          this._confirmReset = false;
          this.els.btnResetProgress.textContent = 'Reset Saved Progress';
          this.els.btnResetProgress.classList.remove('danger-confirm');
          this.handlers.onResetProgress?.();
        }
      });
    }
  }

  setState(state) {
    const { screens } = this.els;
    const isInGame = [
      GAME_STATES.PLAYING,
      GAME_STATES.PAUSED,
      GAME_STATES.LEVEL_COMPLETE,
      GAME_STATES.GAME_OVER,
    ].includes(state);

    for (const [key, el] of Object.entries(screens)) {
      if (!el) continue;
      if (key === GAME_STATES.PLAYING) {
        el.classList.toggle('active', isInGame);
      } else {
        el.classList.toggle('active', key === state);
      }
    }
  }

  openSettings() {
    this.els.settingsModal?.classList.add('active');
  }

  closeSettings() {
    this.els.settingsModal?.classList.remove('active');
  }

  openHelp() {
    this.els.helpModal?.classList.add('active');
  }

  closeHelp() {
    this.els.helpModal?.classList.remove('active');
  }

  isHelpOpen() {
    return Boolean(this.els.helpModal?.classList.contains('active'));
  }

  showHint(index, total, text) {
    if (!this.els.hudHintPanel) return;
    if (this.els.hudHintTitle) {
      this.els.hudHintTitle.textContent = `TACTICAL HINT ${index} / ${total}`;
    }
    if (this.els.hudHintText) {
      this.els.hudHintText.textContent = text;
    }
    this.els.hudHintPanel.classList.add('visible');
  }

  hideHint() {
    this.els.hudHintPanel?.classList.remove('visible');
  }

  updateSpeedButton(speed) {
    if (!this.els.btnHudSpeed) return;
    this.els.btnHudSpeed.textContent = speed > 1 ? '1.5x' : '1x';
    this.els.btnHudSpeed.classList.toggle('fast', speed > 1);
  }

  updateHoverTip(text, canvasX, canvasY, canvasRect) {
    const tip = this.els.canvasHoverTip;
    if (!tip) return;
    if (!text || !canvasRect) {
      tip.classList.remove('visible');
      return;
    }
    tip.textContent = text;
    tip.style.left = `${Math.min(canvasRect.width - 170, Math.max(8, canvasX + 14))}px`;
    tip.style.top = `${Math.max(8, canvasY - 30)}px`;
    tip.classList.add('visible');
  }

  syncSettings(settings) {
    if (this.els.toggleSfx) this.els.toggleSfx.checked = settings.soundEnabled;
    if (this.els.toggleMusic) this.els.toggleMusic.checked = settings.musicEnabled;
    if (this.els.toggleFieldLines) this.els.toggleFieldLines.checked = settings.showFieldLines;
    if (this.els.toggleForceVectors) this.els.toggleForceVectors.checked = settings.showForceVectors;
    if (this.els.toggleTrajectory) this.els.toggleTrajectory.checked = settings.showTrajectoryPreview;
    if (this.els.toggleColorblind) this.els.toggleColorblind.checked = settings.colorblindLabels;
    if (this.els.toggleShake) this.els.toggleShake.checked = settings.screenShake;

    const soundLabel = settings.soundEnabled ? '🔊 Sound: ON' : '🔇 Sound: OFF';
    if (this.els.btnMenuSound) this.els.btnMenuSound.textContent = soundLabel;
    if (this.els.btnHudSound) {
      this.els.btnHudSound.textContent = settings.soundEnabled ? '🔊' : '🔇';
      this.els.btnHudSound.title = settings.soundEnabled ? 'Mute Audio (M)' : 'Enable Audio (M)';
    }
  }

  updateMenuProgress(storage) {
    const totalLevels = storage.getTotalLevels();
    const completed = storage.getCompletedCount();
    const totalScore = storage.getTotalBestScore();
    const totalStars = storage.getTotalStars();
    if (this.els.menuCompletedText) {
      this.els.menuCompletedText.textContent = `${completed} / ${totalLevels} Levels Completed`;
    }
    if (this.els.menuStarsText) {
      this.els.menuStarsText.textContent = `${totalStars} / ${totalLevels * 3} ★`;
    }
    if (this.els.menuScoreText) {
      this.els.menuScoreText.textContent = `Best Total Score: ${totalScore.toLocaleString()}`;
    }
    if (this.els.menuProgressFill) {
      this.els.menuProgressFill.style.width = `${(completed / totalLevels) * 100}%`;
    }
  }

  renderLevelSelect(levels, storage) {
    const grid = this.els.levelGrid;
    if (!grid) return;
    grid.innerHTML = '';
    grid.classList.remove('level-grid');
    const unlocked = storage.getUnlockedLevel();

    if (this.els.levelsTotalStars) {
      this.els.levelsTotalStars.textContent = `★ ${storage.getTotalStars()} / ${storage.getTotalLevels() * 3}`;
    }

    const tiers = new Map();
    for (const lvl of levels) {
      const tier = lvl.sectorTier || 'Lab Sectors';
      if (!tiers.has(tier)) tiers.set(tier, []);
      tiers.get(tier).push(lvl);
    }

    for (const [tierTitle, tierLevels] of tiers.entries()) {
      const group = document.createElement('div');
      group.className = 'sector-tier-group';
      group.innerHTML = `<h3 class="sector-tier-title">${tierTitle}</h3><div class="level-grid"></div>`;
      const tierGrid = group.querySelector('.level-grid');

      for (const lvl of tierLevels) {
        const data = storage.getLevelData(lvl.id);
        const isUnlocked = lvl.id <= unlocked;
        const card = document.createElement('div');
        card.className = `level-card ${isUnlocked ? 'unlocked' : 'locked'}`;
        card.style.setProperty('--card-accent', lvl.badgeColor);

        const ratingBadge = data.rating
          ? `<span class="medal medal-${data.rating.toLowerCase()}">${data.rating}</span>`
          : `<span class="medal medal-none">${data.completed ? 'Cleared' : 'Unplayed'}</span>`;

        card.innerHTML = `
          <div class="level-card-top">
            <span class="level-num">LEVEL 0${lvl.id}</span>
            <span class="difficulty-pill diff-${lvl.difficulty.toLowerCase()}">${lvl.difficulty}</span>
          </div>
          <h3 class="level-card-title">${lvl.name}</h3>
          <p class="level-card-sub">${lvl.subtitle}</p>
          <p class="level-card-desc">${lvl.description}</p>
          <div class="level-card-stats">
            <div><span class="stat-lbl">Best Score</span><strong>${(data.bestScore || 0).toLocaleString()}</strong></div>
            <div><span class="stat-lbl">Best Time</span><strong>${data.bestTime !== null ? formatTime(data.bestTime) : '--:--'}</strong></div>
            <div><span class="stat-lbl">Rating</span>${ratingBadge}</div>
          </div>
          <button class="btn-level-play ${isUnlocked ? 'btn-primary' : 'btn-locked'}" ${isUnlocked ? '' : 'disabled'}>
            ${isUnlocked ? (data.completed ? 'Replay Level' : 'Launch Level') : '🔒 Locked'}
          </button>
        `;

        if (isUnlocked) {
          const btn = card.querySelector('.btn-level-play');
          btn.addEventListener('click', () => {
            this.handlers.onButtonClick?.();
            this.handlers.onPlayLevel?.(lvl.id);
          });
        }
        tierGrid.appendChild(card);
      }

      grid.appendChild(group);
    }
  }

  updateHUD({
    level,
    score,
    timeRemaining,
    energy,
    maxEnergy,
    deliveredCount,
    totalRequired,
    objectiveText,
    tutorialText,
  }) {
    if (this.els.hudLevel) {
      this.els.hudLevel.textContent = `LVL ${level.id}: ${level.name}`;
    }

    if (this.els.hudScore) {
      if (this._lastScoreDisplayed !== score) {
        this.els.hudScore.textContent = score.toLocaleString();
        this.els.hudScore.classList.remove('score-pop');
        void this.els.hudScore.offsetWidth;
        this.els.hudScore.classList.add('score-pop');
        this._lastScoreDisplayed = score;
      }
    }

    if (this.els.hudTimer) {
      this.els.hudTimer.textContent = formatTime(timeRemaining);
      this.els.hudTimer.classList.toggle('warning', timeRemaining <= 20);
    }

    const energyPct = Math.max(0, Math.min(100, (energy / maxEnergy) * 100));
    if (this.els.hudEnergyBar) {
      this.els.hudEnergyBar.style.width = `${energyPct}%`;
      this.els.hudEnergyBar.classList.toggle('low', energyPct <= 25);
    }
    if (this.els.hudEnergyText) {
      this.els.hudEnergyText.textContent = `${Math.ceil(energy)} / ${maxEnergy} ⚡`;
    }

    if (this.els.hudDelivered) {
      this.els.hudDelivered.textContent = `${deliveredCount} / ${totalRequired}`;
    }

    if (this.els.hudProgressFill) {
      const pct = totalRequired > 0 ? (deliveredCount / totalRequired) * 100 : 0;
      this.els.hudProgressFill.style.width = `${pct}%`;
    }

    if (this.els.hudObjective) {
      this.els.hudObjective.textContent = objectiveText;
    }

    if (this.els.hudTutorialBanner && this.els.hudTutorialText) {
      if (tutorialText) {
        this.els.hudTutorialBanner.classList.add('visible');
        this.els.hudTutorialText.textContent = tutorialText;
      } else {
        this.els.hudTutorialBanner.classList.remove('visible');
      }
    }
  }

  renderGeneratorDock(generators, selectedGen) {
    if (this.els.genTabs) {
      this.els.genTabs.innerHTML = '';
      for (const gen of generators) {
        const tab = document.createElement('button');
        tab.className = `gen-tab ${selectedGen?.id === gen.id ? 'selected' : ''} ${
          gen.active ? 'active' : ''
        } ${gen.polarity > 0 ? 'pol-pos' : 'pol-neg'}`;
        tab.innerHTML = `<span class="gen-dot"></span>G${gen.index + 1}`;
        tab.title = `Select Generator ${gen.index + 1} (Key ${gen.index + 1})`;
        tab.addEventListener('click', () => {
          this.handlers.onButtonClick?.();
          this.handlers.onSelectGenerator?.(gen.id);
        });
        this.els.genTabs.appendChild(tab);
      }
    }

    if (!selectedGen) return;

    if (this.els.genSelectedLabel) {
      this.els.genSelectedLabel.textContent = `G${selectedGen.index + 1}`;
    }

    if (this.els.btnGenPower) {
      this.els.btnGenPower.textContent = selectedGen.active ? 'POWER: ON' : 'POWER: OFF';
      this.els.btnGenPower.classList.toggle('is-on', selectedGen.active);
    }

    if (this.els.btnGenPolarity) {
      const isPos = selectedGen.polarity > 0;
      this.els.btnGenPolarity.textContent = isPos ? '+ ATTRACT' : '− REPEL';
      this.els.btnGenPolarity.classList.toggle('is-pos', isPos);
      this.els.btnGenPolarity.classList.toggle('is-neg', !isPos);
    }

    [this.els.btnStrength1, this.els.btnStrength2, this.els.btnStrength3].forEach((btn, i) => {
      if (btn) btn.classList.toggle('active', selectedGen.strengthLevel === i + 1);
    });

    if (this.els.btnGenMode) {
      this.els.btnGenMode.textContent =
        selectedGen.mode === 'beam' ? 'MODE: BEAM' : 'MODE: OMNI 360°';
      this.els.btnGenMode.classList.toggle('is-beam', selectedGen.mode === 'beam');
    }

    if (this.els.genAngleWrap && this.els.genAngleSlider && this.els.genAngleVal) {
      const isBeam = selectedGen.mode === 'beam';
      this.els.genAngleWrap.classList.toggle('visible', isBeam);
      const deg = Math.round(((selectedGen.angle * 180) / Math.PI + 360) % 360);
      this.els.genAngleSlider.value = String(deg);
      this.els.genAngleVal.textContent = `${deg}°`;
    }
  }

  showLevelComplete(result) {
    if (this.els.completeLevelTitle) {
      this.els.completeLevelTitle.textContent = `Level ${result.levelId}: ${result.levelName}`;
    }
    if (this.els.completeRatingBadge) {
      this.els.completeRatingBadge.className = `rating-badge rating-${result.rating.toLowerCase()}`;
      this.els.completeRatingBadge.textContent =
        result.rating === 'Gold' ? '★★★' : result.rating === 'Silver' ? '★★☆' : '★☆☆';
    }
    if (this.els.completeRatingText) {
      this.els.completeRatingText.textContent = `${result.rating.toUpperCase()} PERFORMANCE`;
    }
    if (this.els.completeScore) {
      this.els.completeScore.textContent = result.totalScore.toLocaleString();
    }
    if (this.els.completeTime) {
      this.els.completeTime.textContent = formatTime(result.elapsedTime);
    }
    if (this.els.completeEnergy) {
      this.els.completeEnergy.textContent = `${Math.ceil(result.energyRemaining)} ⚡`;
    }
    if (this.els.completeBreakdown) {
      this.els.completeBreakdown.innerHTML = `
        <div><span>Delivery &amp; Switch Points</span><strong>+${result.baseScore}</strong></div>
        <div><span>Speed Bonus</span><strong>+${result.timeBonus}</strong></div>
        <div><span>Energy Conservation Bonus</span><strong>+${result.energyBonus}</strong></div>
        <div><span>Penalties</span><strong>${result.penalties > 0 ? `-${result.penalties}` : '0'}</strong></div>
      `;
    }
    if (this.els.btnCompleteNext) {
      this.els.btnCompleteNext.style.display = result.levelId < 8 ? 'inline-flex' : 'none';
    }
  }

  showGameOver(reason, score) {
    if (this.els.gameOverReason) {
      this.els.gameOverReason.textContent = reason;
    }
    if (this.els.gameOverScore) {
      this.els.gameOverScore.textContent = score.toLocaleString();
    }
  }

  showFinalVictory(levels, storage, sessionRunScore) {
    const totalBest = storage.getTotalBestScore();
    const totalTime = storage.getTotalBestTime();
    if (this.els.victoryTotalScore) {
      this.els.victoryTotalScore.textContent = Math.max(totalBest, sessionRunScore).toLocaleString();
    }
    if (this.els.victoryTotalTime) {
      this.els.victoryTotalTime.textContent = formatTime(totalTime);
    }
    if (this.els.victoryTotalStars) {
      this.els.victoryTotalStars.textContent = `${storage.getTotalStars()} / ${storage.getTotalLevels() * 3} ★`;
    }
    if (this.els.victoryLevelsSummary) {
      this.els.victoryLevelsSummary.innerHTML = '';
      for (const lvl of levels) {
        const data = storage.getLevelData(lvl.id);
        const item = document.createElement('div');
        item.className = 'victory-level-pill';
        item.innerHTML = `
          <span class="vl-name">LVL ${lvl.id} · ${lvl.name}</span>
          <span class="vl-score">${(data.bestScore || 0).toLocaleString()} pts</span>
          <span class="medal medal-${(data.rating || 'bronze').toLowerCase()}">${
          data.rating || 'Bronze'
        }</span>
        `;
        this.els.victoryLevelsSummary.appendChild(item);
      }
    }
  }

  renderAchievements(achievementManager, storage) {
    if (this.els.achievementsStatsBar) {
      const stats = storage.getStats();
      this.els.achievementsStatsBar.innerHTML = `
        <div class="stat-tile"><span>Sectors Cleared</span><strong>${storage.getCompletedCount()} / ${storage.getTotalLevels()}</strong></div>
        <div class="stat-tile"><span>Mastery Stars</span><strong>${storage.getTotalStars()} / ${storage.getTotalLevels() * 3} ★</strong></div>
        <div class="stat-tile"><span>Orbs Delivered</span><strong>${stats.totalDeliveries}</strong></div>
        <div class="stat-tile"><span>Portals Warped</span><strong>${stats.totalPortals}</strong></div>
      `;
    }

    if (this.els.achievementsGrid) {
      this.els.achievementsGrid.innerHTML = '';
      for (const ach of achievementManager.getAllWithStatus()) {
        const card = document.createElement('div');
        card.className = `ach-card ${ach.unlocked ? 'unlocked' : 'locked'}`;
        card.innerHTML = `
          <div class="ach-icon">${ach.icon}</div>
          <div class="ach-body">
            <h4>${ach.title}</h4>
            <p>${ach.desc}</p>
            <span class="ach-status">${ach.unlocked ? '✓ UNLOCKED' : 'LOCKED'}</span>
          </div>
        `;
        this.els.achievementsGrid.appendChild(card);
      }
    }
  }

  showToast({ icon = '⚡', title = '', message = '', variant = 'info', duration = 3200 }) {
    const container = this.els.toastContainer;
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${variant}`;
    toast.innerHTML = `
      <span class="toast-icon">${icon}</span>
      <div>
        ${title ? `<span class="toast-title">${title}</span>` : ''}
        <span>${message}</span>
      </div>
    `;
    container.appendChild(toast);
    window.setTimeout(() => {
      toast.remove();
    }, duration);
  }
  }

  MF.GAME_STATES = GAME_STATES;
  MF.UIManager = UIManager;
  MF.formatTime = formatTime;
})((window.MF = window.MF || {}));
