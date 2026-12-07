/**
 * Core Game Engine for G0407 - Magnetic Field
 * Orchestrates game loop, state machine, level loading, physics, scoring,
 * canvas rendering, and responsive scaling.
 */
(function (MF) {
  const { LEVELS, LOGICAL_HEIGHT, LOGICAL_WIDTH, MagneticSystem, PlayerController, GAME_STATES } = MF;
  const {
    MagneticGenerator,
    MetalOrb,
    ParticleSystem,
    renderEnergyCore,
    renderGate,
    renderHazard,
    renderInterferenceZone,
    renderMovingObstacle,
    renderPathwayBooster,
    renderRechargeStation,
    renderSwitch,
    renderTargetZone,
    renderWall,
    renderPortal,
    renderPolarityFilter,
    renderBumper,
    renderOrbitObstacle,
    stepWorldPhysics,
  } = MF.Objects;

  class MagneticGame {
  constructor({ gameCanvas, menuCanvas, storage, audio, ui, achievements }) {
    this.canvas = gameCanvas;
    this.ctx = gameCanvas.getContext('2d');
    this.menuCanvas = menuCanvas;
    this.menuCtx = menuCanvas ? menuCanvas.getContext('2d') : null;

    this.storage = storage;
    this.audio = audio;
    this.ui = ui;
    this.achievements = achievements || null;

    this.magneticSystem = new MagneticSystem();
    this.particles = new ParticleSystem();
    this.menuParticles = new ParticleSystem();
    this.menuParticles.initAmbient(1200, 720, ['#00e5ff', '#a855f7', '#ff4ecd', '#ffd166']);

    this.state = GAME_STATES.MENU;
    this.currentLevelConfig = null;
    this.world = null;
    this.sessionRunScore = 0;

    this._rafId = null;
    this._lastTime = 0;
    this._totalTime = 0;
    this._zeroEnergyStallTimer = 0;
    this._toggleCountSinceProgress = 0;
    this._simSpeed = 1;
    this._shakeIntensity = 0;
    this._hintIndex = 0;

    this.player = new PlayerController(this.canvas, LOGICAL_WIDTH, LOGICAL_HEIGHT, {
      isPlaying: () => this.state === GAME_STATES.PLAYING,
      canTogglePause: () =>
        this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED,
      canRestart: () =>
        [
          GAME_STATES.PLAYING,
          GAME_STATES.PAUSED,
          GAME_STATES.GAME_OVER,
          GAME_STATES.LEVEL_COMPLETE,
        ].includes(this.state),
      getGenerators: () => this.world?.generators || [],
      onSelectGenerator: (gen) => this._syncGeneratorDock(gen),
      onToggleGeneratorPower: (gen) => this.toggleGeneratorPower(gen),
      onSwitchPolarity: (gen) => this.switchGeneratorPolarity(gen),
      onToggleMode: (gen) => this.toggleGeneratorMode(gen),
      onAdjustStrength: (gen, delta) =>
        this.setGeneratorStrength(gen, gen.strengthLevel + delta),
      onGeneratorUpdated: (gen) => this._syncGeneratorDock(gen),
      onTogglePause: () => this.togglePause(),
      onRestart: () => this.restartLevel(),
      onToggleMute: () => this.toggleAudioMute(),
      onToggleHelp: () => this.toggleHelp(),
      onRequestHint: () => this.requestHint(),
      onToggleSpeed: () => this.toggleSimSpeed(),
      onPointerHover: (pos) => this._handleCanvasHover(pos),
    });

    this._onResize = this._handleResize.bind(this);
    window.addEventListener('resize', this._onResize);
    this._handleResize();

    this._applySettingsToSystems();
    this.goToMenu();
    this._startLoop();
  }

  _applySettingsToSystems() {
    const s = this.storage.getSettings();
    this.audio.setSoundEnabled(s.soundEnabled);
    this.audio.setMusicEnabled(s.musicEnabled);
    this.ui.syncSettings(s);
  }

  _handleResize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (this.canvas) {
      this.canvas.width = Math.round(LOGICAL_WIDTH * dpr);
      this.canvas.height = Math.round(LOGICAL_HEIGHT * dpr);
    }

    if (this.menuCanvas) {
      const rect = this.menuCanvas.parentElement?.getBoundingClientRect();
      const w = Math.max(320, Math.round((rect?.width || window.innerWidth) * dpr));
      const h = Math.max(320, Math.round((rect?.height || window.innerHeight) * dpr));
      this.menuCanvas.width = w;
      this.menuCanvas.height = h;
    }
  }

  _startLoop() {
    this._lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - this._lastTime) / 1000));
      this._lastTime = now;
      this._totalTime += dt;

      this._update(dt);
      this._render();

      this._rafId = window.requestAnimationFrame(tick);
    };
    this._rafId = window.requestAnimationFrame(tick);
  }

  _update(dt) {
    if (this._shakeIntensity > 0) {
      this._shakeIntensity = Math.max(0, this._shakeIntensity - dt * 28);
    }

    if (
      [
        GAME_STATES.MENU,
        GAME_STATES.LEVEL_SELECT,
        GAME_STATES.TUTORIAL,
        GAME_STATES.ACHIEVEMENTS,
        GAME_STATES.FINAL_VICTORY,
      ].includes(this.state)
    ) {
      this.menuParticles.update(dt, 1200, 720);
      return;
    }

    if (!this.world) return;

    if (this.state === GAME_STATES.PLAYING) {
      const scaledDt = Math.min(0.045, dt * this._simSpeed);
      this._updateGameplay(scaledDt);
    } else if (this.state === GAME_STATES.LEVEL_COMPLETE) {
      this.particles.update(dt, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }
  }

  _updateGameplay(dt) {
    const w = this.world;
    w.elapsedTime += dt;
    w.timeRemaining = Math.max(0, w.timeRemaining - dt);

    // Magnetic forces & energy drain
    this.magneticSystem.update(dt, w.generators, w.orbs, w.interferenceZones, w);

    // Audio subtle motion pulse when orbs move fast
    const maxSpd = w.orbs.reduce(
      (m, o) => (o.delivered ? m : Math.max(m, Math.hypot(o.vx, o.vy))),
      0
    );
    if (maxSpd > 140) {
      this.audio.playObjectMovePulse(maxSpd / 290);
    }

    // Physics & collisions
    const events = stepWorldPhysics({
      dt,
      width: LOGICAL_WIDTH,
      height: LOGICAL_HEIGHT,
      orbs: w.orbs,
      generators: w.generators,
      walls: w.walls,
      gates: w.gates,
      movingObstacles: w.movingObstacles,
      switches: w.switches,
      rechargeStations: w.rechargeStations,
      pathwayBoosters: w.pathwayBoosters,
      hazards: w.hazards,
      targets: w.targets,
      energyCore: w.energyCore,
      portals: w.portals,
      polarityFilters: w.polarityFilters,
      bumpers: w.bumpers,
      orbitObstacles: w.orbitObstacles,
      time: w.elapsedTime,
    });

    this._handlePhysicsEvents(events);
    this._advanceTutorials();
    this.particles.update(dt, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Check loss conditions
    if (w.timeRemaining <= 0) {
      this._triggerGameOver('Time Expired! The containment timer reached 00:00.');
      return;
    }

    if (w.energy <= 0) {
      const anyMoving = w.orbs.some(
        (o) => !o.delivered && !o.respawning && Math.hypot(o.vx, o.vy) > 16
      );
      if (!anyMoving) {
        this._zeroEnergyStallTimer += dt;
        if (this._zeroEnergyStallTimer >= 1.4) {
          this._triggerGameOver('Magnetic Energy Depleted! Reach recharge stations or conserve power.');
          return;
        }
      } else {
        this._zeroEnergyStallTimer = 0;
      }
    } else {
      this._zeroEnergyStallTimer = 0;
    }

    this._updateHUD();
  }

  _notifyAchievements(list) {
    if (!list || list.length === 0) return;
    this.audio.playAchievement();
    for (const ach of list) {
      this.ui.showToast({
        icon: ach.icon,
        title: 'ACHIEVEMENT UNLOCKED',
        message: `${ach.title} — ${ach.desc}`,
        variant: 'achievement',
        duration: 4200,
      });
    }
  }

  _handlePhysicsEvents(events) {
    const w = this.world;
    for (const ev of events) {
      if (ev.type === 'switchActivated') {
        this.audio.playSwitchActivate();
        this.particles.emitBurst(ev.sw.x, ev.sw.y, '#10b981', 16, 140);
        this.particles.emitRipple(ev.sw.x, ev.sw.y, '#10b981', 64);
        if (!ev.sw.scored) {
          ev.sw.scored = true;
          w.baseScore += 150;
          this._toggleCountSinceProgress = 0;
          this.storage.incrementStat('totalSwitches', 1);
          if (this.achievements) {
            this._notifyAchievements(this.achievements.evaluateEvent('switch'));
          }
          this.particles.addFloatingText(ev.sw.x, ev.sw.y - 24, '+150 SWITCH!', '#34d399');
        }
      } else if (ev.type === 'gateOpen') {
        this.audio.playGateOpen();
        this.triggerScreenShake(3.5);
        this.particles.addFloatingText(
          ev.gate.x + ev.gate.w / 2,
          ev.gate.y + ev.gate.h / 2,
          'GATE OPEN!',
          '#fbbf24'
        );
      } else if (ev.type === 'recharge') {
        this.audio.playRecharge();
        const gained = Math.min(w.maxEnergy - w.energy, ev.station.amount);
        w.energy = Math.min(w.maxEnergy, w.energy + ev.station.amount);
        w.baseScore += 60;
        this._toggleCountSinceProgress = 0;
        this.particles.emitBurst(ev.station.x, ev.station.y, '#34d399', 20, 160);
        this.particles.emitRipple(ev.station.x, ev.station.y, '#34d399', 68);
        this.particles.addFloatingText(
          ev.station.x,
          ev.station.y - 26,
          `+${Math.round(gained)}⚡ ENERGY`,
          '#6ee7b7'
        );
        this._syncGeneratorDock();
      } else if (ev.type === 'hazardHit') {
        this.audio.playHazardHit();
        this.triggerScreenShake(7.5);
        w.penalties += 75;
        w.hazardHitsInRun += 1;
        this.storage.incrementStat('totalHazardHits', 1);
        this.particles.emitBurst(ev.hazard.x, ev.hazard.y, '#ff4d6d', 24, 210);
        this.particles.emitRipple(ev.hazard.x, ev.hazard.y, '#ff4d6d', 75);
        this.particles.addFloatingText(ev.hazard.x, ev.hazard.y - 24, '-75 HAZARD', '#fb7185');
      } else if (ev.type === 'portalWarp') {
        this.audio.playPortalWarp();
        w.baseScore += 80;
        this.storage.incrementStat('totalPortals', 1);
        if (this.achievements) {
          this._notifyAchievements(this.achievements.evaluateEvent('portalUsed'));
        }
        this.particles.emitBurst(ev.fromX, ev.fromY, ev.from.color || '#00e5ff', 14, 140);
        this.particles.emitBurst(ev.to.x, ev.to.y, ev.to.color || '#00e5ff', 18, 160);
        this.particles.emitRipple(ev.to.x, ev.to.y, ev.to.color || '#00e5ff', 68);
        this.particles.addFloatingText(ev.to.x, ev.to.y - 28, 'QUANTUM WARP +80', '#67e8f9');
      } else if (ev.type === 'bumperHit') {
        this.audio.playBumperBounce();
        this.triggerScreenShake(3);
        this.particles.emitSpark(ev.bumper.x, ev.bumper.y, ev.bumper.color || '#fb923c', 10);
        this.particles.emitRipple(ev.bumper.x, ev.bumper.y, ev.bumper.color || '#fb923c', 55, 0.35);
      } else if (ev.type === 'filterBlocked') {
        if (!ev.orb._lastFilterToast || this._totalTime - ev.orb._lastFilterToast > 1.2) {
          ev.orb._lastFilterToast = this._totalTime;
          this.audio.playFilterBlock();
          this.particles.addFloatingText(ev.orb.x, ev.orb.y - 20, `${ev.filter.allow.toUpperCase()} ONLY`, '#fbbf24');
        }
      } else if (ev.type === 'delivered') {
        w.deliveredCount += 1;
        w.baseScore += 500;
        this._toggleCountSinceProgress = 0;
        this.storage.incrementStat('totalDeliveries', 1);
        this.audio.playDelivery(w.deliveredCount);
        this.particles.emitBurst(ev.target.x, ev.target.y, '#00f5d4', 28, 220);
        this.particles.emitRipple(ev.target.x, ev.target.y, '#00f5d4', 82);
        this.particles.addFloatingText(ev.target.x, ev.target.y - 28, '+500 DELIVERED!', '#00f5d4');

        // Check Stage 2 Core unlock or Level completion
        const allTargetsDone = w.targets.every((t) => t.completed);
        if (allTargetsDone) {
          if (w.energyCore && !w.energyCore.unlocked) {
            this._unlockFinalCore();
          } else if (!w.energyCore) {
            this._completeCurrentLevel();
          }
        }
      } else if (ev.type === 'coreActivated') {
        w.deliveredCount += 1;
        w.baseScore += 800;
        this.storage.incrementStat('totalDeliveries', 1);
        this.audio.playCoreUnlock();
        this.triggerScreenShake(10);
        this.particles.emitBurst(ev.core.x, ev.core.y, '#ffd166', 48, 280, 1.1);
        this.particles.emitBurst(ev.core.x, ev.core.y, '#00f5d4', 36, 200, 1.0);
        this.particles.emitRipple(ev.core.x, ev.core.y, '#ffd166', 140, 0.85);
        this.particles.addFloatingText(ev.core.x, ev.core.y - 46, 'CORE IGNITED! +800', '#ffd166');
        this._completeCurrentLevel();
      }
    }
  }

  _unlockFinalCore() {
    const w = this.world;
    w.energyCore.unlocked = true;
    w.energy = Math.min(w.maxEnergy, w.energy + 25);
    w.objectiveText = 'Stage 2: Guide the Master Core Sphere (★) into the Central Energy Core!';
    this.audio.playCoreUnlock();

    const spawn = this.currentLevelConfig.masterOrbSpawn;
    const masterOrb = new MetalOrb(spawn);
    w.orbs.push(masterOrb);

    this.particles.emitBurst(w.energyCore.x, w.energyCore.y, '#ffd166', 32, 230, 0.9);
    this.particles.emitBurst(spawn.x, spawn.y, '#00f5d4', 22, 160, 0.8);
    this.particles.addFloatingText(w.energyCore.x, w.energyCore.y - 52, 'CORE UNLOCKED! +25⚡', '#ffd166');
  }

  _advanceTutorials() {
    const w = this.world;
    if (!w.tutorials || w.tutorialIndex >= w.tutorials.length) return;
    const current = w.tutorials[w.tutorialIndex];
    if (current.condition && current.condition(w)) {
      w.tutorialIndex += 1;
    }
  }

  _completeCurrentLevel() {
    const w = this.world;
    const cfg = this.currentLevelConfig;

    const timeBonus = Math.round(w.timeRemaining * 6);
    const energyBonus = Math.round(w.energy * 5);
    const totalScore = Math.max(100, w.baseScore + timeBonus + energyBonus - w.penalties);

    let rating = 'Bronze';
    if (totalScore >= cfg.scoreThresholds.gold) {
      rating = 'Gold';
    } else if (totalScore >= cfg.scoreThresholds.silver) {
      rating = 'Silver';
    }

    this.storage.recordLevelCompletion(cfg.id, totalScore, w.elapsedTime, rating);
    this.sessionRunScore += totalScore;

    // Turn off active generators
    for (const g of w.generators) g.active = false;
    this.ui.hideHint();
    this.ui.updateHoverTip(null);

    if (this.achievements) {
      const unlocked = this.achievements.evaluateEvent('levelComplete', {
        levelId: cfg.id,
        rating,
        elapsedTime: w.elapsedTime,
        energyRatio: w.energy / w.maxEnergy,
        hazardHitsInRun: w.hazardHitsInRun,
        usedBeamInRun: w.usedBeamInRun,
      });
      this._notifyAchievements(unlocked);
    }

    if (cfg.id === LEVELS.length) {
      this.audio.playVictory();
      this.state = GAME_STATES.FINAL_VICTORY;
      this.ui.showFinalVictory(LEVELS, this.storage, this.sessionRunScore);
      this.ui.setState(GAME_STATES.FINAL_VICTORY);
    } else {
      this.audio.playLevelComplete();
      this.state = GAME_STATES.LEVEL_COMPLETE;
      this.ui.showLevelComplete({
        levelId: cfg.id,
        levelName: cfg.name,
        rating,
        totalScore,
        baseScore: w.baseScore,
        timeBonus,
        energyBonus,
        penalties: w.penalties,
        elapsedTime: w.elapsedTime,
        energyRemaining: w.energy,
      });
      this.ui.setState(GAME_STATES.LEVEL_COMPLETE);
    }
  }

  _triggerGameOver(reason) {
    const w = this.world;
    for (const g of w.generators) g.active = false;
    this.audio.playGameOver();
    this.state = GAME_STATES.GAME_OVER;
    const currentScore = Math.max(0, w.baseScore - w.penalties);
    this.ui.showGameOver(reason, currentScore);
    this.ui.setState(GAME_STATES.GAME_OVER);
  }

  _updateHUD() {
    const w = this.world;
    const cfg = this.currentLevelConfig;
    const totalRequired = cfg.targets.length + (w.energyCore ? 1 : 0);
    const currentScore = Math.max(0, w.baseScore - w.penalties);
    const tut =
      w.tutorials && w.tutorialIndex < w.tutorials.length
        ? w.tutorials[w.tutorialIndex].text
        : '';

    this.ui.updateHUD({
      level: cfg,
      score: currentScore,
      timeRemaining: w.timeRemaining,
      energy: w.energy,
      maxEnergy: w.maxEnergy,
      deliveredCount: w.deliveredCount,
      totalRequired,
      objectiveText: w.objectiveText,
      tutorialText: tut,
    });
  }

  _syncGeneratorDock(explicitGen = null) {
    if (!this.world) return;
    const selected = explicitGen || this.player.getSelectedGenerator();
    if (selected) {
      this.player.selectedGeneratorId = selected.id;
    }
    this.ui.renderGeneratorDock(this.world.generators, selected);
  }

  // ===== Public Game Actions =====

  goToMenu() {
    this.state = GAME_STATES.MENU;
    this.ui.updateMenuProgress(this.storage);
    this.ui.setState(GAME_STATES.MENU);
  }

  openLevelSelect() {
    this.state = GAME_STATES.LEVEL_SELECT;
    this.ui.renderLevelSelect(LEVELS, this.storage);
    this.ui.setState(GAME_STATES.LEVEL_SELECT);
  }

  openTutorial() {
    this.state = GAME_STATES.TUTORIAL;
    this.ui.setState(GAME_STATES.TUTORIAL);
  }

  openAchievements() {
    this.state = GAME_STATES.ACHIEVEMENTS;
    if (this.achievements) {
      this.ui.renderAchievements(this.achievements, this.storage);
    }
    this.ui.setState(GAME_STATES.ACHIEVEMENTS);
  }

  toggleHelp() {
    if (this.ui.isHelpOpen()) {
      this.ui.closeHelp();
      if (this.state === GAME_STATES.PAUSED) {
        this.state = GAME_STATES.PLAYING;
        this.ui.setState(GAME_STATES.PLAYING);
      }
    } else {
      if (this.state === GAME_STATES.PLAYING) {
        this.state = GAME_STATES.PAUSED;
        this.ui.setState(GAME_STATES.PAUSED);
      }
      this.ui.openHelp();
    }
  }

  requestHint() {
    if (!this.currentLevelConfig || !this.world) return;
    const hints = this.currentLevelConfig.hints || [];
    if (hints.length === 0) return;
    this._hintIndex = (this._hintIndex % hints.length) + 1;
    this.audio.playHint();
    this.storage.incrementStat('hintsUsed', 1);
    this.ui.showHint(this._hintIndex, hints.length, hints[this._hintIndex - 1]);
  }

  playNextUnlockedLevel() {
    this.audio.unlock();
    const unlocked = this.storage.getUnlockedLevel();
    this.startLevel(unlocked);
  }

  startLevel(levelId) {
    this.audio.unlock();
    const cfg = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
    this.currentLevelConfig = cfg;

    if (levelId === 1) {
      this.sessionRunScore = 0;
    }

    const generators = cfg.generators.map((g, idx) => new MagneticGenerator(g, idx));
    const orbs = cfg.orbs.map((o) => new MetalOrb(o));

    this.world = {
      orbs,
      generators,
      walls: cfg.walls.map((x) => ({ ...x })),
      switches: cfg.switches.map((s) => ({ ...s, active: false, scored: false, remaining: 0 })),
      gates: cfg.gates.map((g) => ({ ...g, isOpen: false, openProgress: 0 })),
      movingObstacles: cfg.movingObstacles.map((m) => ({ ...m })),
      interferenceZones: cfg.interferenceZones.map((z) => ({ ...z })),
      rechargeStations: cfg.rechargeStations.map((r) => ({ ...r, cooldown: 0 })),
      pathwayBoosters: cfg.pathwayBoosters.map((b) => ({ ...b })),
      hazards: cfg.hazards.map((h) => ({ ...h })),
      portals: (cfg.portals || []).map((p) => ({ ...p })),
      polarityFilters: (cfg.polarityFilters || []).map((pf) => ({ ...pf })),
      bumpers: (cfg.bumpers || []).map((b) => ({ ...b, hitTimer: 0 })),
      orbitObstacles: (cfg.orbitObstacles || []).map((o) => ({ ...o })),
      targets: cfg.targets.map((t) => ({ ...t, completed: false })),
      energyCore: cfg.energyCore ? { ...cfg.energyCore, unlocked: false, activated: false } : null,
      tutorials: cfg.tutorials || [],
      tutorialIndex: 0,
      objectiveText: cfg.objectiveText,
      energy: cfg.maxEnergy,
      maxEnergy: cfg.maxEnergy,
      energyDrainPerGen: cfg.energyDrainPerGen,
      timeRemaining: cfg.timeLimit,
      elapsedTime: 0,
      baseScore: 0,
      penalties: 0,
      deliveredCount: 0,
      hazardHitsInRun: 0,
      usedBeamInRun: generators.some((g) => g.mode === 'beam'),
      onEnergyDepleted: () => {
        this._syncGeneratorDock();
        this.particles.addFloatingText(LOGICAL_WIDTH / 2, 70, 'ENERGY DEPLETED!', '#fb7185');
      },
    };

    this._zeroEnergyStallTimer = 0;
    this._toggleCountSinceProgress = 0;
    this._hintIndex = 0;
    this.particles.initAmbient(LOGICAL_WIDTH, LOGICAL_HEIGHT, cfg.theme.ambientColors);
    this.particles.particles = [];
    this.particles.floatingTexts = [];
    this.particles.ripples = [];

    this.ui.hideHint();
    this.ui.updateHoverTip(null);
    this.ui.updateSpeedButton(this._simSpeed);

    this.player.selectedGeneratorId = generators[0]?.id || null;
    this.state = GAME_STATES.PLAYING;
    this.ui.setState(GAME_STATES.PLAYING);
    this._syncGeneratorDock(generators[0]);
    this._updateHUD();
  }

  restartLevel() {
    if (!this.currentLevelConfig) return;
    this.startLevel(this.currentLevelConfig.id);
  }

  nextLevel() {
    if (!this.currentLevelConfig) return;
    const nextId = Math.min(LEVELS.length, this.currentLevelConfig.id + 1);
    this.startLevel(nextId);
  }

  togglePause() {
    if (this.state === GAME_STATES.PLAYING) {
      this.state = GAME_STATES.PAUSED;
      this.ui.setState(GAME_STATES.PAUSED);
    } else if (this.state === GAME_STATES.PAUSED) {
      this.state = GAME_STATES.PLAYING;
      this.ui.setState(GAME_STATES.PLAYING);
    }
  }

  selectGeneratorById(id) {
    this.player.selectGeneratorById(id);
  }

  toggleGeneratorPower(gen = null) {
    if (this.state !== GAME_STATES.PLAYING || !this.world) return;
    const target = gen || this.player.getSelectedGenerator();
    if (!target) return;

    if (!target.active && this.world.energy <= 0) {
      this.audio.playHazardHit();
      this.particles.addFloatingText(target.x, target.y - 36, 'NO ENERGY!', '#fb7185');
      return;
    }

    target.active = !target.active;
    this.audio.playGeneratorToggle(target.active);
    this.particles.emitSpark(target.x, target.y, target.polarity > 0 ? '#00e5ff' : '#ff3ca6', 8);

    // Light penalty for excessive rapid toggling without progress
    this._toggleCountSinceProgress += 1;
    if (this._toggleCountSinceProgress > 26 && this._toggleCountSinceProgress % 4 === 0) {
      this.world.penalties += 10;
    }

    this._syncGeneratorDock(target);
  }

  switchGeneratorPolarity(gen = null) {
    if (this.state !== GAME_STATES.PLAYING || !this.world) return;
    const target = gen || this.player.getSelectedGenerator();
    if (!target) return;
    target.polarity = target.polarity > 0 ? -1 : 1;
    this.audio.playPolaritySwitch(target.polarity);
    this.particles.emitSpark(target.x, target.y, target.polarity > 0 ? '#00e5ff' : '#ff3ca6', 10);
    this._syncGeneratorDock(target);
  }

  setGeneratorStrength(gen, level) {
    if (this.state !== GAME_STATES.PLAYING || !this.world) return;
    const target = gen || this.player.getSelectedGenerator();
    if (!target) return;
    const clamped = Math.max(1, Math.min(3, level));
    if (clamped !== target.strengthLevel) {
      target.strengthLevel = clamped;
      this.audio.playStrengthChange(clamped);
      this._syncGeneratorDock(target);
    }
  }

  toggleGeneratorMode(gen = null) {
    if (this.state !== GAME_STATES.PLAYING || !this.world) return;
    const target = gen || this.player.getSelectedGenerator();
    if (!target) return;
    target.mode = target.mode === 'omni' ? 'beam' : 'omni';
    if (target.mode === 'beam') {
      this.world.usedBeamInRun = true;
    }
    this.audio.playClick();
    this._syncGeneratorDock(target);
  }

  setGeneratorAngleDeg(deg) {
    if (this.state !== GAME_STATES.PLAYING || !this.world) return;
    const target = this.player.getSelectedGenerator();
    if (!target) return;
    target.angle = (deg * Math.PI) / 180;
    this._syncGeneratorDock(target);
  }

  toggleAudioMute() {
    const s = this.storage.getSettings();
    this.storage.updateSettings({ soundEnabled: !s.soundEnabled });
    this._applySettingsToSystems();
  }

  updateSetting(key, value) {
    this.storage.updateSettings({ [key]: value });
    this._applySettingsToSystems();
  }

  resetSavedProgress() {
    this.storage.resetProgress();
    this.ui.updateMenuProgress(this.storage);
    if (this.state === GAME_STATES.LEVEL_SELECT) {
      this.ui.renderLevelSelect(LEVELS, this.storage);
    }
  }

  // ===== Rendering =====

  toggleSimSpeed() {
    this._simSpeed = this._simSpeed > 1 ? 1 : 1.5;
    this.ui.updateSpeedButton(this._simSpeed);
    this.audio.playClick();
  }

  triggerScreenShake(intensity = 6) {
    if (!this.storage.getSettings().screenShake) return;
    this._shakeIntensity = Math.max(this._shakeIntensity, intensity);
  }

  _handleCanvasHover(pos) {
    if (!this.world || this.state !== GAME_STATES.PLAYING) {
      this.ui.updateHoverTip(null);
      return;
    }
    const w = this.world;
    const rect = this.canvas.getBoundingClientRect();
    const cx = (pos.x / LOGICAL_WIDTH) * rect.width;
    const cy = (pos.y / LOGICAL_HEIGHT) * rect.height;

    let label = null;
    for (const g of w.generators) {
      if (Math.hypot(pos.x - g.x, pos.y - g.y) <= g.radius + 10) {
        const pol = g.polarity > 0 ? '+ Attract' : '− Repel';
        label = `Generator G${g.index + 1} (${g.active ? 'ON' : 'OFF'} · ${pol} · ${g.mode.toUpperCase()})`;
        break;
      }
    }
    if (!label) {
      for (const p of w.portals || []) {
        if (Math.hypot(pos.x - p.x, pos.y - p.y) <= (p.radius || 28) + 6) {
          label = p.targetId ? `Quantum Portal (${p.label}) → Teleports orb` : `Portal Exit (${p.label})`;
          break;
        }
      }
    }
    if (!label) {
      for (const pf of w.polarityFilters || []) {
        if (pos.x >= pf.x && pos.x <= pf.x + pf.w && pos.y >= pf.y && pos.y <= pf.y + pf.h) {
          label = `Polarity Filter: Allows ${pf.allow.toUpperCase()} orbs only`;
          break;
        }
      }
    }
    if (!label) {
      for (const b of w.bumpers || []) {
        if (Math.hypot(pos.x - b.x, pos.y - b.y) <= (b.radius || 24) + 6) {
          label = 'Repulsor Bumper: Launches orbs away on impact';
          break;
        }
      }
    }
    if (!label) {
      for (const sw of w.switches || []) {
        if (Math.hypot(pos.x - sw.x, pos.y - sw.y) <= sw.radius + 6) {
          label = sw.timed ? `${sw.label}: Timed Switch (${sw.duration}s)` : `${sw.label}: Latch Switch`;
          break;
        }
      }
    }
    if (!label) {
      for (const st of w.rechargeStations || []) {
        if (Math.hypot(pos.x - st.x, pos.y - st.y) <= st.radius + 6) {
          label = `Recharge Station: Restores +${st.amount}⚡ energy`;
          break;
        }
      }
    }
    this.ui.updateHoverTip(label, cx, cy, rect);
  }

  _render() {
    if (
      [
        GAME_STATES.MENU,
        GAME_STATES.LEVEL_SELECT,
        GAME_STATES.TUTORIAL,
        GAME_STATES.ACHIEVEMENTS,
        GAME_STATES.FINAL_VICTORY,
      ].includes(this.state)
    ) {
      this._renderMenuBackdrop();
      return;
    }

    this._renderGameplayCanvas();
  }

  _renderMenuBackdrop() {
    if (!this.menuCtx || !this.menuCanvas) return;
    const ctx = this.menuCtx;
    const w = this.menuCanvas.width;
    const h = this.menuCanvas.height;
    const t = this._totalTime;

    ctx.save();
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#060c24');
    bg.addColorStop(0.5, '#120f3a');
    bg.addColorStop(1, '#081b38');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle animated grid
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.06)';
    ctx.lineWidth = 1;
    const step = Math.max(40, Math.round(w / 22));
    for (let x = 0; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Center animated magnetic dipole & orbiting metallic spheres
    const cx = w * 0.5;
    const cy = h * 0.52;
    const maxR = Math.min(w, h) * 0.36;

    for (let i = 0; i < 4; i++) {
      const phase = ((t * 0.35 + i * 0.25) % 1);
      const r = 36 + phase * maxR;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = i % 2 === 0
        ? `rgba(0, 229, 255, ${(1 - phase) * 0.35})`
        : `rgba(255, 60, 166, ${(1 - phase) * 0.35})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Orbiting metal spheres
    for (let k = 0; k < 3; k++) {
      const a = t * (0.7 + k * 0.25) + (k * Math.PI * 2) / 3;
      const rx = maxR * (0.45 + k * 0.22);
      const ry = rx * 0.55;
      const ox = cx + Math.cos(a) * rx;
      const oy = cy + Math.sin(a) * ry;

      const g = ctx.createRadialGradient(ox - 4, oy - 4, 2, ox, oy, 14);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.5, k === 1 ? '#ff4ecd' : k === 2 ? '#ffd166' : '#00e5ff');
      g.addColorStop(1, '#0f172a');

      ctx.beginPath();
      ctx.arc(ox, oy, 12, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
    }

    ctx.scale(w / 1200, h / 720);
    this.menuParticles.renderAmbient(ctx);
    ctx.restore();
  }

  _renderGameplayCanvas() {
    if (!this.world || !this.ctx) return;
    const ctx = this.ctx;
    const w = this.world;
    const cfg = this.currentLevelConfig;
    const settings = this.storage.getSettings();
    const scaleX = this.canvas.width / LOGICAL_WIDTH;
    const scaleY = this.canvas.height / LOGICAL_HEIGHT;

    ctx.save();
    ctx.scale(scaleX, scaleY);
    if (this._shakeIntensity > 0.2) {
      const sx = (Math.random() - 0.5) * this._shakeIntensity * 2;
      const sy = (Math.random() - 0.5) * this._shakeIntensity * 2;
      ctx.translate(sx, sy);
    }

    // 1. Background gradient
    const bg = ctx.createLinearGradient(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    bg.addColorStop(0, cfg.theme.bgTop);
    bg.addColorStop(1, cfg.theme.bgBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Lab Grid
    ctx.strokeStyle = cfg.theme.gridColor;
    ctx.lineWidth = 1;
    for (let x = 40; x < LOGICAL_WIDTH; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 14);
      ctx.lineTo(x, LOGICAL_HEIGHT - 14);
      ctx.stroke();
    }
    for (let y = 40; y < LOGICAL_HEIGHT; y += 40) {
      ctx.beginPath();
      ctx.moveTo(14, y);
      ctx.lineTo(LOGICAL_WIDTH - 14, y);
      ctx.stroke();
    }

    // Level 4 & Level 8 decorative rotating laboratory rings around core
    if (cfg.id === 4 || cfg.id === 8) {
      ctx.save();
      ctx.translate(600, 360);
      ctx.rotate(this._totalTime * 0.15);
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.08)';
      ctx.lineWidth = 2;
      ctx.setLineDash([18, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, 210, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 310, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    this.particles.renderAmbient(ctx);

    // Outer Containment Frame
    ctx.strokeStyle = cfg.theme.wallAccent;
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, LOGICAL_WIDTH - 28, LOGICAL_HEIGHT - 28);

    // 2. Floor Zones
    for (const boost of w.pathwayBoosters) renderPathwayBooster(ctx, boost, this._totalTime);
    for (const zone of w.interferenceZones) renderInterferenceZone(ctx, zone, this._totalTime);
    for (const st of w.rechargeStations) renderRechargeStation(ctx, st, this._totalTime);
    for (const sw of w.switches) renderSwitch(ctx, sw, this._totalTime);
    for (const portal of w.portals || []) renderPortal(ctx, portal, this._totalTime);

    for (const target of w.targets) {
      const unlocked =
        !target.order ||
        w.targets.every((t) => !t.order || t.order >= target.order || t.completed);
      renderTargetZone(ctx, target, this._totalTime, unlocked);
    }

    if (w.energyCore) {
      renderEnergyCore(ctx, w.energyCore, this._totalTime);
    }

    // 3. Magnetic Fields & Trajectory Prediction
    this.magneticSystem.renderFields(
      ctx,
      w.generators,
      this.player.selectedGeneratorId,
      settings.showFieldLines
    );
    if (settings.showTrajectoryPreview) {
      this.magneticSystem.renderTrajectoryPreview(
        ctx,
        w.orbs,
        w.generators,
        w.interferenceZones
      );
    }

    // 4. Solid Obstacles & Hazards
    for (const wall of w.walls) renderWall(ctx, wall, cfg.theme.wallAccent);
    for (const pf of w.polarityFilters || []) renderPolarityFilter(ctx, pf, this._totalTime);
    for (const gate of w.gates) renderGate(ctx, gate, this._totalTime);
    for (const obs of w.movingObstacles) renderMovingObstacle(ctx, obs);
    for (const orbit of w.orbitObstacles || []) renderOrbitObstacle(ctx, orbit, this._totalTime);
    for (const bumper of w.bumpers || []) renderBumper(ctx, bumper, this._totalTime);
    for (const haz of w.hazards) renderHazard(ctx, haz, this._totalTime);

    // 5. Generators
    for (const gen of w.generators) {
      gen.render(
        ctx,
        gen.id === this.player.selectedGeneratorId,
        this._totalTime,
        settings.colorblindLabels
      );
    }

    // 6. Metal Orbs
    for (const orb of w.orbs) {
      orb.render(
        ctx,
        this._totalTime,
        settings.showForceVectors,
        settings.colorblindLabels
      );
    }

    // 7. Particles & Popups
    this.particles.renderForeground(ctx);

    ctx.restore();
  }

  destroy() {
    if (this._rafId !== null) {
      window.cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    window.removeEventListener('resize', this._onResize);
    this.player.destroy();
    this.audio.destroy();
  }
  }

  MF.MagneticGame = MagneticGame;
})((window.MF = window.MF || {}));
