/**
 * Entry Point for G0407 - Magnetic Field
 * Wires Storage, Audio, UI, and the Core MagneticGame Engine.
 */
(function (MF) {
  function bootGame() {
    const gameCanvas = document.getElementById('game-canvas');
    const menuCanvas = document.getElementById('menu-bg-canvas');
    if (!gameCanvas) return;

    const storage = new MF.StorageManager();
    const audio = new MF.AudioManager();
    const achievements = new MF.AchievementManager(storage);

    let game = null;

    const ui = new MF.UIManager({
      onButtonClick: () => {
        audio.unlock();
        audio.playClick();
      },
      onPlayGame: () => game?.playNextUnlockedLevel(),
      onPlayLevel: (id) => game?.startLevel(id),
      onOpenLevelSelect: () => game?.openLevelSelect(),
      onOpenAchievements: () => game?.openAchievements(),
      onOpenTutorial: () => game?.openTutorial(),
      onBackToMenu: () => game?.goToMenu(),
      onToggleSound: () => game?.toggleAudioMute(),
      onToggleHelp: () => game?.toggleHelp(),
      onRequestHint: () => game?.requestHint(),
      onToggleSpeed: () => game?.toggleSimSpeed(),
      onRestartLevel: () => game?.restartLevel(),
      onPause: () => game?.togglePause(),
      onResume: () => game?.togglePause(),
      onNextLevel: () => game?.nextLevel(),
      onSelectGenerator: (id) => game?.selectGeneratorById(id),
      onGenPower: () => game?.toggleGeneratorPower(),
      onGenPolarity: () => game?.switchGeneratorPolarity(),
      onGenStrength: (lvl) => game?.setGeneratorStrength(null, lvl),
      onGenMode: () => game?.toggleGeneratorMode(),
      onGenAngle: (deg) => game?.setGeneratorAngleDeg(deg),
      onSettingChanged: (key, val) => game?.updateSetting(key, val),
      onResetProgress: () => game?.resetSavedProgress(),
    });

    game = new MF.MagneticGame({
      gameCanvas,
      menuCanvas,
      storage,
      audio,
      ui,
      achievements,
    });

    window.addEventListener('beforeunload', () => {
      game?.destroy();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootGame);
  } else {
    bootGame();
  }
})((window.MF = window.MF || {}));
