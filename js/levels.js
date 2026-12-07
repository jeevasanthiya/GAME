/**
 * Level Definitions for G0407 - Magnetic Field
 * Four distinct levels on a 1200x720 logical arena with unique themes,
 * mechanics, tutorials, and progressive challenge.
 */

(function (MF) {
  const LOGICAL_WIDTH = 1200;
  const LOGICAL_HEIGHT = 720;

  const LEVELS = [
  {
    id: 1,
    sectorTier: 'Phase I · Training Lab',
    name: 'Magnetic Basics',
    subtitle: 'Laboratory Calibration',
    difficulty: 'Easy',
    badgeColor: '#00e5ff',
    hints: [
      'Turn ON Generator G1 (+ Attract) to pull the Ferrous orb above the first vertical divider.',
      'Once the orb clears the first divider (around the top-left), turn OFF G1 and turn ON G2 (+ Attract).',
      'When the orb reaches the center chamber, turn OFF G2 and activate G3 (+ Attract) to pull it into the Goal Portal.',
    ],
    description:
      'Learn how magnetic generators attract and repel ferrous metal orbs around lab barriers.',
    theme: {
      bgTop: '#071432',
      bgBottom: '#151c4d',
      gridColor: 'rgba(0, 229, 255, 0.08)',
      wallAccent: '#00e5ff',
      ambientColors: ['#00e5ff', '#8b5cf6', '#ffd166', '#38bdf8'],
    },
    timeLimit: 120,
    maxEnergy: 100,
    energyDrainPerGen: 2.2,
    scoreThresholds: {
      silver: 1200,
      gold: 1650,
    },
    objectiveText: 'Guide the Ferrous Orb around the dividers into the cyan Goal Portal.',
    tutorials: [
      {
        id: 't1',
        text: 'Welcome to the Magnetic Laboratory! Click Generator [1] (or press 1 then E) to activate its cyan + Attract field.',
        condition: (state) => state.generators.some((g) => g.active),
      },
      {
        id: 't2',
        text: 'Observe how the orb curves toward active + fields! Toggle [1] OFF or flip it to - REPEL (Q / right-click), then activate [2] to steer around the barrier.',
        condition: (state) => state.orbs[0]?.x > 410,
      },
      {
        id: 't3',
        text: 'Great steering! Now activate Generator [3] to pull the metal orb through the lower passage into the glowing destination!',
        condition: () => false,
      },
    ],
    orbs: [{ id: 'orb1', x: 140, y: 560, charge: 'ferrous', label: 'Fe' }],
    generators: [
      { id: 'G1', x: 240, y: 125, polarity: 1, strengthLevel: 2, range: 510, mode: 'omni', active: false },
      { id: 'G2', x: 615, y: 535, polarity: 1, strengthLevel: 2, range: 575, mode: 'omni', active: false },
      { id: 'G3', x: 1045, y: 145, polarity: 1, strengthLevel: 2, range: 610, mode: 'omni', active: false },
    ],
    walls: [
      { x: 380, y: 310, w: 32, h: 396, color: '#00e5ff' },
      { x: 760, y: 14, w: 32, h: 345, color: '#a855f7' },
    ],
    switches: [],
    gates: [],
    movingObstacles: [],
    interferenceZones: [],
    rechargeStations: [],
    pathwayBoosters: [],
    hazards: [],
    targets: [
      { id: 'T1', x: 970, y: 245, radius: 42, accepts: 'ferrous', label: 'GOAL' },
    ],
    energyCore: null,
  },

  {
    id: 2,
    sectorTier: 'Phase I · Training Lab',
    name: 'Switches & Energy Management',
    subtitle: 'Advanced Research Sector',
    difficulty: 'Medium',
    badgeColor: '#10b981',
    hints: [
      'Activate G1 (+ Attract) so the upper orb triggers SW-1, opening Gate A for the lower orb.',
      'Activate G2 (+ Attract) to pull the lower orb through the +35⚡ Recharge Station, then hand off to G3 (+ Attract) to hit SW-2.',
      'Once Gate B opens, turn off G1–G3 to save energy and activate G4 (+ Attract) to guide both orbs into Dock A & Dock B.',
    ],
    description:
      'Trigger magnetic switches to unlock blocked gates, recharge depleted energy, and dodge moving barriers.',
    theme: {
      bgTop: '#08122d',
      bgBottom: '#1c1248',
      gridColor: 'rgba(16, 185, 129, 0.08)',
      wallAccent: '#3b82f6',
      ambientColors: ['#38bdf8', '#10b981', '#fb923c', '#a855f7'],
    },
    timeLimit: 115,
    maxEnergy: 85,
    energyDrainPerGen: 3.6,
    scoreThresholds: {
      silver: 1850,
      gold: 2450,
    },
    objectiveText: 'Activate switches SW-1 & SW-2 to open Gates A & B, recharge energy, and deliver both orbs.',
    tutorials: [
      {
        id: 'l2_t1',
        text: 'Tip: Upper orb triggers SW-1 to unlock Gate A. Lower orb passes +35⚡ Recharge! Conserve energy by turning off idle generators.',
        condition: (state) => state.switches.some((s) => s.active),
      },
    ],
    orbs: [
      { id: 'orbA', x: 120, y: 170, charge: 'ferrous', label: 'Fe-A' },
      { id: 'orbB', x: 120, y: 550, charge: 'ferrous', label: 'Fe-B' },
    ],
    generators: [
      { id: 'G1', x: 535, y: 95, polarity: 1, strengthLevel: 2, range: 460, mode: 'omni', active: false },
      { id: 'G2', x: 535, y: 630, polarity: 1, strengthLevel: 2, range: 460, mode: 'omni', active: false },
      { id: 'G3', x: 800, y: 560, polarity: 1, strengthLevel: 2, range: 440, mode: 'omni', active: false },
      { id: 'G4', x: 1105, y: 360, polarity: 1, strengthLevel: 2, range: 580, mode: 'omni', active: false },
    ],
    walls: [
      { x: 240, y: 345, w: 610, h: 28, color: '#a855f7' },
      { x: 560, y: 225, w: 28, h: 120, color: '#3b82f6' },
      { x: 850, y: 610, w: 28, h: 96, color: '#3b82f6' },
    ],
    switches: [
      { id: 'SW1', x: 400, y: 130, radius: 34, label: 'SW-1', timed: false, active: false },
      { id: 'SW2', x: 685, y: 560, radius: 34, label: 'SW-2', timed: false, active: false },
    ],
    gates: [
      { id: 'GA', x: 560, y: 373, w: 24, h: 333, orientation: 'vertical', switchIds: ['SW1'], label: 'GATE A' },
      { id: 'GB', x: 850, y: 14, w: 24, h: 331, orientation: 'vertical', switchIds: ['SW2'], label: 'GATE B' },
    ],
    movingObstacles: [
      { id: 'MO1', x1: 920, y1: 140, x2: 920, y2: 470, w: 22, h: 105, speed: 1.55, phase: 0 },
    ],
    interferenceZones: [],
    rechargeStations: [
      { id: 'R1', x: 400, y: 590, radius: 28, amount: 35, maxCooldown: 12, cooldown: 0 },
      { id: 'R2', x: 740, y: 165, radius: 28, amount: 30, maxCooldown: 12, cooldown: 0 },
    ],
    pathwayBoosters: [
      { x: 425, y: 95, w: 280, h: 100, dirX: 1, dirY: 0, force: 260 },
    ],
    hazards: [
      { x: 285, y: 310, radius: 20 },
      { x: 700, y: 655, radius: 20 },
    ],
    targets: [
      { id: 'T1', x: 1030, y: 308, radius: 45, accepts: 'ferrous', label: 'DOCK A' },
      { id: 'T2', x: 1030, y: 406, radius: 45, accepts: 'ferrous', label: 'DOCK B' },
    ],
    energyCore: null,
  },

  {
    id: 3,
    sectorTier: 'Phase I · Training Lab',
    name: 'Polarity Mastery',
    subtitle: 'Quantum Power Plant',
    difficulty: 'Hard',
    badgeColor: '#ff4ecd',
    hints: [
      'Targets unlock sequentially! First deliver Gold (+) Orb to #1 using G1 (−) then G4 (−). Remember: − fields attract + orbs!',
      'Next, deliver Pink (−) Orb to #2: pull it to center with G3 (switch to Omni +), then activate BOTH G4 (+) and G5 (+) together to guide it straight down the middle!',
      'Finally, deliver Cyan (Fe) Orb to #3 using G2 (+) and G5 (+). Turn off unused generators to preserve energy.',
    ],
    description:
      'Command opposing + and − charged orbs in sequential order while bypassing magnetic interference zones.',
    theme: {
      bgTop: '#13082e',
      bgBottom: '#2a0d45',
      gridColor: 'rgba(255, 78, 205, 0.08)',
      wallAccent: '#ff4ecd',
      ambientColors: ['#ff4ecd', '#00e5ff', '#10b981', '#fb923c', '#ffd166'],
    },
    timeLimit: 140,
    maxEnergy: 90,
    energyDrainPerGen: 3.9,
    scoreThresholds: {
      silver: 2500,
      gold: 3300,
    },
    objectiveText: 'Deliver Orbs in order: #1 Gold (+) → #2 Pink (−) → #3 Cyan (Fe). Mind interference zones!',
    tutorials: [
      {
        id: 'l3_t1',
        text: 'Polarity Rule: + Orbs (Gold) are REPELLED by + fields and ATTRACTED by − fields! Press Q or right-click a generator to flip polarity.',
        condition: (state) => state.targets.some((t) => t.completed),
      },
    ],
    orbs: [
      { id: 'orbPos', x: 125, y: 135, charge: 'positive', label: '+' },
      { id: 'orbNeg', x: 125, y: 360, charge: 'negative', label: '−' },
      { id: 'orbFe', x: 125, y: 585, charge: 'ferrous', label: 'Fe' },
    ],
    generators: [
      { id: 'G1', x: 495, y: 72, polarity: -1, strengthLevel: 2, range: 450, mode: 'omni', active: false },
      { id: 'G2', x: 495, y: 648, polarity: 1, strengthLevel: 2, range: 450, mode: 'omni', active: false },
      { id: 'G3', x: 645, y: 420, polarity: 1, strengthLevel: 2, range: 560, mode: 'beam', angle: 0, coneDeg: 54, active: false },
      { id: 'G4', x: 1120, y: 145, polarity: -1, strengthLevel: 2, range: 740, mode: 'omni', active: false },
      { id: 'G5', x: 1120, y: 575, polarity: 1, strengthLevel: 2, range: 740, mode: 'omni', active: false },
    ],
    walls: [
      { x: 255, y: 235, w: 185, h: 24, color: '#00e5ff' },
      { x: 255, y: 465, w: 185, h: 24, color: '#ff4ecd' },
      { x: 560, y: 155, w: 26, h: 104, color: '#a855f7' },
      { x: 560, y: 465, w: 26, h: 100, color: '#a855f7' },
    ],
    switches: [],
    gates: [],
    movingObstacles: [
      { id: 'MO3_1', x1: 660, y1: 60, x2: 660, y2: 205, w: 22, h: 85, speed: 1.65, phase: 0 },
      { id: 'MO3_2', x1: 855, y1: 380, x2: 855, y2: 575, w: 22, h: 85, speed: 1.8, phase: 1.5 },
    ],
    interferenceZones: [
      { x: 495, y: 265, radius: 78, dampening: 0.35 },
      { x: 765, y: 455, radius: 78, dampening: 0.35 },
    ],
    rechargeStations: [
      { id: 'R3_1', x: 495, y: 585, radius: 26, amount: 30, maxCooldown: 12, cooldown: 0 },
      { id: 'R3_2', x: 775, y: 135, radius: 26, amount: 30, maxCooldown: 12, cooldown: 0 },
    ],
    pathwayBoosters: [],
    hazards: [
      { x: 315, y: 300, radius: 21 },
      { x: 765, y: 285, radius: 21 },
    ],
    targets: [
      { id: 'T3_1', x: 1035, y: 150, radius: 40, accepts: 'positive', order: 1, label: '#1 (+)' },
      { id: 'T3_2', x: 1035, y: 360, radius: 40, accepts: 'negative', order: 2, label: '#2 (−)' },
      { id: 'T3_3', x: 1035, y: 575, radius: 40, accepts: 'ferrous', order: 3, label: '#3 (Fe)' },
    ],
    energyCore: null,
  },

  {
    id: 4,
    sectorTier: 'Phase I · Training Lab',
    name: 'Magnetic Master Challenge',
    subtitle: 'Omega Fusion Core Facility',
    difficulty: 'Expert',
    badgeColor: '#ffd166',
    hints: [
      'Stage 1: Deliver C1 (Fe) fast! Activate G1 (+) to trigger Timed Switch SW-T1 (12s), then immediately hand off to G4 (+) before Gate A closes.',
      'Activate G2 (−) to hit SW-L1 and hand off to G5 (−) for C2 (+). Then use G3 (+) to pull the Pink (−) orb into C3 (−).',
      'Stage 2: When all 3 conduits lock, the Master Sphere (★) spawns at top! Use G3 (+) at Medium/High strength and time the moving shield to pull ★ straight into the Central Core.',
    ],
    description:
      'Power all three Conduits using timed switches and multi-polarity fields, then ignite the Final Energy Core!',
    theme: {
      bgTop: '#060c26',
      bgBottom: '#22093d',
      gridColor: 'rgba(255, 209, 102, 0.08)',
      wallAccent: '#ffd166',
      ambientColors: ['#ffd166', '#00f5d4', '#ff4ecd', '#3b82f6', '#10b981'],
    },
    timeLimit: 180,
    maxEnergy: 100,
    energyDrainPerGen: 4.1,
    scoreThresholds: {
      silver: 3600,
      gold: 4700,
    },
    objectiveText: 'Stage 1: Power Conduits C1, C2 & C3 to unlock the Central Energy Core!',
    tutorials: [
      {
        id: 'l4_t1',
        text: 'Final Exam: Hit Timed Switch SW-T1 (12s) to open Gate A for C1, Latch Switch SW-L1 for C2, and route C3 to the bottom Conduit!',
        condition: (state) => state.energyCore?.unlocked,
      },
      {
        id: 'l4_t2',
        text: 'ENERGY CORE UNLOCKED! Guide the Master Core Sphere (★) from the top emitter down through the moving shield into the Central Core!',
        condition: () => false,
      },
    ],
    orbs: [
      { id: 'orb4_fe', x: 115, y: 130, charge: 'ferrous', label: 'Fe' },
      { id: 'orb4_pos', x: 115, y: 590, charge: 'positive', label: '+' },
      { id: 'orb4_neg', x: 115, y: 360, charge: 'negative', label: '−' },
    ],
    masterOrbSpawn: { id: 'orb4_master', x: 600, y: 78, charge: 'master', label: '★' },
    generators: [
      { id: 'G1', x: 525, y: 76, polarity: 1, strengthLevel: 2, range: 470, mode: 'omni', active: false },
      { id: 'G2', x: 525, y: 644, polarity: -1, strengthLevel: 2, range: 470, mode: 'omni', active: false },
      { id: 'G3', x: 600, y: 650, polarity: 1, strengthLevel: 2, range: 600, mode: 'omni', active: false },
      { id: 'G4', x: 1120, y: 135, polarity: 1, strengthLevel: 2, range: 700, mode: 'omni', active: false },
      { id: 'G5', x: 1120, y: 585, polarity: -1, strengthLevel: 2, range: 700, mode: 'omni', active: false },
    ],
    walls: [
      { x: 215, y: 230, w: 155, h: 22, color: '#00e5ff' },
      { x: 215, y: 470, w: 155, h: 22, color: '#ffd166' },
      { x: 870, y: 240, w: 24, h: 245, color: '#a855f7' },
    ],
    switches: [
      { id: 'SW_T1', x: 445, y: 115, radius: 34, label: 'SW-T1 (12s)', timed: true, duration: 12, remaining: 0, active: false },
      { id: 'SW_L1', x: 445, y: 600, radius: 34, label: 'SW-L1', timed: false, active: false },
    ],
    gates: [
      { id: 'G_A', x: 870, y: 14, w: 24, h: 226, orientation: 'vertical', switchIds: ['SW_T1'], label: 'TIMED A' },
      { id: 'G_B', x: 870, y: 485, w: 24, h: 221, orientation: 'vertical', switchIds: ['SW_L1'], label: 'GATE B' },
    ],
    movingObstacles: [
      { id: 'MO4_1', x1: 505, y1: 215, x2: 645, y2: 215, w: 92, h: 20, speed: 1.4, phase: 0 },
      { id: 'MO4_2', x1: 725, y1: 290, x2: 725, y2: 435, w: 20, h: 82, speed: 1.65, phase: 1.1 },
    ],
    interferenceZones: [
      { x: 445, y: 360, radius: 72, dampening: 0.35 },
      { x: 785, y: 360, radius: 72, dampening: 0.35 },
    ],
    rechargeStations: [
      { id: 'R4_1', x: 695, y: 120, radius: 26, amount: 35, maxCooldown: 12, cooldown: 0 },
      { id: 'R4_2', x: 435, y: 485, radius: 26, amount: 35, maxCooldown: 12, cooldown: 0 },
    ],
    pathwayBoosters: [
      { x: 240, y: 330, w: 90, h: 60, dirX: 1, dirY: 0, force: 220 },
    ],
    hazards: [
      { x: 180, y: 265, radius: 20 },
      { x: 180, y: 455, radius: 20 },
    ],
    targets: [
      { id: 'C1', x: 1035, y: 135, radius: 38, accepts: 'ferrous', label: 'C1 (Fe)' },
      { id: 'C2', x: 1035, y: 585, radius: 38, accepts: 'positive', label: 'C2 (+)' },
      { id: 'C3', x: 525, y: 565, radius: 40, accepts: 'negative', label: 'C3 (−)' },
    ],
    energyCore: {
      x: 600,
      y: 360,
      radius: 44,
      unlocked: false,
      activated: false,
    },
  },

  {
    id: 5,
    sectorTier: 'Phase II · Quantum Sectors',
    name: 'Flux Corridors & Portals',
    subtitle: 'Subspace Relay Array',
    difficulty: 'Hard',
    badgeColor: '#00f5d4',
    description:
      'Bridge sealed blast walls using paired Quantum Portals and route each orb through its matching Polarity Filter.',
    theme: {
      bgTop: '#05192e',
      bgBottom: '#0d2b4d',
      gridColor: 'rgba(0, 245, 212, 0.08)',
      wallAccent: '#00f5d4',
      ambientColors: ['#00f5d4', '#38bdf8', '#ffd166', '#a855f7'],
    },
    timeLimit: 125,
    maxEnergy: 95,
    energyDrainPerGen: 3.8,
    scoreThresholds: {
      silver: 2200,
      gold: 2950,
    },
    objectiveText: 'Warp Fe & + orbs across the blast wall via Quantum Portals and pass matching Polarity Filters.',
    hints: [
      'Activate G1 (+) to pull the Ferrous orb into Portal P1-IN, warping it into the lower-right sector.',
      'Activate G2 (−) to pull the Gold (+) orb into Portal P2-IN, warping it into the upper-right sector.',
      'Use G3 (−) in the upper-right and G4 (+) in the lower-right to pull each orb through its matching Polarity Filter!',
    ],
    tutorials: [
      {
        id: 'l5_t1',
        text: 'New Tech: Quantum Portals teleport orbs across solid walls! Polarity Filters only let matching orb charges pass.',
        condition: (state) => state.orbs.some((o) => o.x > 650),
      },
    ],
    orbs: [
      { id: 'orb5_fe', x: 145, y: 165, charge: 'ferrous', label: 'Fe' },
      { id: 'orb5_pos', x: 145, y: 555, charge: 'positive', label: '+' },
    ],
    generators: [
      { id: 'G1', x: 505, y: 165, polarity: 1, strengthLevel: 2, range: 388, mode: 'omni', active: false },
      { id: 'G2', x: 505, y: 555, polarity: -1, strengthLevel: 2, range: 388, mode: 'omni', active: false },
      { id: 'G3', x: 1105, y: 165, polarity: -1, strengthLevel: 2, range: 388, mode: 'omni', active: false },
      { id: 'G4', x: 1105, y: 555, polarity: 1, strengthLevel: 2, range: 388, mode: 'omni', active: false },
    ],
    walls: [
      { x: 14, y: 345, w: 1172, h: 28, color: '#00f5d4' },
      { x: 910, y: 14, w: 22, h: 61, color: '#38bdf8' },
      { x: 910, y: 255, w: 22, h: 90, color: '#38bdf8' },
      { x: 910, y: 373, w: 22, h: 92, color: '#38bdf8' },
      { x: 910, y: 645, w: 22, h: 61, color: '#38bdf8' },
    ],
    switches: [],
    gates: [],
    movingObstacles: [
      { id: 'MO5_1', x1: 845, y1: 45, x2: 845, y2: 230, w: 20, h: 78, speed: 1.5, phase: 0 },
      { id: 'MO5_2', x1: 845, y1: 405, x2: 845, y2: 600, w: 20, h: 78, speed: 1.5, phase: 1.8 },
    ],
    interferenceZones: [],
    rechargeStations: [
      { id: 'R5_1', x: 800, y: 165, radius: 26, amount: 30, maxCooldown: 12, cooldown: 0 },
      { id: 'R5_2', x: 800, y: 555, radius: 26, amount: 30, maxCooldown: 12, cooldown: 0 },
    ],
    pathwayBoosters: [],
    hazards: [
      { x: 285, y: 80, radius: 21 },
      { x: 285, y: 640, radius: 21 },
    ],
    portals: [
      { id: 'P1_IN', x: 445, y: 165, radius: 28, targetId: 'P1_OUT', color: '#00e5ff', label: 'P1 IN' },
      { id: 'P1_OUT', x: 735, y: 555, radius: 28, targetId: null, color: '#00e5ff', label: 'P1 OUT' },
      { id: 'P2_IN', x: 445, y: 555, radius: 28, targetId: 'P2_OUT', color: '#ffd166', label: 'P2 IN' },
      { id: 'P2_OUT', x: 735, y: 165, radius: 28, targetId: null, color: '#ffd166', label: 'P2 OUT' },
    ],
    polarityFilters: [
      { x: 910, y: 75, w: 22, h: 180, allow: 'positive' },
      { x: 910, y: 465, w: 22, h: 180, allow: 'ferrous' },
    ],
    bumpers: [],
    orbitObstacles: [],
    targets: [
      { id: 'T5_1', x: 1035, y: 555, radius: 38, accepts: 'ferrous', label: 'DOCK Fe' },
      { id: 'T5_2', x: 1035, y: 165, radius: 38, accepts: 'positive', label: 'DOCK +' },
    ],
    energyCore: null,
  },

  {
    id: 6,
    sectorTier: 'Phase II · Quantum Sectors',
    name: 'Repulsor Slingshot Matrix',
    subtitle: 'Kinetic Capacitor Chamber',
    difficulty: 'Hard',
    badgeColor: '#fb923c',
    description:
      'Harness kinetic Repulsor Bumpers to slingshot orbs around barriers, trigger timed relays, and thread dual gates.',
    theme: {
      bgTop: '#160726',
      bgBottom: '#2d0c3b',
      gridColor: 'rgba(251, 146, 60, 0.08)',
      wallAccent: '#fb923c',
      ambientColors: ['#fb923c', '#ff4ecd', '#ffd166', '#00e5ff'],
    },
    timeLimit: 130,
    maxEnergy: 95,
    energyDrainPerGen: 3.9,
    scoreThresholds: {
      silver: 2400,
      gold: 3250,
    },
    objectiveText: 'Trigger SW-1 to unlock Gate A, hit 10s Timed Switch SW-T2 for Gate B, and dock both orbs!',
    hints: [
      'Activate G1 (+) to pull the Ferrous orb across SW-1, unlocking Gate A in the upper lane.',
      'Use G2 (+) to pull the Pink (−) orb through Gate A onto Timed Switch SW-T2 (10s), then pull it through Gate B with G4 (+).',
      'Watch out for Repulsor Bumpers — they launch orbs at high speed! Use G3 (+) and G5 (+) to guide the Ferrous orb to Dock Fe.',
    ],
    tutorials: [
      {
        id: 'l6_t1',
        text: 'Kinetic Alert: Orange Repulsor Bumpers launch orbs away on contact! Use them for speed boosts or steer clear.',
        condition: (state) => state.switches.some((s) => s.active),
      },
    ],
    orbs: [
      { id: 'orb6_fe', x: 120, y: 560, charge: 'ferrous', label: 'Fe' },
      { id: 'orb6_neg', x: 120, y: 160, charge: 'negative', label: '−' },
    ],
    generators: [
      { id: 'G1', x: 455, y: 635, polarity: 1, strengthLevel: 2, range: 460, mode: 'omni', active: false },
      { id: 'G2', x: 515, y: 75, polarity: 1, strengthLevel: 2, range: 470, mode: 'omni', active: false },
      { id: 'G3', x: 805, y: 635, polarity: 1, strengthLevel: 2, range: 520, mode: 'omni', active: false },
      { id: 'G4', x: 1120, y: 165, polarity: 1, strengthLevel: 2, range: 710, mode: 'omni', active: false },
      { id: 'G5', x: 1120, y: 560, polarity: 1, strengthLevel: 2, range: 580, mode: 'omni', active: false },
    ],
    walls: [
      { x: 240, y: 345, w: 720, h: 26, color: '#fb923c' },
      { x: 560, y: 371, w: 24, h: 110, color: '#a855f7' },
    ],
    switches: [
      { id: 'SW6_1', x: 340, y: 585, radius: 32, label: 'SW-1', timed: false, active: false },
      { id: 'SW6_T2', x: 705, y: 155, radius: 32, label: 'SW-T2 (10s)', timed: true, duration: 10, remaining: 0, active: false },
    ],
    gates: [
      { id: 'G6_A', x: 560, y: 14, w: 24, h: 331, orientation: 'vertical', switchIds: ['SW6_1'], label: 'GATE A' },
      { id: 'G6_B', x: 890, y: 14, w: 24, h: 331, orientation: 'vertical', switchIds: ['SW6_T2'], label: 'TIMED B' },
    ],
    movingObstacles: [
      { id: 'MO6_1', x1: 950, y1: 390, x2: 950, y2: 590, w: 20, h: 85, speed: 1.55, phase: 0 },
    ],
    interferenceZones: [
      { x: 615, y: 260, radius: 68, dampening: 0.35 },
    ],
    rechargeStations: [
      { id: 'R6_1', x: 665, y: 560, radius: 26, amount: 35, maxCooldown: 12, cooldown: 0 },
      { id: 'R6_2', x: 790, y: 160, radius: 26, amount: 30, maxCooldown: 12, cooldown: 0 },
    ],
    pathwayBoosters: [
      { x: 420, y: 135, w: 120, h: 65, dirX: 1, dirY: 0, force: 220 },
    ],
    hazards: [
      { x: 280, y: 455, radius: 20 },
      { x: 830, y: 270, radius: 20 },
    ],
    portals: [],
    polarityFilters: [],
    bumpers: [
      { x: 430, y: 455, radius: 24, impulse: 300, color: '#fb923c' },
      { x: 705, y: 450, radius: 24, impulse: 300, color: '#ff4ecd' },
    ],
    orbitObstacles: [],
    targets: [
      { id: 'T6_1', x: 1045, y: 560, radius: 38, accepts: 'ferrous', label: 'DOCK Fe' },
      { id: 'T6_2', x: 1045, y: 165, radius: 38, accepts: 'negative', label: 'DOCK −' },
    ],
    energyCore: null,
  },

  {
    id: 7,
    sectorTier: 'Phase III · Omega Core',
    name: 'Tri-Core Synchronization',
    subtitle: 'Orbital Shield Vault',
    difficulty: 'Expert',
    badgeColor: '#10b981',
    description:
      'Navigate orbiting shield satellites, sequential polarity targets, a subspace portal, and charge-locked filter gates.',
    theme: {
      bgTop: '#061029',
      bgBottom: '#0b2938',
      gridColor: 'rgba(16, 185, 129, 0.08)',
      wallAccent: '#10b981',
      ambientColors: ['#10b981', '#00e5ff', '#ffd166', '#ff4ecd'],
    },
    timeLimit: 155,
    maxEnergy: 95,
    energyDrainPerGen: 4.0,
    scoreThresholds: {
      silver: 2900,
      gold: 3900,
    },
    objectiveText: 'Dock orbs sequentially (#1 + → #2 − → #3 Fe) past orbiting shields and Polarity Filters!',
    hints: [
      'Start with Gold (+): activate G1 (−) to clear the left corridor, then use G4 (−) to pull it through the + ONLY filter into #1 (+).',
      'Next, guide Pink (−) with G3 (+) into Portal P7-IN, warping near the orbital shields, then coordinate G4 (+) and G5 (+) to pull it straight to #2 (−)!',
      'Finally, steer Cyan (Fe) with G2 (+) and G5 (+) through the Fe ONLY filter into #3 (Fe).',
    ],
    tutorials: [
      {
        id: 'l7_t1',
        text: 'Orbital Warning: Rotating shield satellites deflect incoming orbs! Time your pulls through the orbital ring.',
        condition: (state) => state.targets.some((t) => t.completed),
      },
    ],
    orbs: [
      { id: 'orb7_pos', x: 120, y: 145, charge: 'positive', label: '+' },
      { id: 'orb7_neg', x: 120, y: 360, charge: 'negative', label: '−' },
      { id: 'orb7_fe', x: 120, y: 575, charge: 'ferrous', label: 'Fe' },
    ],
    generators: [
      { id: 'G1', x: 465, y: 80, polarity: -1, strengthLevel: 2, range: 460, mode: 'omni', active: false },
      { id: 'G2', x: 465, y: 640, polarity: 1, strengthLevel: 2, range: 460, mode: 'omni', active: false },
      { id: 'G3', x: 560, y: 360, polarity: 1, strengthLevel: 2, range: 520, mode: 'omni', active: false },
      { id: 'G4', x: 1120, y: 145, polarity: -1, strengthLevel: 2, range: 740, mode: 'omni', active: false },
      { id: 'G5', x: 1120, y: 575, polarity: 1, strengthLevel: 2, range: 740, mode: 'omni', active: false },
    ],
    walls: [
      { x: 245, y: 235, w: 170, h: 22, color: '#ffd166' },
      { x: 245, y: 465, w: 170, h: 22, color: '#38bdf8' },
      { x: 935, y: 14, w: 22, h: 66, color: '#10b981' },
      { x: 935, y: 215, w: 22, h: 75, color: '#10b981' },
      { x: 935, y: 430, w: 22, h: 75, color: '#10b981' },
      { x: 935, y: 640, w: 22, h: 66, color: '#10b981' },
    ],
    switches: [],
    gates: [],
    movingObstacles: [],
    interferenceZones: [
      { x: 615, y: 235, radius: 68, dampening: 0.35 },
      { x: 615, y: 485, radius: 68, dampening: 0.35 },
    ],
    rechargeStations: [
      { id: 'R7_1', x: 735, y: 145, radius: 26, amount: 30, maxCooldown: 12, cooldown: 0 },
      { id: 'R7_2', x: 735, y: 575, radius: 26, amount: 30, maxCooldown: 12, cooldown: 0 },
    ],
    pathwayBoosters: [],
    hazards: [
      { x: 315, y: 295, radius: 19 },
      { x: 315, y: 425, radius: 19 },
    ],
    portals: [
      { id: 'P7_IN', x: 465, y: 360, radius: 26, targetId: 'P7_OUT', color: '#ff4ecd', label: 'WARP IN' },
      { id: 'P7_OUT', x: 715, y: 360, radius: 26, targetId: null, color: '#ff4ecd', label: 'WARP OUT' },
    ],
    polarityFilters: [
      { x: 935, y: 80, w: 22, h: 135, allow: 'positive' },
      { x: 935, y: 505, w: 22, h: 135, allow: 'ferrous' },
    ],
    bumpers: [],
    orbitObstacles: [
      { cx: 845, cy: 360, orbitRadius: 115, radius: 17, angularSpeed: 1.4, startAngle: 0 },
      { cx: 845, cy: 360, orbitRadius: 115, radius: 17, angularSpeed: 1.4, startAngle: Math.PI },
    ],
    targets: [
      { id: 'T7_1', x: 1045, y: 145, radius: 38, accepts: 'positive', order: 1, label: '#1 (+)' },
      { id: 'T7_2', x: 1045, y: 360, radius: 38, accepts: 'negative', order: 2, label: '#2 (−)' },
      { id: 'T7_3', x: 1045, y: 575, radius: 38, accepts: 'ferrous', order: 3, label: '#3 (Fe)' },
    ],
    energyCore: null,
  },

  {
    id: 8,
    sectorTier: 'Phase III · Omega Core',
    name: 'Singularity Omega',
    subtitle: 'Grand Finale Fusion Reactor',
    difficulty: 'Expert',
    badgeColor: '#ff4ecd',
    description:
      'Combine Quantum Portals, Polarity Filters, Timed Switches, Repulsor Bumpers, and Orbiting Shields to ignite Singularity Omega!',
    theme: {
      bgTop: '#04061a',
      bgBottom: '#2b063a',
      gridColor: 'rgba(255, 78, 205, 0.09)',
      wallAccent: '#ffd166',
      ambientColors: ['#ffd166', '#ff4ecd', '#00f5d4', '#38bdf8', '#10b981'],
    },
    timeLimit: 200,
    maxEnergy: 100,
    energyDrainPerGen: 4.1,
    scoreThresholds: {
      silver: 4100,
      gold: 5400,
    },
    objectiveText: 'Stage 1: Power Conduits C1, C2 & C3 across portals and filters to unlock Singularity Omega!',
    hints: [
      'Use G1 (+) to trigger Timed Switch SW-T1 (11s) and immediately pull Fe through Gate A & the Fe ONLY filter into C1 with G4 (+).',
      'Use G2 (−) to hit SW-L1 and hand off to G5 (−) through Gate B & the + ONLY filter into C2. Use G3 (+) to warp Pink (−) through P8-IN into C3!',
      'Stage 2: Time G3 (+) at Medium/High strength to thread the Master Sphere (★) past the moving barrier and orbiting shields into Singularity Omega!',
    ],
    tutorials: [
      {
        id: 'l8_t1',
        text: 'Omega Protocol: All laboratory technologies are active! Warp Pink (−) via P8-IN and clear all 3 conduits.',
        condition: (state) => state.energyCore?.unlocked,
      },
      {
        id: 'l8_t2',
        text: 'SINGULARITY OMEGA UNLOCKED! Thread the Master Sphere (★) past the orbital shields into the Central Core!',
        condition: () => false,
      },
    ],
    orbs: [
      { id: 'orb8_fe', x: 115, y: 130, charge: 'ferrous', label: 'Fe' },
      { id: 'orb8_pos', x: 115, y: 590, charge: 'positive', label: '+' },
      { id: 'orb8_neg', x: 115, y: 360, charge: 'negative', label: '−' },
    ],
    masterOrbSpawn: { id: 'orb8_master', x: 600, y: 75, charge: 'master', label: '★' },
    generators: [
      { id: 'G1', x: 525, y: 72, polarity: 1, strengthLevel: 2, range: 470, mode: 'omni', active: false },
      { id: 'G2', x: 525, y: 648, polarity: -1, strengthLevel: 2, range: 470, mode: 'omni', active: false },
      { id: 'G3', x: 600, y: 650, polarity: 1, strengthLevel: 2, range: 620, mode: 'omni', active: false },
      { id: 'G4', x: 1120, y: 130, polarity: 1, strengthLevel: 2, range: 710, mode: 'omni', active: false },
      { id: 'G5', x: 1120, y: 590, polarity: -1, strengthLevel: 2, range: 710, mode: 'omni', active: false },
    ],
    walls: [
      { x: 210, y: 230, w: 140, h: 22, color: '#00e5ff' },
      { x: 210, y: 470, w: 140, h: 22, color: '#ffd166' },
      { x: 865, y: 235, w: 24, h: 250, color: '#a855f7' },
      { x: 960, y: 14, w: 20, h: 46, color: '#00f5d4' },
      { x: 960, y: 200, w: 20, h: 35, color: '#00f5d4' },
      { x: 960, y: 485, w: 20, h: 35, color: '#ffd166' },
      { x: 960, y: 660, w: 20, h: 46, color: '#ffd166' },
    ],
    switches: [
      { id: 'SW8_T1', x: 445, y: 115, radius: 34, label: 'SW-T1 (11s)', timed: true, duration: 11, remaining: 0, active: false },
      { id: 'SW8_L1', x: 445, y: 600, radius: 34, label: 'SW-L1', timed: false, active: false },
    ],
    gates: [
      { id: 'G8_A', x: 865, y: 14, w: 24, h: 221, orientation: 'vertical', switchIds: ['SW8_T1'], label: 'TIMED A' },
      { id: 'G8_B', x: 865, y: 485, w: 24, h: 221, orientation: 'vertical', switchIds: ['SW8_L1'], label: 'GATE B' },
    ],
    movingObstacles: [
      { id: 'MO8_1', x1: 515, y1: 205, x2: 635, y2: 205, w: 78, h: 18, speed: 1.45, phase: 0 },
    ],
    interferenceZones: [
      { x: 440, y: 360, radius: 66, dampening: 0.35 },
      { x: 765, y: 360, radius: 66, dampening: 0.35 },
    ],
    rechargeStations: [
      { id: 'R8_1', x: 710, y: 125, radius: 26, amount: 35, maxCooldown: 12, cooldown: 0 },
      { id: 'R8_2', x: 710, y: 590, radius: 26, amount: 35, maxCooldown: 12, cooldown: 0 },
    ],
    pathwayBoosters: [
      { x: 200, y: 330, w: 85, h: 60, dirX: 1, dirY: 0, force: 230 },
    ],
    hazards: [
      { x: 175, y: 268, radius: 19 },
      { x: 175, y: 452, radius: 19 },
    ],
    portals: [
      { id: 'P8_IN', x: 335, y: 360, radius: 26, targetId: 'P8_OUT', color: '#ff4ecd', label: 'OMEGA IN' },
      { id: 'P8_OUT', x: 470, y: 495, radius: 26, targetId: null, color: '#ff4ecd', label: 'OMEGA OUT' },
    ],
    polarityFilters: [
      { x: 960, y: 60, w: 20, h: 140, allow: 'ferrous' },
      { x: 960, y: 520, w: 20, h: 140, allow: 'positive' },
    ],
    bumpers: [
      { x: 690, y: 265, radius: 21, impulse: 290, color: '#fb923c' },
      { x: 690, y: 455, radius: 21, impulse: 290, color: '#fb923c' },
    ],
    orbitObstacles: [
      { cx: 600, cy: 360, orbitRadius: 96, radius: 14, angularSpeed: 1.5, startAngle: 0 },
      { cx: 600, cy: 360, orbitRadius: 96, radius: 14, angularSpeed: 1.5, startAngle: Math.PI },
    ],
    targets: [
      { id: 'C1', x: 1045, y: 130, radius: 36, accepts: 'ferrous', label: 'C1 (Fe)' },
      { id: 'C2', x: 1045, y: 590, radius: 36, accepts: 'positive', label: 'C2 (+)' },
      { id: 'C3', x: 545, y: 575, radius: 38, accepts: 'negative', label: 'C3 (−)' },
    ],
    energyCore: {
      x: 600,
      y: 360,
      radius: 44,
      unlocked: false,
      activated: false,
    },
  },
  ];

  MF.LOGICAL_WIDTH = LOGICAL_WIDTH;
  MF.LOGICAL_HEIGHT = LOGICAL_HEIGHT;
  MF.LEVELS = LEVELS;
})((window.MF = window.MF || {}));
