/**
 * Reliable 2D Collision Detection and Resolution Utilities
 * Handles Circle-vs-AABB, Circle-vs-Circle, zone overlaps, and arena bounds.
 */

(function (MF) {
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function distance(ax, ay, bx, by) {
    return Math.hypot(bx - ax, by - ay);
  }

  function resolveCircleRect(circle, rect, restitution = 0.35) {
  const closestX = clamp(circle.x, rect.x, rect.x + rect.w);
  const closestY = clamp(circle.y, rect.y, rect.y + rect.h);

  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= circle.radius * circle.radius) {
    return false;
  }

  let nx = 0;
  let ny = 0;
  let overlap = 0;

  if (distSq > 1e-6) {
    const dist = Math.sqrt(distSq);
    nx = dx / dist;
    ny = dy / dist;
    overlap = circle.radius - dist;
  } else {
    // Center is inside the rectangle; push out along minimum penetration axis
    const leftPen = circle.x - rect.x;
    const rightPen = rect.x + rect.w - circle.x;
    const topPen = circle.y - rect.y;
    const bottomPen = rect.y + rect.h - circle.y;
    const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

    if (minPen === leftPen) {
      nx = -1;
      ny = 0;
      overlap = leftPen + circle.radius;
    } else if (minPen === rightPen) {
      nx = 1;
      ny = 0;
      overlap = rightPen + circle.radius;
    } else if (minPen === topPen) {
      nx = 0;
      ny = -1;
      overlap = topPen + circle.radius;
    } else {
      nx = 0;
      ny = 1;
      overlap = bottomPen + circle.radius;
    }
  }

  // Separate position
  circle.x += nx * overlap;
  circle.y += ny * overlap;

  // Reflect velocity along normal if moving into the surface
  const vn = circle.vx * nx + circle.vy * ny;
  if (vn < 0) {
    circle.vx -= (1 + restitution) * vn * nx;
    circle.vy -= (1 + restitution) * vn * ny;
  }

  return true;
}

/**
 * Resolves collision between a dynamic circle and a static circle (e.g. generator core).
 */
  function resolveCircleStaticCircle(circle, staticObj, staticRadius, restitution = 0.4) {
  const dx = circle.x - staticObj.x;
  const dy = circle.y - staticObj.y;
  const minDist = circle.radius + staticRadius;
  const distSq = dx * dx + dy * dy;

  if (distSq >= minDist * minDist) {
    return false;
  }

  const dist = Math.sqrt(distSq) || 0.001;
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = minDist - dist;

  circle.x += nx * overlap;
  circle.y += ny * overlap;

  const vn = circle.vx * nx + circle.vy * ny;
  if (vn < 0) {
    circle.vx -= (1 + restitution) * vn * nx;
    circle.vy -= (1 + restitution) * vn * ny;
  }
  return true;
}

/**
 * Resolves elastic collision between two dynamic metal orbs.
 */
  function resolveOrbPair(a, b, restitution = 0.65) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const minDist = a.radius + b.radius;
  const distSq = dx * dx + dy * dy;

  if (distSq >= minDist * minDist || distSq < 1e-8) {
    return false;
  }

  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = (minDist - dist) * 0.5;

  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;

  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const velAlongNormal = rvx * nx + rvy * ny;

  if (velAlongNormal > 0) return true;

  const j = (-(1 + restitution) * velAlongNormal) / 2;
  a.vx -= j * nx;
  a.vy -= j * ny;
  b.vx += j * nx;
  b.vy += j * ny;
  return true;
}

/**
 * Keeps circle inside arena boundaries [padding .. width - padding, padding .. height - padding].
 */
  function resolveArenaBounds(circle, width, height, padding = 16, restitution = 0.35) {
  let hit = false;
  const minX = padding + circle.radius;
  const maxX = width - padding - circle.radius;
  const minY = padding + circle.radius;
  const maxY = height - padding - circle.radius;

  if (circle.x < minX) {
    circle.x = minX;
    if (circle.vx < 0) circle.vx = -circle.vx * restitution;
    hit = true;
  } else if (circle.x > maxX) {
    circle.x = maxX;
    if (circle.vx > 0) circle.vx = -circle.vx * restitution;
    hit = true;
  }

  if (circle.y < minY) {
    circle.y = minY;
    if (circle.vy < 0) circle.vy = -circle.vy * restitution;
    hit = true;
  } else if (circle.y > maxY) {
    circle.y = maxY;
    if (circle.vy > 0) circle.vy = -circle.vy * restitution;
    hit = true;
  }

  return hit;
}

  function circleIntersectsRect(circle, rect) {
  const closestX = clamp(circle.x, rect.x, rect.x + rect.w);
  const closestY = clamp(circle.y, rect.y, rect.y + rect.h);
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  return dx * dx + dy * dy <= circle.radius * circle.radius;
}

  function circleIntersectsCircle(a, b, bRadius) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const r = a.radius + bRadius;
    return dx * dx + dy * dy <= r * r;
  }

  function resolveBumperBounce(circle, bumper, impulse = 310) {
    const dx = circle.x - bumper.x;
    const dy = circle.y - bumper.y;
    const minDist = circle.radius + (bumper.radius || 24);
    const distSq = dx * dx + dy * dy;

    if (distSq >= minDist * minDist) return false;

    const dist = Math.sqrt(distSq) || 0.001;
    const nx = dx / dist;
    const ny = dy / dist;
    const overlap = minDist - dist;

    circle.x += nx * (overlap + 2);
    circle.y += ny * (overlap + 2);

    const outSpeed = Math.max(impulse, Math.hypot(circle.vx, circle.vy) * 1.15);
    circle.vx = nx * clamp(outSpeed, impulse, 320);
    circle.vy = ny * clamp(outSpeed, impulse, 320);
    return true;
  }

  function getOrbitPosition(orbit, time) {
    const angle = (orbit.startAngle || 0) + time * (orbit.angularSpeed || 1.4);
    return {
      x: orbit.cx + Math.cos(angle) * orbit.orbitRadius,
      y: orbit.cy + Math.sin(angle) * orbit.orbitRadius,
      angle,
    };
  }

  MF.Collision = {
    clamp,
    distance,
    resolveCircleRect,
    resolveCircleStaticCircle,
    resolveOrbPair,
    resolveArenaBounds,
    circleIntersectsRect,
    circleIntersectsCircle,
    resolveBumperBounce,
    getOrbitPosition,
  };
})((window.MF = window.MF || {}));
