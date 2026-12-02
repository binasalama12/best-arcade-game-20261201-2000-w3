// ball.js — orb physics: motion, wall/paddle bounces, magnet curve, anti-stall, trail.
import { W, TOP_BAR, ORB_R, PADDLE_Y } from './config.js';

export function createOrb(x, y, vx, vy) {
  return { x, y, vx, vy, r: ORB_R, alive: true, trail: [], stuck: 0 };
}

export function orbSpeed(orb) { return Math.hypot(orb.vx, orb.vy); }

export function setOrbSpeed(orb, speed) {
  const s = orbSpeed(orb) || 1;
  orb.vx = (orb.vx / s) * speed;
  orb.vy = (orb.vy / s) * speed;
}

// Keep the orb honest: never near-horizontal, never near-vertical, always at full speed.
export function antiStall(orb, speed) {
  setOrbSpeed(orb, speed);
  const minVy = speed * 0.34;
  if (Math.abs(orb.vy) < minVy) {
    orb.vy = (orb.vy < 0 ? -1 : 1) * minVy;
    orb.vx = Math.sign(orb.vx || 1) * Math.sqrt(Math.max(speed * speed - orb.vy * orb.vy, 1));
  }
  const maxVy = speed * 0.94;
  if (Math.abs(orb.vy) > maxVy) {
    orb.vy = Math.sign(orb.vy) * maxVy;
    orb.vx = Math.sign(orb.vx || 1) * Math.sqrt(Math.max(speed * speed - orb.vy * orb.vy, 1));
  }
}

// Step one orb. Returns 'lost' when it falls past the paddle line, else null.
// onPaddle(orb) is called on a paddle bounce so the core can reset the combo chain.
export function stepOrb(orb, dt, paddle, speed, magnetOn, onPaddle) {
  // MAGNET: the orb curves gently toward the paddle's centre while it falls.
  if (magnetOn && orb.vy > 0) {
    const pull = (paddle.x - orb.x) * 3.2 * dt;
    orb.vx += pull * speed * 0.14;
    antiStall(orb, speed);
  }
  orb.x += orb.vx * dt;
  orb.y += orb.vy * dt;
  orb.trail.push({ x: orb.x, y: orb.y });
  if (orb.trail.length > 9) orb.trail.shift();
  if (orb.x < orb.r) { orb.x = orb.r; orb.vx = Math.abs(orb.vx); }
  if (orb.x > W - orb.r) { orb.x = W - orb.r; orb.vx = -Math.abs(orb.vx); }
  if (orb.y < TOP_BAR + orb.r) { orb.y = TOP_BAR + orb.r; orb.vy = Math.abs(orb.vy); }
  // Paddle bounce: the hit point across the keel sets the rebound angle.
  if (orb.vy > 0 && orb.y + orb.r >= PADDLE_Y && orb.y - orb.r <= PADDLE_Y + 22 &&
      Math.abs(orb.x - paddle.x) <= paddle.w / 2 + orb.r) {
    const t = Math.max(-1, Math.min(1, (orb.x - paddle.x) / (paddle.w / 2)));
    const ang = t * 1.05; // up to ~60 degrees off vertical
    orb.vx = Math.sin(ang) * speed;
    orb.vy = -Math.cos(ang) * speed;
    orb.y = PADDLE_Y - orb.r - 1;
    if (onPaddle) onPaddle(orb);
  }
  if (orb.y - orb.r > PADDLE_Y + 60) return 'lost';
  return null;
}
