# G0407 – Magnetic Field

**Master the Power of Magnetism** — A vibrant 2D physics-based puzzle and strategy browser game where you shape magnetic fields, flip polarities, manage limited energy, trigger laboratory mechanisms, and guide metallic orbs safely to their targets.

---

## Technologies Used

- **HTML5 & HTML5 Canvas** – High-DPI `1200×720` logical arena with layered procedural rendering, animated magnetic field lines, particle effects, and shimmering metallic orbs.
- **CSS3** – Futuristic sci-fi laboratory UI with neon gradients, glassmorphism cards, animated HUD meters, and responsive desktop/tablet/mobile layouts.
- **Vanilla JavaScript** – Modular custom 2D physics engine (`requestAnimationFrame` loop, sub-stepped collision detection, magnetic field simulation, state management, `localStorage` persistence, and procedural Web Audio API sound effects & music).
- **Zero External Dependencies** – Runs directly in any modern browser.

---

## Gameplay Instructions

1. **Activate Generators:** Click or tap a magnetic generator (or select it with keys `1`–`9` and press `E`) to turn its field **ON** or **OFF**.
2. **Switch Polarity:** Flip between **`+ ATTRACT` (Cyan)** and **`− REPEL` (Magenta)** to pull or push metal objects around barriers.
   - **Ferrous Orbs (`Fe`):** Attracted by `+`, repelled by `−`.
   - **Positive Cores (`+`):** Opposite poles attract — attracted by `−`, repelled by `+`.
   - **Negative Cores (`−`):** Attracted by `+`, repelled by `−`.
   - **Master Core Sphere (`★`):** Unlocks in Level 4 Stage 2 to ignite the Central Energy Core.
3. **Adjust Field Strength & Mode:** Switch between `LOW`, `MED`, and `HIGH` strength (higher strength increases range & force at higher energy cost), or switch from `OMNI 360°` to `BEAM` mode and drag the aim handle to focus force in a directional cone.
4. **Manage Magnetic Energy:** Active generators drain energy continuously. Deactivate idle generators and guide orbs through **Energy Recharge Stations (`+⚡`)** before energy runs out.
5. **Avoid Hazards & Earn Ratings:** Complete deliveries quickly with high remaining energy to earn **Bronze**, **Silver**, or **Gold** ratings. Hitting red Plasma Hazards vaporizes an orb (−75 pts) and respawns it at its emitter.

---

## Controls

| Input | Action |
| --- | --- |
| **Left Click / Tap** on Generator | Select generator & toggle Power ON/OFF |
| **Drag Beam Handle** (or Aim Slider) | Rotate directional magnetic beam angle |
| **Right Click** on Generator / **`Q`** | Flip polarity (`+ ATTRACT` / `− REPEL`) |
| **`1` – `9`** | Quick-select generator 1–9 |
| **`E`** / **`Enter`** | Toggle selected generator Power ON/OFF |
| **`↑` / `↓`** or **`+` / `-`** | Increase / decrease field strength |
| **`B`** and **`←` / `→`** (`A` / `D`) | Toggle Omni/Beam mode and rotate beam aim |
| **`Space`** / **`Esc`** | Pause / Resume game |
| **`R`** | Restart current level |
| **`M`** | Mute / Unmute audio |

---

## Level Descriptions

1. **Level 1: Magnetic Basics (Easy)**  
   *Laboratory Calibration* — An introductory cyan-and-purple laboratory featuring guided tutorial prompts, simple divider walls, and a single Ferrous Orb to teach attraction, repulsion, and generator handoffs.
2. **Level 2: Switches & Energy Management (Medium)**  
   *Advanced Research Sector* — Guide two Ferrous Orbs across upper and lower sectors to trigger magnetic switches (`SW-1`, `SW-2`), unlock sealed Metal Gates (`GATE A`, `GATE B`), replenish power at Recharge Stations, ride directional Pathway Boosters, and dodge a patrolling barrier.
3. **Level 3: Polarity Mastery (Hard)**  
   *Quantum Power Plant* — Coordinate `Positive (+)`, `Negative (−)`, and `Ferrous (Fe)` orbs in strict sequential order (`#1 → #2 → #3`) while compensating for opposite polarity responses, moving obstacles, plasma hazards, and `-65%` Magnetic Interference Zones.
4. **Level 4: Magnetic Master Challenge (Expert)**  
   *Omega Fusion Core Facility* — A two-stage finale combining Timed Switches (`12s`), Latch Switches, Metal Gates, Interference Zones, Moving Barriers, and multi-polarity conduits (`C1`, `C2`, `C3`). Powering all three conduits unlocks the **Final Magnetic Energy Core** and spawns the Master Core Sphere for the final ignition sequence.

---

## Project Structure

```text
GAME 4/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── storage.js
│   ├── audio.js
│   ├── collision.js
│   ├── magneticSystem.js
│   ├── objects.js
│   ├── player.js
│   ├── levels.js
│   ├── ui.js
│   ├── game.js
│   └── main.js
├── assets/
│   ├── icons/favicon.svg
│   └── images/lab-emblem.svg
├── .gitignore
└── README.md
```

---

## How to Run Locally

### Option 1: Open Directly in Browser
Double-click `index.html` (or open it via **File → Open File** in Chrome, Edge, or Firefox).

### Option 2: Run via Local HTTP Server
From the project folder:
```bash
python -m http.server 8407
```
Then open `http://localhost:8407/` in your browser.
