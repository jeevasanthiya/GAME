/**
 * Magnetic Field Simulation Engine for G0407 - Magnetic Field
 * Calculates deterministic, smooth magnetic forces, interference damping,
 * energy consumption, and renders animated magnetic field lines & polarity indicators.
 */
(function (MF) {
  const { clamp } = MF.Collision;

  const STRENGTH_MULTIPLIERS = {
    1: 0.68,
    2: 1.0,
    3: 1.42,
  };

  const STRENGTH_ENERGY_COST = {
    1: 0.7,
    2: 1.0,
    3: 1.45,
  };

  class MagneticSystem {
  constructor() {
    this.time = 0;
  }

  update(dt, generators, orbs, interferenceZones, levelState) {
    this.time += dt;

    // 1. Drain energy for active generators
    let totalDrainRate = 0;
    let activeCount = 0;

    for (const gen of generators) {
      gen.pulsePhase = (gen.pulsePhase || 0) + dt * (gen.active ? 2.6 * gen.strengthLevel : 0.7);
      if (!gen.active) continue;

      activeCount += 1;
      const mult = STRENGTH_ENERGY_COST[gen.strengthLevel] || 1.0;
      const modeMult = gen.mode === 'beam' ? 0.9 : 1.0;
      totalDrainRate += (levelState.energyDrainPerGen || 3.2) * mult * modeMult;
    }

    if (activeCount > 0 && levelState.energy > 0) {
      levelState.energy = Math.max(0, levelState.energy - totalDrainRate * dt);
      if (levelState.energy <= 0) {
        // Auto-shutoff when magnetic energy is depleted
        for (const gen of generators) {
          gen.active = false;
        }
        levelState.onEnergyDepleted?.();
      }
    }

    // 2. Compute net magnetic force on each active orb
    for (const orb of orbs) {
      if (orb.delivered || orb.respawning) {
        orb.netForceX = 0;
        orb.netForceY = 0;
        continue;
      }

      const res = this.computeNetForceAt(
        orb.x,
        orb.y,
        orb.charge,
        generators,
        interferenceZones
      );
      orb.inInterference = res.inInterference;
      orb.netForceX = res.fx;
      orb.netForceY = res.fy;
      orb.vx += res.fx * dt;
      orb.vy += res.fy * dt;
    }
  }

  computeNetForceAt(px, py, charge, generators, interferenceZones) {
    let fx = 0;
    let fy = 0;
    let interferenceFactor = 1.0;
    let inInterference = false;

    for (const zone of interferenceZones) {
      const dx = px - zone.x;
      const dy = py - zone.y;
      if (dx * dx + dy * dy <= zone.radius * zone.radius) {
        interferenceFactor = Math.min(interferenceFactor, zone.dampening ?? 0.35);
        inInterference = true;
      }
    }

    const dummyOrb = { charge };

    for (const gen of generators) {
      if (!gen.active) continue;

      const dx = gen.x - px;
      const dy = gen.y - py;
      const dist = Math.hypot(dx, dy);
      const effRange = this.getEffectiveRange(gen);

      if (dist > effRange || dist < 1) continue;

      const effectiveSign = this.getEffectivePolaritySign(gen, dummyOrb);
      const strengthMult = STRENGTH_MULTIPLIERS[gen.strengthLevel] || 1.0;
      const normDist = clamp(dist / effRange, 0, 1);
      const falloff = Math.pow(1 - normDist, 0.85) * 0.78 + 0.22;

      const ux = dx / dist;
      const uy = dy / dist;

      if (gen.mode === 'beam') {
        const ox = -ux;
        const oy = -uy;
        const bx = Math.cos(gen.angle);
        const by = Math.sin(gen.angle);
        const dot = clamp(ox * bx + oy * by, -1, 1);
        const angleDiff = Math.acos(dot);
        const halfCone = (gen.coneDeg || 50) * (Math.PI / 180);

        if (angleDiff <= halfCone) {
          const coneFactor = 1 - 0.35 * (angleDiff / halfCone);
          const mag = 720 * strengthMult * falloff * coneFactor;

          if (effectiveSign > 0) {
            fx += ux * mag;
            fy += uy * mag;
          } else {
            const perpDist = ox * -by + oy * bx;
            const centerGain = clamp(-perpDist * 2.2, -180, 180);
            fx += bx * mag + -by * centerGain;
            fy += by * mag + bx * centerGain;
          }
        } else if (dist < 95) {
          const mag = 160 * strengthMult * (1 - dist / 95);
          fx += ux * mag * effectiveSign;
          fy += uy * mag * effectiveSign;
        }
      } else {
        const mag = 640 * strengthMult * falloff;
        fx += ux * mag * effectiveSign;
        fy += uy * mag * effectiveSign;
      }
    }

    return {
      fx: fx * interferenceFactor,
      fy: fy * interferenceFactor,
      inInterference,
    };
  }

  renderTrajectoryPreview(ctx, orbs, generators, interferenceZones) {
    const stepDt = 0.06;
    const steps = 12;
    const damping = Math.exp(-1.55 * stepDt);

    for (const orb of orbs) {
      if (orb.delivered || orb.respawning) continue;
      const forceMag = Math.hypot(orb.netForceX, orb.netForceY);
      const speedMag = Math.hypot(orb.vx, orb.vy);
      if (forceMag < 18 && speedMag < 18) continue;

      let sx = orb.x;
      let sy = orb.y;
      let svx = orb.vx;
      let svy = orb.vy;

      ctx.save();
      for (let i = 0; i < steps; i++) {
        const res = this.computeNetForceAt(sx, sy, orb.charge, generators, interferenceZones);
        svx = (svx + res.fx * stepDt) * damping;
        svy = (svy + res.fy * stepDt) * damping;
        const spd = Math.hypot(svx, svy);
        if (spd > 290) {
          svx *= 290 / spd;
          svy *= 290 / spd;
        }
        sx += svx * stepDt;
        sy += svy * stepDt;

        const alpha = (1 - i / steps) * 0.55;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.4 - (i / steps) * 1.1, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 245, 212, ${alpha.toFixed(2)})`;
        ctx.fill();
      }
      ctx.restore();
    }
  }

  getEffectivePolaritySign(gen, orb) {
    // Ferrous & Negative cores follow generator polarity directly (+ attracts, - repels)
    // Positive cores react oppositely (+ repels, - attracts)
    if (orb.charge === 'positive') {
      return -gen.polarity;
    }
    return gen.polarity;
  }

  getEffectiveRange(gen) {
    const base = gen.range || 340;
    const rangeScale = 0.85 + (gen.strengthLevel - 1) * 0.14;
    const modeScale = gen.mode === 'beam' ? 1.24 : 1.0;
    return base * rangeScale * modeScale;
  }

  renderFields(ctx, generators, selectedGeneratorId, showFieldLines = true) {
    for (const gen of generators) {
      const isSelected = gen.id === selectedGeneratorId;
      const effRange = this.getEffectiveRange(gen);
      const isAttract = gen.polarity > 0;

      const primary = isAttract ? '#00e5ff' : '#ff3ca6';
      const secondary = isAttract ? '#4d7cff' : '#ff8a3d';

      ctx.save();

      // Inactive range indicator (subtle dashed guide if selected or faint ring)
      if (!gen.active) {
        ctx.beginPath();
        ctx.arc(gen.x, gen.y, effRange * 0.72, 0, Math.PI * 2);
        ctx.setLineDash([6, 8]);
        ctx.strokeStyle = isSelected ? 'rgba(180, 225, 255, 0.35)' : 'rgba(130, 160, 210, 0.12)';
        ctx.lineWidth = isSelected ? 1.8 : 1;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        continue;
      }

      if (gen.mode === 'beam') {
        const halfCone = ((gen.coneDeg || 50) * Math.PI) / 180;
        const startA = gen.angle - halfCone;
        const endA = gen.angle + halfCone;

        // Beam cone gradient
        const grad = ctx.createRadialGradient(gen.x, gen.y, 18, gen.x, gen.y, effRange);
        grad.addColorStop(0, isAttract ? 'rgba(0, 229, 255, 0.32)' : 'rgba(255, 60, 166, 0.32)');
        grad.addColorStop(0.6, isAttract ? 'rgba(77, 124, 255, 0.12)' : 'rgba(255, 138, 61, 0.12)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.beginPath();
        ctx.moveTo(gen.x, gen.y);
        ctx.arc(gen.x, gen.y, effRange, startA, endA);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // Cone edges
        ctx.beginPath();
        ctx.moveTo(gen.x, gen.y);
        ctx.lineTo(gen.x + Math.cos(startA) * effRange, gen.y + Math.sin(startA) * effRange);
        ctx.moveTo(gen.x, gen.y);
        ctx.lineTo(gen.x + Math.cos(endA) * effRange, gen.y + Math.sin(endA) * effRange);
        ctx.strokeStyle = isAttract ? 'rgba(0, 229, 255, 0.45)' : 'rgba(255, 60, 166, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Animated directional waves inside beam
        if (showFieldLines) {
          const waveCount = 4;
          for (let i = 0; i < waveCount; i++) {
            const rawPhase = ((this.time * (isAttract ? -0.9 : 0.9) + i / waveCount) % 1 + 1) % 1;
            const r = 36 + rawPhase * (effRange - 44);
            const alpha = (1 - Math.abs(rawPhase - 0.5) * 1.6) * 0.55;
            if (alpha <= 0) continue;

            ctx.beginPath();
            ctx.arc(gen.x, gen.y, r, startA + 0.08, endA - 0.08);
            ctx.strokeStyle = isAttract
              ? `rgba(0, 229, 255, ${alpha.toFixed(2)})`
              : `rgba(255, 92, 184, ${alpha.toFixed(2)})`;
            ctx.lineWidth = 2.2;
            ctx.stroke();
          }
        }
      } else {
        // Omni radial field glow
        const grad = ctx.createRadialGradient(gen.x, gen.y, 16, gen.x, gen.y, effRange);
        grad.addColorStop(0, isAttract ? 'rgba(0, 229, 255, 0.28)' : 'rgba(255, 60, 166, 0.28)');
        grad.addColorStop(0.55, isAttract ? 'rgba(77, 124, 255, 0.09)' : 'rgba(255, 138, 61, 0.09)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.beginPath();
        ctx.arc(gen.x, gen.y, effRange, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        // Outer dashed boundary
        ctx.beginPath();
        ctx.arc(gen.x, gen.y, effRange, 0, Math.PI * 2);
        ctx.setLineDash([7, 9]);
        ctx.strokeStyle = isAttract ? 'rgba(0, 229, 255, 0.35)' : 'rgba(255, 60, 166, 0.35)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated concentric magnetic flux waves
        if (showFieldLines) {
          const ringCount = 3 + gen.strengthLevel;
          for (let i = 0; i < ringCount; i++) {
            const rawPhase = ((this.time * (isAttract ? -0.7 : 0.7) + i / ringCount) % 1 + 1) % 1;
            const r = 34 + rawPhase * (effRange - 42);
            const alpha = (1 - rawPhase) * 0.42;
            ctx.beginPath();
            ctx.arc(gen.x, gen.y, r, 0, Math.PI * 2);
            ctx.strokeStyle = isAttract
              ? `rgba(0, 229, 255, ${alpha.toFixed(2)})`
              : `rgba(255, 78, 175, ${alpha.toFixed(2)})`;
            ctx.lineWidth = 1.8;
            ctx.stroke();
          }

          // Directional flux spokes
          const spokeCount = 8;
          for (let s = 0; s < spokeCount; s++) {
            const angle = (s / spokeCount) * Math.PI * 2 + this.time * (isAttract ? 0.25 : -0.25);
            const r1 = 38;
            const r2 = effRange * 0.78;
            const sg = ctx.createLinearGradient(
              gen.x + Math.cos(angle) * r1,
              gen.y + Math.sin(angle) * r1,
              gen.x + Math.cos(angle) * r2,
              gen.y + Math.sin(angle) * r2
            );
            sg.addColorStop(0, primary + '66');
            sg.addColorStop(1, secondary + '00');
            ctx.beginPath();
            ctx.moveTo(gen.x + Math.cos(angle) * r1, gen.y + Math.sin(angle) * r1);
            ctx.lineTo(gen.x + Math.cos(angle) * r2, gen.y + Math.sin(angle) * r2);
            ctx.strokeStyle = sg;
            ctx.lineWidth = 1.3;
            ctx.stroke();
          }
        }
      }

      ctx.restore();
    }
  }
  }

  MF.MagneticSystem = MagneticSystem;
  MF.STRENGTH_MULTIPLIERS = STRENGTH_MULTIPLIERS;
  MF.STRENGTH_ENERGY_COST = STRENGTH_ENERGY_COST;
})((window.MF = window.MF || {}));
