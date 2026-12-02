// powers.js — falling boon capsules, their timers, and LANCE bolts.
import { W, PADDLE_Y, SPAN_SECONDS, MAGNET_SECONDS, LANCE_SECONDS, BOON_MAX_ACTIVE } from './config.js';

export function createPowers() {
  return {
    capsules: [], // {x, y, kind, vy}
    bolts: [],    // LANCE bolts {x, y, vy}
    timers: { SPAN: 0, MAGNET: 0, LANCE: 0 }, // seconds left; TWIN is instant, no timer
    lanceCooldown: 0,
  };
}

export function boonActive(powers, kind) {
  if (kind === 'TWIN') return false;
  return powers.timers[kind] > 0;
}
export function activeBoonCount(powers) {
  return ['SPAN', 'MAGNET', 'LANCE'].filter((k) => powers.timers[k] > 0).length;
}

export function dropCapsule(powers, kind, x, y) {
  powers.capsules.push({ x, y, kind, vy: 168 });
}

// Catch check happens in gamecore (it owns score/boon effects); here we only move things.
export function stepPowers(powers, dt) {
  for (const k of Object.keys(powers.timers)) {
    if (powers.timers[k] > 0) powers.timers[k] = Math.max(0, powers.timers[k] - dt);
  }
  for (const cap of powers.capsules) cap.y += cap.vy * dt;
  powers.capsules = powers.capsules.filter((c) => c.y < PADDLE_Y + 70);
  for (const b of powers.bolts) b.y += b.vy * dt;
  powers.bolts = powers.bolts.filter((b) => b.y > 40);
  if (powers.lanceCooldown > 0) powers.lanceCooldown -= dt;
}

// Grant a caught boon. Returns false when the 3-active cap refuses a timed boon.
export function grantBoon(powers, kind) {
  if (kind === 'TWIN') return true; // instant: handled by gamecore splitting the orb
  if (powers.timers[kind] <= 0 && activeBoonCount(powers) >= BOON_MAX_ACTIVE) return false;
  if (kind === 'SPAN') powers.timers.SPAN = SPAN_SECONDS;
  if (kind === 'MAGNET') powers.timers.MAGNET = MAGNET_SECONDS;
  if (kind === 'LANCE') powers.timers.LANCE = LANCE_SECONDS;
  return true;
}

export function maybeFireLance(powers, paddle) {
  if (powers.timers.LANCE > 0 && powers.lanceCooldown <= 0) {
    powers.bolts.push({ x: paddle.x - 22, y: PADDLE_Y - 14, vy: -760 });
    powers.bolts.push({ x: paddle.x + 22, y: PADDLE_Y - 14, vy: -760 });
    powers.lanceCooldown = 0.24;
  }
}
export { W };
