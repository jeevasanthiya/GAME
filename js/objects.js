/**
 * Interactive Game Objects, Particles, and Procedural Canvas Renderers
 * for G0407 - Magnetic Field.
 */
(function (MF) {
  const {
    clamp,
    circleIntersectsCircle,
    circleIntersectsRect,
    resolveArenaBounds,
    resolveCircleRect,
    resolveCircleStaticCircle,
    resolveOrbPair,
    resolveBumperBounce,
    getOrbitPosition,
  } = MF.Collision;

  class ParticleSystem {
  constructor() {
    this.particles = [];
    this.floatingTexts = [];
    this.ambient = [];
    this.ripples = [];
  }

  initAmbient(width, height, colors) {
    this.ambient = [];
    for (let i = 0; i < 36; i++) {
      this.ambient.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 16,
        vy: -8 - Math.random() * 14,
        r: 1.2 + Math.random() * 2.4,
        color: colors[i % colors.length],
        alpha: 0.25 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  emitBurst(x, y, color, count = 18, speed = 170, life = 0.7) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.35 + Math.random() * 0.85);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        r: 2 + Math.random() * 3.5,
        color,
        life,
        maxLife: life,
      });
    }
  }

  emitSpark(x, y, color, count = 6) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 90;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        r: 1.5 + Math.random() * 2.2,
        color,
        life: 0.45,
        maxLife: 0.45,
      });
    }
  }

  addFloatingText(x, y, text, color = '#00f5d4') {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.25,
      maxLife: 1.25,
    });
  }

  emitRipple(x, y, color = '#00e5ff', maxRadius = 70, life = 0.55) {
    this.ripples.push({
      x,
      y,
      color,
      maxRadius,
      life,
      maxLife: life,
    });
  }

  update(dt, width, height) {
    for (const m of this.ambient) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.phase += dt * 1.6;
      if (m.y < -10) m.y = height + 10;
      if (m.x < -10) m.x = width + 10;
      if (m.x > width + 10) m.x = -10;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-3.2 * dt);
      p.vy *= Math.exp(-3.2 * dt);
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const t = this.floatingTexts[i];
      t.y -= 34 * dt;
      t.life -= dt;
      if (t.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.ripples.splice(i, 1);
      }
    }
  }

  renderAmbient(ctx) {
    for (const m of this.ambient) {
      const a = m.alpha * (0.65 + 0.35 * Math.sin(m.phase));
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = m.color;
      ctx.globalAlpha = a;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  renderForeground(ctx) {
    for (const r of this.ripples) {
      const progress = 1 - clamp(r.life / r.maxLife, 0, 1);
      const radius = 10 + progress * r.maxRadius;
      ctx.save();
      ctx.globalAlpha = (1 - progress) * 0.75;
      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3 * (1 - progress) + 0.8;
      ctx.stroke();
      ctx.restore();
    }

    for (const p of this.particles) {
      const ratio = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = ratio;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.5 + 0.5 * ratio), 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.font = '700 15px "Orbitron", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    for (const t of this.floatingTexts) {
      const ratio = clamp(t.life / t.maxLife, 0, 1);
      ctx.globalAlpha = ratio;
      ctx.fillStyle = '#071022';
      ctx.fillText(t.text, t.x + 1, t.y + 1);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }
}

  class MetalOrb {
  constructor(cfg) {
    this.id = cfg.id;
    this.spawnX = cfg.x;
    this.spawnY = cfg.y;
    this.x = cfg.x;
    this.y = cfg.y;
    this.vx = cfg.vx || 0;
    this.vy = cfg.vy || 0;
    this.radius = cfg.radius || 17;
    this.charge = cfg.charge || 'ferrous'; // 'ferrous' | 'positive' | 'negative' | 'master'
    this.label = cfg.label || '';
    this.delivered = false;
    this.respawning = false;
    this.respawnTimer = 0;
    this.inInterference = false;
    this.netForceX = 0;
    this.netForceY = 0;
    this.trail = [];
    this.spin = 0;
  }

  respawn() {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.trail = [];
    this.respawning = true;
    this.respawnTimer = 0.45;
  }

  update(dt) {
    if (this.delivered) return;
    if (this.respawning) {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0) {
        this.respawning = false;
      }
      return;
    }

    // Smooth air drag & max velocity clamp for predictable physics
    const damping = Math.exp(-1.55 * dt);
    this.vx *= damping;
    this.vy *= damping;

    const maxSpeed = 290;
    const spd = Math.hypot(this.vx, this.vy);
    if (spd > maxSpeed) {
      const scale = maxSpeed / spd;
      this.vx *= scale;
      this.vy *= scale;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.spin += (spd * 0.015 + 1.2) * dt;

    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 16) {
      this.trail.shift();
    }
  }

  getColors() {
    switch (this.charge) {
      case 'positive':
        return {
          core: '#ffd166',
          rim: '#ff9f1c',
          glow: 'rgba(255, 209, 102, 0.7)',
          symbol: '+',
        };
      case 'negative':
        return {
          core: '#ff4ecd',
          rim: '#9d4edd',
          glow: 'rgba(255, 78, 205, 0.7)',
          symbol: '−',
        };
      case 'master':
        return {
          core: '#00f5d4',
          rim: '#ffd166',
          glow: 'rgba(0, 245, 212, 0.85)',
          symbol: '★',
        };
      default:
        return {
          core: '#d8f3ff',
          rim: '#38bdf8',
          glow: 'rgba(56, 189, 248, 0.65)',
          symbol: 'Fe',
        };
    }
  }

  render(ctx, time, showForceVectors = true, colorblindLabels = false) {
    if (this.delivered) return;
    const palette = this.getColors();

    // Trail ribbon
    if (this.trail.length > 1 && !this.respawning) {
      for (let i = 1; i < this.trail.length; i++) {
        const alpha = (i / this.trail.length) * 0.35;
        ctx.beginPath();
        ctx.moveTo(this.trail[i - 1].x, this.trail[i - 1].y);
        ctx.lineTo(this.trail[i].x, this.trail[i].y);
        ctx.strokeStyle = palette.core;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = (i / this.trail.length) * this.radius * 0.9;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    ctx.save();
    if (this.respawning) {
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(time * 24);
    }

    // Outer magnetic aura
    const aura = ctx.createRadialGradient(
      this.x,
      this.y,
      this.radius * 0.4,
      this.x,
      this.y,
      this.radius * 2.1
    );
    aura.addColorStop(0, palette.glow);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * 2.1, 0, Math.PI * 2);
    ctx.fillStyle = aura;
    ctx.fill();

    // Metallic sphere body with 3D specular highlight
    const sphere = ctx.createRadialGradient(
      this.x - this.radius * 0.35,
      this.y - this.radius * 0.35,
      this.radius * 0.15,
      this.x,
      this.y,
      this.radius
    );
    sphere.addColorStop(0, '#ffffff');
    sphere.addColorStop(0.38, palette.core);
    sphere.addColorStop(0.85, palette.rim);
    sphere.addColorStop(1, '#141e38');

    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = sphere;
    ctx.fill();

    // Rotating orbital ring
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius + 3, this.spin, this.spin + Math.PI * 1.3);
    ctx.strokeStyle = this.inInterference ? '#c084fc' : palette.core;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Charge / Type badge
    ctx.font = '800 12px "Orbitron", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#09142b';
    ctx.fillText(palette.symbol, this.x, this.y + 0.5);

    if (colorblindLabels && !this.respawning) {
      const cbMap = { positive: 'POS (+)', negative: 'NEG (−)', ferrous: 'IRON (Fe)', master: 'CORE (★)' };
      ctx.font = '700 9px "Orbitron", sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(cbMap[this.charge] || 'Fe', this.x, this.y - this.radius - 9);
    }

    // Live Net Magnetic Force Vector Indicator
    if (showForceVectors && !this.respawning) {
      const fMag = Math.hypot(this.netForceX, this.netForceY);
      if (fMag > 25) {
        const len = clamp(fMag / 14, 16, 46);
        const ux = this.netForceX / fMag;
        const uy = this.netForceY / fMag;
        const sx = this.x + ux * (this.radius + 5);
        const sy = this.y + uy * (this.radius + 5);
        const ex = sx + ux * len;
        const ey = sy + uy * len;

        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.strokeStyle = '#38f8b0';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Arrowhead
        const head = 7;
        const angle = Math.atan2(uy, ux);
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - head * Math.cos(angle - 0.5), ey - head * Math.sin(angle - 0.5));
        ctx.lineTo(ex - head * Math.cos(angle + 0.5), ey - head * Math.sin(angle + 0.5));
        ctx.closePath();
        ctx.fillStyle = '#38f8b0';
        ctx.fill();
      }
    }

    ctx.restore();
  }
}

  class MagneticGenerator {
  constructor(cfg, index) {
    this.id = cfg.id;
    this.index = index; // 0-based for number key 1..9
    this.x = cfg.x;
    this.y = cfg.y;
    this.radius = 25;
    this.active = Boolean(cfg.active);
    this.polarity = cfg.polarity ?? 1; // +1 Attract, -1 Repel
    this.strengthLevel = cfg.strengthLevel ?? 2; // 1 | 2 | 3
    this.range = cfg.range ?? 360;
    this.mode = cfg.mode ?? 'omni'; // 'omni' | 'beam'
    this.angle = cfg.angle ?? 0; // radians for beam mode
    this.coneDeg = cfg.coneDeg ?? 50;
    this.pulsePhase = Math.random() * Math.PI * 2;
  }

  getAimHandlePos() {
    const dist = 54;
    return {
      x: this.x + Math.cos(this.angle) * dist,
      y: this.y + Math.sin(this.angle) * dist,
    };
  }

  render(ctx, isSelected, time, colorblindLabels = false) {
    const isAttract = this.polarity > 0;
    const accent = isAttract ? '#00e5ff' : '#ff3ca6';
    const dimAccent = isAttract ? '#1d4ed8' : '#9d174d';

    ctx.save();

    // Selection ring
    if (isSelected) {
      const pulse = 36 + Math.sin(time * 6) * 3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, pulse, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Generator outer glow when active
    if (this.active) {
      const glow = ctx.createRadialGradient(this.x, this.y, 10, this.x, this.y, 44);
      glow.addColorStop(0, isAttract ? 'rgba(0, 229, 255, 0.55)' : 'rgba(255, 60, 166, 0.55)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.beginPath();
      ctx.arc(this.x, this.y, 44, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();
    }

    // Outer hexagonal/circular housing
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    const bodyGrad = ctx.createRadialGradient(this.x - 6, this.y - 6, 4, this.x, this.y, this.radius);
    bodyGrad.addColorStop(0, this.active ? '#243b6b' : '#1b2440');
    bodyGrad.addColorStop(1, '#0b1024');
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.lineWidth = this.active ? 3 : 2;
    ctx.strokeStyle = this.active ? accent : '#4b5e87';
    ctx.stroke();

    // Rotating coil segments
    const segCount = 4;
    for (let i = 0; i < segCount; i++) {
      const a0 = this.pulsePhase * (isAttract ? 1 : -1) + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius - 6, a0, a0 + 0.85);
      ctx.strokeStyle = this.active ? accent : dimAccent;
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }

    // Center polarity emblem (+ or -)
    ctx.font = '800 15px "Orbitron", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.active ? '#ffffff' : '#94a3b8';
    const polText = colorblindLabels ? (isAttract ? 'N+' : 'S−') : (isAttract ? '+' : '−');
    ctx.fillText(polText, this.x, this.y + 1);

    // Hotkey badge [1..9] top-left
    ctx.beginPath();
    ctx.arc(this.x - 20, this.y - 20, 10, 0, Math.PI * 2);
    ctx.fillStyle = isSelected ? '#ffd166' : '#131d3b';
    ctx.fill();
    ctx.strokeStyle = isSelected ? '#fff3b0' : '#475569';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.font = '700 10px "Orbitron", sans-serif';
    ctx.fillStyle = isSelected ? '#0b1024' : '#cbd5e1';
    ctx.fillText(String(this.index + 1), this.x - 20, this.y - 19.5);

    // Strength level pips below generator
    for (let s = 1; s <= 3; s++) {
      const px = this.x + (s - 2) * 9;
      const py = this.y + this.radius + 9;
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fillStyle = s <= this.strengthLevel ? (this.active ? accent : '#7c8db5') : '#1e293b';
      ctx.fill();
    }

    // Beam mode aim handle
    if (this.mode === 'beam') {
      const handle = this.getAimHandlePos();
      ctx.beginPath();
      ctx.moveTo(
        this.x + Math.cos(this.angle) * this.radius,
        this.y + Math.sin(this.angle) * this.radius
      );
      ctx.lineTo(handle.x, handle.y);
      ctx.strokeStyle = isSelected ? '#ffd166' : accent;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(handle.x, handle.y, 9, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? '#ffd166' : '#0f172a';
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();
  }
}

  function renderWall(ctx, wall, accent = '#38bdf8') {
  ctx.save();
  const grad = ctx.createLinearGradient(wall.x, wall.y, wall.x + wall.w, wall.y + wall.h);
  grad.addColorStop(0, '#18264c');
  grad.addColorStop(1, '#0e1733');
  ctx.fillStyle = grad;
  ctx.strokeStyle = wall.color || accent;
  ctx.lineWidth = 1.8;

  ctx.beginPath();
  ctx.roundRect(wall.x, wall.y, wall.w, wall.h, 7);
  ctx.fill();
  ctx.stroke();

  // Subtle circuit accent line inside wall
  if (wall.w > 34 && wall.h > 14) {
    ctx.strokeStyle = 'rgba(148, 197, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(wall.x + 5, wall.y + 5, wall.w - 10, wall.h - 10);
  }
  ctx.restore();
}

  function renderSwitch(ctx, sw, time) {
  ctx.save();
  const active = sw.active;
  const color = active ? '#10b981' : sw.timed ? '#f59e0b' : '#a855f7';

  // Outer pad
  ctx.beginPath();
  ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
  ctx.fillStyle = active ? 'rgba(16, 185, 129, 0.25)' : 'rgba(168, 85, 247, 0.16)';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Timed switch countdown ring
  if (sw.timed && active && sw.duration > 0) {
    const ratio = clamp(sw.remaining / sw.duration, 0, 1);
    ctx.beginPath();
    ctx.arc(
      sw.x,
      sw.y,
      sw.radius + 5,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * ratio
    );
    ctx.strokeStyle = ratio < 0.3 ? '#ef4444' : '#ffd166';
    ctx.lineWidth = 3.2;
    ctx.stroke();
  }

  // Inner core
  ctx.beginPath();
  ctx.arc(sw.x, sw.y, sw.radius * 0.45, 0, Math.PI * 2);
  ctx.fillStyle = active ? '#34d399' : color;
  ctx.fill();

  ctx.font = '700 10px "Orbitron", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(sw.label || 'SW', sw.x, sw.y + sw.radius + 14);
  ctx.restore();
}

  function getGateCurrentRect(gate) {
  const open = gate.openProgress || 0;
  if (open >= 0.95) return null;
  if (gate.orientation === 'horizontal') {
    const w = gate.w * (1 - open);
    return { x: gate.x, y: gate.y, w, h: gate.h };
  }
  const h = gate.h * (1 - open);
  return { x: gate.x, y: gate.y, w: gate.w, h };
}

  function renderGate(ctx, gate, time) {
  ctx.save();
  // Frame pylons
  ctx.fillStyle = '#334155';
  ctx.fillRect(gate.x - 2, gate.y - 2, 6, 6);
  ctx.fillRect(gate.x + gate.w - 4, gate.y + gate.h - 4, 6, 6);

  const rect = getGateCurrentRect(gate);
  if (rect) {
    const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x + rect.w, rect.y + rect.h);
    grad.addColorStop(0, '#f97316');
    grad.addColorStop(0.5, '#fbbf24');
    grad.addColorStop(1, '#ea580c');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, Math.max(4, rect.w), Math.max(4, rect.h), 4);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    // Open ghost indicator
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
    ctx.strokeRect(gate.x, gate.y, gate.w, gate.h);
    ctx.setLineDash([]);
  }

  if (gate.label) {
    ctx.font = '700 10px "Orbitron", sans-serif';
    ctx.fillStyle = gate.isOpen ? '#34d399' : '#fbbf24';
    ctx.textAlign = 'center';
    ctx.fillText(gate.label, gate.x + gate.w / 2, gate.y - 7);
  }
  ctx.restore();
}

  function updateAndGetMovingObstacleRect(obs, time) {
  const t = (Math.sin(time * (obs.speed || 1.4) + (obs.phase || 0)) + 1) * 0.5;
  const x = obs.x1 + (obs.x2 - obs.x1) * t;
  const y = obs.y1 + (obs.y2 - obs.y1) * t;
  obs.currentX = x;
  obs.currentY = y;
  return { x, y, w: obs.w, h: obs.h };
}

  function renderMovingObstacle(ctx, obs) {
  ctx.save();
  // Rail track
  const cx1 = obs.x1 + obs.w / 2;
  const cy1 = obs.y1 + obs.h / 2;
  const cx2 = obs.x2 + obs.w / 2;
  const cy2 = obs.y2 + obs.h / 2;

  ctx.beginPath();
  ctx.moveTo(cx1, cy1);
  ctx.lineTo(cx2, cy2);
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = 'rgba(251, 146, 60, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);

  const x = obs.currentX ?? obs.x1;
  const y = obs.currentY ?? obs.y1;
  const grad = ctx.createLinearGradient(x, y, x + obs.w, y + obs.h);
  grad.addColorStop(0, '#fb923c');
  grad.addColorStop(1, '#db2777');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y, obs.w, obs.h, 6);
  ctx.fill();

  ctx.strokeStyle = '#fed7aa';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

  function renderInterferenceZone(ctx, zone, time) {
  ctx.save();
  const grad = ctx.createRadialGradient(zone.x, zone.y, 8, zone.x, zone.y, zone.radius);
  grad.addColorStop(0, 'rgba(168, 85, 247, 0.32)');
  grad.addColorStop(0.7, 'rgba(109, 40, 217, 0.16)');
  grad.addColorStop(1, 'rgba(109, 40, 217, 0)');

  ctx.beginPath();
  ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(zone.x, zone.y, zone.radius, time * 0.7, time * 0.7 + Math.PI * 1.4);
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
  ctx.setLineDash([8, 6]);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = '700 10px "Orbitron", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e9d5ff';
  ctx.fillText('INTERFERENCE', zone.x, zone.y - 4);
  ctx.fillStyle = '#c084fc';
  ctx.fillText('-65% FLUX', zone.x, zone.y + 10);
  ctx.restore();
}

  function renderRechargeStation(ctx, station, time) {
  ctx.save();
  const ready = (station.cooldown || 0) <= 0;
  const pulse = 1 + 0.08 * Math.sin(time * 5);

  ctx.beginPath();
  ctx.arc(station.x, station.y, station.radius * pulse, 0, Math.PI * 2);
  ctx.fillStyle = ready ? 'rgba(16, 185, 129, 0.25)' : 'rgba(51, 65, 85, 0.28)';
  ctx.fill();
  ctx.strokeStyle = ready ? '#34d399' : '#64748b';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  if (!ready && station.maxCooldown > 0) {
    const ratio = 1 - clamp(station.cooldown / station.maxCooldown, 0, 1);
    ctx.beginPath();
    ctx.arc(
      station.x,
      station.y,
      station.radius + 4,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * ratio
    );
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  ctx.font = '800 12px "Orbitron", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ready ? '#6ee7b7' : '#94a3b8';
  ctx.fillText(`+${station.amount}⚡`, station.x, station.y);
  ctx.restore();
}

  function renderPathwayBooster(ctx, boost, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 229, 255, 0.09)';
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(boost.x, boost.y, boost.w, boost.h, 8);
  ctx.fill();
  ctx.stroke();

  const cx = boost.x + boost.w / 2;
  const cy = boost.y + boost.h / 2;
  const angle = Math.atan2(boost.dirY, boost.dirX);
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  for (let i = -1; i <= 1; i++) {
    const offset = ((time * 40 + i * 24) % 72) - 36;
    ctx.beginPath();
    ctx.moveTo(offset - 7, -9);
    ctx.lineTo(offset + 4, 0);
    ctx.lineTo(offset - 7, 9);
    ctx.strokeStyle = 'rgba(0, 245, 212, 0.65)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
  ctx.restore();
}

  function renderHazard(ctx, hazard, time) {
  ctx.save();
  const r = hazard.radius;
  const grad = ctx.createRadialGradient(hazard.x, hazard.y, 4, hazard.x, hazard.y, r * 1.4);
  grad.addColorStop(0, 'rgba(255, 82, 82, 0.85)');
  grad.addColorStop(0.6, 'rgba(249, 115, 22, 0.35)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.beginPath();
  ctx.arc(hazard.x, hazard.y, r * 1.4, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(hazard.x, hazard.y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#450a0a';
  ctx.fill();
  ctx.strokeStyle = '#ff4d6d';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Spinning hazard blades
  ctx.translate(hazard.x, hazard.y);
  ctx.rotate(time * 2.8);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r - 4, -4);
    ctx.lineTo(r - 4, 4);
    ctx.closePath();
    ctx.fillStyle = '#fb7185';
    ctx.fill();
  }
  ctx.restore();
}

  function renderTargetZone(ctx, target, time, unlocked = true) {
  ctx.save();
  const colorMap = {
    any: '#00f5d4',
    ferrous: '#38bdf8',
    positive: '#ffd166',
    negative: '#ff4ecd',
    master: '#ffd166',
  };
  const color = target.completed ? '#10b981' : unlocked ? colorMap[target.accepts || 'any'] : '#64748b';
  const r = target.radius;

  const glow = ctx.createRadialGradient(target.x, target.y, 6, target.x, target.y, r * 1.5);
  glow.addColorStop(0, unlocked ? color + '66' : 'rgba(100,116,139,0.2)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.beginPath();
  ctx.arc(target.x, target.y, r * 1.5, 0, Math.PI * 2);
  ctx.fillStyle = glow;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(target.x, target.y, r, 0, Math.PI * 2);
  ctx.fillStyle = target.completed ? 'rgba(16, 185, 129, 0.28)' : 'rgba(10, 18, 40, 0.72)';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Rotating portal arcs
  if (!target.completed && unlocked) {
    ctx.beginPath();
    ctx.arc(target.x, target.y, r - 7, time * 2.2, time * 2.2 + Math.PI * 1.2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.font = '800 11px "Orbitron", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  if (target.completed) {
    ctx.fillText('✓', target.x, target.y);
  } else if (!unlocked) {
    ctx.fillText(`#${target.order}`, target.x, target.y);
  } else {
    ctx.fillText(target.label || 'GOAL', target.x, target.y);
  }
  ctx.restore();
}

  function renderEnergyCore(ctx, core, time) {
  if (!core) return;
  ctx.save();
  const r = core.radius;
  const unlocked = core.unlocked;
  const activated = core.activated;

  // Outer aura
  const aura = ctx.createRadialGradient(core.x, core.y, 12, core.x, core.y, r * 2.1);
  if (activated) {
    aura.addColorStop(0, 'rgba(52, 211, 153, 0.9)');
    aura.addColorStop(0.5, 'rgba(255, 209, 102, 0.5)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
  } else if (unlocked) {
    aura.addColorStop(0, 'rgba(255, 209, 102, 0.75)');
    aura.addColorStop(0.6, 'rgba(0, 245, 212, 0.25)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
  } else {
    aura.addColorStop(0, 'rgba(148, 163, 184, 0.25)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
  }

  ctx.beginPath();
  ctx.arc(core.x, core.y, r * 2.1, 0, Math.PI * 2);
  ctx.fillStyle = aura;
  ctx.fill();

  // Rotating outer machinery rings
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    const rot = time * (i === 0 ? 1.2 : -1.7);
    ctx.arc(core.x, core.y, r + 8 + i * 7, rot, rot + Math.PI * 1.45);
    ctx.strokeStyle = activated ? '#34d399' : unlocked ? '#ffd166' : '#475569';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }

  // Core sphere
  ctx.beginPath();
  ctx.arc(core.x, core.y, r, 0, Math.PI * 2);
  ctx.fillStyle = activated ? '#065f46' : unlocked ? '#1e293b' : '#0f172a';
  ctx.fill();
  ctx.strokeStyle = activated ? '#6ee7b7' : unlocked ? '#ffd166' : '#64748b';
  ctx.lineWidth = 3.2;
  ctx.stroke();

  ctx.font = '800 10px "Orbitron", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = activated ? '#ffffff' : unlocked ? '#ffd166' : '#94a3b8';
  ctx.fillText(activated ? 'IGNITED' : unlocked ? 'CORE' : 'LOCKED', core.x, core.y);
  ctx.restore();
}

  function renderPortal(ctx, portal, time) {
    ctx.save();
    const r = portal.radius || 28;
    const color = portal.color || '#38bdf8';

    const glow = ctx.createRadialGradient(portal.x, portal.y, 4, portal.x, portal.y, r * 1.6);
    glow.addColorStop(0, color + '88');
    glow.addColorStop(0.65, color + '22');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.arc(portal.x, portal.y, r * 1.6, 0, Math.PI * 2);
    ctx.fillStyle = glow;
    ctx.fill();

    // Swirling vortex rings
    for (let i = 0; i < 2; i++) {
      const rot = time * (i === 0 ? 2.6 : -3.4);
      ctx.beginPath();
      ctx.arc(portal.x, portal.y, r - i * 7, rot, rot + Math.PI * 1.35);
      ctx.strokeStyle = i === 0 ? color : '#ffffff';
      ctx.lineWidth = i === 0 ? 3 : 1.8;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(portal.x, portal.y, r * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.45 + 0.25 * Math.sin(time * 6);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (portal.label) {
      ctx.font = '700 10px "Orbitron", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e0f2fe';
      ctx.fillText(portal.label, portal.x, portal.y + r + 14);
    }
    ctx.restore();
  }

  function renderPolarityFilter(ctx, filter, time) {
    ctx.save();
    const colorMap = {
      ferrous: '#38bdf8',
      positive: '#ffd166',
      negative: '#ff4ecd',
    };
    const labelMap = {
      ferrous: 'Fe ONLY',
      positive: '+ ONLY',
      negative: '− ONLY',
    };
    const color = colorMap[filter.allow] || '#38bdf8';

    ctx.fillStyle = color + '24';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(filter.x, filter.y, filter.w, filter.h, 6);
    ctx.fill();
    ctx.stroke();

    // Animated scan line
    ctx.strokeStyle = '#ffffff88';
    ctx.lineWidth = 1.4;
    if (filter.h > filter.w) {
      const scanY = filter.y + ((time * 55) % filter.h);
      ctx.beginPath();
      ctx.moveTo(filter.x + 2, scanY);
      ctx.lineTo(filter.x + filter.w - 2, scanY);
      ctx.stroke();
    } else {
      const scanX = filter.x + ((time * 55) % filter.w);
      ctx.beginPath();
      ctx.moveTo(scanX, filter.y + 2);
      ctx.lineTo(scanX, filter.y + filter.h - 2);
      ctx.stroke();
    }

    ctx.font = '800 9px "Orbitron", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.fillText(labelMap[filter.allow] || 'FILTER', filter.x + filter.w / 2, filter.y - 6);
    ctx.restore();
  }

  function renderBumper(ctx, bumper, time) {
    ctx.save();
    const r = bumper.radius || 24;
    const hitGlow = clamp(bumper.hitTimer || 0, 0, 1);
    const color = bumper.color || '#fb923c';

    const aura = ctx.createRadialGradient(bumper.x, bumper.y, 4, bumper.x, bumper.y, r * (1.45 + hitGlow * 0.45));
    aura.addColorStop(0, color + 'aa');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.arc(bumper.x, bumper.y, r * (1.45 + hitGlow * 0.45), 0, Math.PI * 2);
    ctx.fillStyle = aura;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(bumper.x, bumper.y, r, 0, Math.PI * 2);
    ctx.fillStyle = hitGlow > 0.1 ? color : '#1e1b4b';
    ctx.fill();
    ctx.strokeStyle = hitGlow > 0.1 ? '#ffffff' : color;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    const pulseR = r * (0.45 + 0.15 * Math.sin(time * 6));
    ctx.beginPath();
    ctx.arc(bumper.x, bumper.y, pulseR, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = '800 10px "Orbitron", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('⚡', bumper.x, bumper.y + 0.5);
    ctx.restore();
  }

  function renderOrbitObstacle(ctx, orbit, time) {
    ctx.save();
    const pos = getOrbitPosition(orbit, time);
    const r = orbit.radius || 18;

    // Orbit ring guide
    ctx.beginPath();
    ctx.arc(orbit.cx, orbit.cy, orbit.orbitRadius, 0, Math.PI * 2);
    ctx.setLineDash([5, 7]);
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.25)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.setLineDash([]);

    // Satellite body
    const grad = ctx.createRadialGradient(pos.x - 4, pos.y - 4, 2, pos.x, pos.y, r);
    grad.addColorStop(0, '#fed7aa');
    grad.addColorStop(0.5, '#fb923c');
    grad.addColorStop(1, '#9a3412');
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#ffedd5';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  function stepWorldPhysics({
  dt,
  width,
  height,
  orbs,
  generators,
  walls,
  gates,
  movingObstacles,
  switches,
  rechargeStations,
  pathwayBoosters,
  hazards,
  targets,
  energyCore,
  portals = [],
  polarityFilters = [],
  bumpers = [],
  orbitObstacles = [],
  time,
}) {
  const events = [];

  // Update moving obstacles
  const movingRects = movingObstacles.map((obs) => updateAndGetMovingObstacleRect(obs, time));

  // Update switch timers & gate animations
  for (const sw of switches) {
    if (sw.timed && sw.active) {
      sw.remaining -= dt;
      if (sw.remaining <= 0) {
        sw.active = false;
        sw.remaining = 0;
      }
    }
  }

  for (const gate of gates) {
    const linked = switches.filter((s) => gate.switchIds.includes(s.id));
    const shouldOpen = linked.length > 0 && linked.every((s) => s.active);
    if (shouldOpen && !gate.isOpen) {
      gate.isOpen = true;
      events.push({ type: 'gateOpen', gate });
    } else if (!shouldOpen && gate.isOpen) {
      gate.isOpen = false;
    }
    const targetOpen = gate.isOpen ? 1 : 0;
    gate.openProgress = gate.openProgress ?? 0;
    const speed = 3.6;
    if (gate.openProgress < targetOpen) {
      gate.openProgress = Math.min(1, gate.openProgress + speed * dt);
    } else if (gate.openProgress > targetOpen) {
      gate.openProgress = Math.max(0, gate.openProgress - speed * dt);
    }
  }

  // Update recharge cooldowns
  for (const st of rechargeStations) {
    if ((st.cooldown || 0) > 0) {
      st.cooldown = Math.max(0, st.cooldown - dt);
    }
  }

  // Update orb portal cooldowns
  for (const orb of orbs) {
    if ((orb.portalCooldown || 0) > 0) {
      orb.portalCooldown = Math.max(0, orb.portalCooldown - dt);
    }
  }

  for (const b of bumpers) {
    if ((b.hitTimer || 0) > 0) {
      b.hitTimer = Math.max(0, b.hitTimer - dt * 3);
    }
  }

  // Sub-step orb movement & collisions (2 substeps for extra stability)
  const subSteps = 2;
  const subDt = dt / subSteps;

  for (let step = 0; step < subSteps; step++) {
    for (const orb of orbs) {
      orb.update(subDt);
      if (orb.delivered || orb.respawning) continue;

      // Directional pathway boosters
      for (const boost of pathwayBoosters) {
        if (circleIntersectsRect(orb, boost)) {
          const force = boost.force || 420;
          orb.vx += boost.dirX * force * subDt;
          orb.vy += boost.dirY * force * subDt;
        }
      }

      resolveArenaBounds(orb, width, height, 14, 0.38);

      for (const wall of walls) {
        resolveCircleRect(orb, wall, 0.35);
      }

      for (const gate of gates) {
        const gRect = getGateCurrentRect(gate);
        if (gRect) {
          resolveCircleRect(orb, gRect, 0.32);
        }
      }

      for (const mRect of movingRects) {
        resolveCircleRect(orb, mRect, 0.48);
      }

      for (const gen of generators) {
        resolveCircleStaticCircle(orb, gen, gen.radius, 0.42);
      }

      // Polarity Filters: allow matching charge, block others
      for (const pf of polarityFilters) {
        if (pf.allow && orb.charge !== pf.allow && orb.charge !== 'master') {
          if (resolveCircleRect(orb, pf, 0.48)) {
            if (step === 0) {
              events.push({ type: 'filterBlocked', filter: pf, orb });
            }
          }
        }
      }

      // Repulsor Bumpers
      for (const bumper of bumpers) {
        if (resolveBumperBounce(orb, bumper, bumper.impulse || 310)) {
          bumper.hitTimer = 1.0;
          events.push({ type: 'bumperHit', bumper, orb });
        }
      }

      // Orbiting Shield Satellites
      for (const orbit of orbitObstacles) {
        const pos = getOrbitPosition(orbit, time);
        resolveCircleStaticCircle(orb, pos, orbit.radius || 18, 0.55);
      }

      // Locked core acts as a solid shield until unlocked
      if (energyCore && !energyCore.unlocked) {
        resolveCircleStaticCircle(orb, energyCore, energyCore.radius + 4, 0.45);
      }
    }

    // Orb-to-orb collisions
    for (let i = 0; i < orbs.length; i++) {
      if (orbs[i].delivered || orbs[i].respawning) continue;
      for (let j = i + 1; j < orbs.length; j++) {
        if (orbs[j].delivered || orbs[j].respawning) continue;
        resolveOrbPair(orbs[i], orbs[j], 0.65);
      }
    }
  }

  // Zone interactions (once per frame)
  for (const orb of orbs) {
    if (orb.delivered || orb.respawning) continue;

    // Switches
    for (const sw of switches) {
      if (circleIntersectsCircle(orb, sw, sw.radius)) {
        if (!sw.active) {
          sw.active = true;
          if (sw.timed) sw.remaining = sw.duration || 9;
          events.push({ type: 'switchActivated', sw, orb });
        } else if (sw.timed) {
          sw.remaining = sw.duration || 9;
        }
      }
    }

    // Recharge stations
    for (const st of rechargeStations) {
      if ((st.cooldown || 0) <= 0 && circleIntersectsCircle(orb, st, st.radius)) {
        st.cooldown = st.maxCooldown ?? 10;
        events.push({ type: 'recharge', station: st, orb });
      }
    }

    // Plasma hazards
    for (const haz of hazards) {
      if (circleIntersectsCircle(orb, haz, haz.radius - 2)) {
        orb.respawn();
        events.push({ type: 'hazardHit', hazard: haz, orb });
        break;
      }
    }
    if (orb.respawning) continue;

    // Quantum Portals
    if ((orb.portalCooldown || 0) <= 0 && portals.length > 0) {
      for (const portal of portals) {
        if (circleIntersectsCircle(orb, portal, (portal.radius || 28) * 0.72)) {
          const dest = portals.find((p) => p.id === portal.targetId);
          if (dest) {
            const fromX = orb.x;
            const fromY = orb.y;
            orb.x = dest.x;
            orb.y = dest.y;
            orb.trail = [];
            orb.portalCooldown = 0.85;
            events.push({ type: 'portalWarp', from: portal, to: dest, orb, fromX, fromY });
            break;
          }
        }
      }
    }

    // Targets
    for (const target of targets) {
      if (target.completed) continue;
      const unlocked =
        !target.order ||
        targets.every((t) => !t.order || t.order >= target.order || t.completed);
      if (!unlocked) continue;

      const chargeMatch =
        !target.accepts || target.accepts === 'any' || target.accepts === orb.charge;
      if (chargeMatch && circleIntersectsCircle(orb, target, target.radius * 0.72)) {
        target.completed = true;
        orb.delivered = true;
        events.push({ type: 'delivered', target, orb });
        break;
      }
    }

    // Level 4 Final Energy Core
    if (
      !orb.delivered &&
      energyCore &&
      energyCore.unlocked &&
      !energyCore.activated &&
      orb.charge === 'master' &&
      circleIntersectsCircle(orb, energyCore, energyCore.radius * 0.8)
    ) {
      energyCore.activated = true;
      orb.delivered = true;
      events.push({ type: 'coreActivated', core: energyCore, orb });
    }
  }

    return events;
  }

  MF.Objects = {
    ParticleSystem,
    MetalOrb,
    MagneticGenerator,
    renderWall,
    renderSwitch,
    getGateCurrentRect,
    renderGate,
    updateAndGetMovingObstacleRect,
    renderMovingObstacle,
    renderInterferenceZone,
    renderRechargeStation,
    renderPathwayBooster,
    renderHazard,
    renderTargetZone,
    renderEnergyCore,
    renderPortal,
    renderPolarityFilter,
    renderBumper,
    renderOrbitObstacle,
    stepWorldPhysics,
  };
})((window.MF = window.MF || {}));
