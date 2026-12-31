// Stone physics: pebbled-ice friction, late curl, sweeping and collisions.
import { SHEET, launchSpeed } from './config-sheet.js';

export const FRICTION = 8.6;          // units / s^2 on unswept ice
export const CURL_ACCEL = 1.55;       // sideways pull, grows as the stone slows
export const RESTITUTION = 0.93;      // granite-on-granite liveliness

export function makeStone(team, x, y, vx = 0, vy = 0, spin = 1) {
  return { team, x, y, vx, vy, spin, moving: vx !== 0 || vy !== 0, removed: false, delivered: false, id: Math.random() };
}
export function launchStone(team, aimAngle, weight, spin) {
  const speed = launchSpeed(weight);
  const stone = makeStone(team, SHEET.hackX, 0, Math.cos(aimAngle) * speed, Math.sin(aimAngle) * speed, spin);
  stone.delivered = true;
  return stone;
}
export function stoneSpeed(s) { return Math.hypot(s.vx, s.vy); }
export function anyMoving(stones) { return stones.some((s) => !s.removed && stoneSpeed(s) > 0.02); }

// One fixed step. `sweeping` polishes the ice ahead of the delivered stone:
// less friction (it runs farther) and less curl (the line straightens).
export function stepPhysics(stones, dt, sweeping, events = []) {
  for (const s of stones) {
    if (s.removed) continue;
    const speed = stoneSpeed(s);
    if (speed <= 0.02) { s.vx = 0; s.vy = 0; continue; }
    const ux = s.vx / speed, uy = s.vy / speed;
    const isDelivered = s.delivered && s.moving;
    const friction = FRICTION * (sweeping && isDelivered ? 0.76 : 1);
    const curlScale = (sweeping && isDelivered ? 0.35 : 1) * Math.min(1, 14 / (speed + 6));
    // Curl bends toward the spin side, perpendicular to travel.
    const curlX = -uy * s.spin * CURL_ACCEL * curlScale;
    const curlY = ux * s.spin * CURL_ACCEL * curlScale;
    let nvx = s.vx + (curlX - ux * friction) * dt;
    let nvy = s.vy + (curlY - uy * friction) * dt;
    if (nvx * ux + nvy * uy <= 0) { nvx = 0; nvy = 0; }
    s.vx = nvx; s.vy = nvy;
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (Math.abs(s.y) > SHEET.halfWidth + 0.4 || s.x > SHEET.backX + 2.2 || s.x < 1) {
      if (!s.removed) events.push({ type: 'out', stone: s });
      s.removed = true; s.vx = 0; s.vy = 0;
    }
  }
  resolveCollisions(stones, events);
}

export function resolveCollisions(stones, events = []) {
  const r = SHEET.stoneRadius, minDist = r * 2;
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i]; if (a.removed) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j]; if (b.removed) continue;
      let dx = b.x - a.x, dy = b.y - a.y;
      let dist = Math.hypot(dx, dy);
      if (dist >= minDist) continue;
      if (dist < 0.0001) { dx = 1; dy = 0; dist = 1; }
      const nx = dx / dist, ny = dy / dist;
      const overlap = (minDist - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const impulse = (rel * (1 + RESTITUTION)) / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = b.moving = true;
      events.push({ type: 'clack', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: Math.min(1, rel / 22) });
    }
  }
}

// Simulate a shot on clones; used for the aim preview and the AI skip.
export function simulateShot(stones, team, aimAngle, weight, spin, sweepPlan = null) {
  const clones = stones.filter((s) => !s.removed).map((s) => ({ ...s, vx: 0, vy: 0, delivered: false, moving: false }));
  const shot = launchStone(team, aimAngle, weight, spin);
  clones.push(shot);
  const path = [{ x: shot.x, y: shot.y }];
  const dt = 1 / 120;
  for (let step = 0; step < 120 * 9; step++) {
    const sweeping = sweepPlan ? sweepPlan(step * dt, shot) : false;
    stepPhysics(clones, dt, sweeping, []);
    if (step % 10 === 0) path.push({ x: shot.x, y: shot.y });
    if (!anyMoving(clones)) break;
  }
  path.push({ x: shot.x, y: shot.y });
  return { stones: clones, shot, path };
}
export function cloneStones(stones) { return stones.map((s) => ({ ...s })); }
export function restoreStones(target, snapshot) {
  target.length = 0;
  for (const s of snapshot) target.push({ ...s });
}
