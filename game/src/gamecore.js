// gamecore.js — state machine and rules: score, combo chain, lives, rounds, collisions,
// floaters, descent pressure, boon effects and both ways the siege can end.
import { W, ORB_SPEED, CELL_SCORE, CORE_MULT, COMBO_MAX, DESCENT_SECONDS, START_LIVES, PADDLE_Y, BOON_KINDS } from './config.js';
import { mulberry32, pick } from './random.js';
import { buildFormation, descendFormation, livingCells, HEX_R } from './field.js';
import { createOrb, stepOrb, antiStall } from './ball.js';
import { createPaddle, stepPaddle } from './paddle.js';
import { createPowers, stepPowers, grantBoon, dropCapsule, maybeFireLance, boonActive } from './powers.js';

export function createGame(seed, audio) {
  const game = {
    seed, rng: mulberry32(seed), audio: audio || null,
    screen: 'title', // title | play | over
    paused: false,
    score: 0, hiScore: 0, lives: START_LIVES, round: 1,
    chain: 0, multiplier: 1,
    cells: [], orbs: [], paddle: createPaddle(), powers: createPowers(),
    floaters: [], descentIn: DESCENT_SECONDS, elapsed: 0,
    overCause: '', serveTimer: 0, warnPlayed: false, attract: 0,
  };
  game.cells = buildFormation(game.rng, 1);
  return game;
}

export function orbSpeedForRound(round) { return ORB_SPEED * Math.pow(1.06, round - 1); }

export function setRound(game, round) {
  game.round = round;
  game.cells = buildFormation(game.rng, round);
  game.descentIn = DESCENT_SECONDS;
  game.warnPlayed = false;
}

export function serveOrb(game, angle) {
  const speed = orbSpeedForRound(game.round);
  const a = angle !== undefined ? angle : (game.rng() - 0.5) * 0.9;
  const orb = createOrb(game.paddle.x, PADDLE_Y - 30, Math.sin(a) * speed, -Math.cos(a) * speed);
  game.orbs = [orb];
  return orb;
}

export function startRun(game) {
  game.rng = mulberry32(game.seed);
  game.score = 0; game.lives = START_LIVES; game.chain = 0; game.multiplier = 1;
  game.floaters = []; game.powers = createPowers(); game.elapsed = 0; game.overCause = '';
  setRound(game, 1);
  game.screen = 'play';
  serveOrb(game);
}

function addFloater(game, x, y, text, size, color) {
  game.floaters.push({ x, y, text, size, color, life: 1 });
  // Cap the stack: a fast chain would otherwise smear unreadable score text across the hive.
  while (game.floaters.length > 7) game.floaters.shift();
}

function endGame(game, cause) {
  game.screen = 'over';
  game.overCause = cause;
  game.hiScore = Math.max(game.hiScore, game.score);
  if (game.audio) game.audio.over();
}

// Damage one cell by one hit through the real scoring rules. Returns true when it breaks.
export function damageCell(game, cell, viaBolt) {
  if (!cell.alive) return false;
  cell.hp -= 1;
  cell.flash = 0.12;
  if (cell.hp > 0) { if (game.audio) game.audio.crack(); return false; }
  cell.alive = false;
  game.chain += 1;
  game.multiplier = Math.min(COMBO_MAX, 1 + Math.floor(game.chain / 2));
  const base = CELL_SCORE * (cell.core ? CORE_MULT : 1);
  const gained = base * game.multiplier;
  game.score += gained;
  game.hiScore = Math.max(game.hiScore, game.score);
  if (cell.core) {
    addFloater(game, cell.x, cell.y, '+' + gained + ' CORE!', 44, '#fff3a6');
    if (game.audio) game.audio.core();
  } else {
    addFloater(game, cell.x, cell.y, '+' + gained, cell.smoulder > 0 ? 30 : 24, cell.smoulder > 0 ? '#ffc21f' : '#ffb300');
    if (game.audio) game.audio.shatter();
  }
  // Broken cells sometimes drop a boon capsule.
  if (game.rng() < (cell.core ? 0.65 : 0.11)) {
    dropCapsule(game.powers, pick(game.rng, BOON_KINDS), cell.x, cell.y);
  }
  return true;
}

// One descent step through the real rule; a landing hive costs a life and clears its lowest row.
export function descend(game) {
  const landed = descendFormation(game.cells);
  game.descentIn = DESCENT_SECONDS;
  game.warnPlayed = false;
  if (landed) {
    game.lives -= 1;
    if (game.audio) game.audio.lose();
    const living = livingCells(game.cells);
    if (living.length > 0) {
      const lowest = Math.max(...living.map((c) => c.y));
      for (const c of living) if (c.y === lowest) c.alive = false;
    }
    if (game.lives <= 0) { endGame(game, 'THE HIVE LANDED — THE EMBERS WENT DARK'); return; }
    // Push the survivors back up two steps so play can continue after the penalty.
    for (const c of game.cells) if (c.alive) c.y -= 100;
  }
}

function loseOrb(game) {
  game.lives -= 1;
  game.chain = 0; game.multiplier = 1;
  if (game.audio) game.audio.lose();
  if (game.lives <= 0) { endGame(game, 'THE LAST ORB FELL — THE HIVE STILL BURNS'); return; }
  serveOrb(game);
}

function catchCapsules(game) {
  const p = game.paddle;
  for (const cap of [...game.powers.capsules]) {
    if (cap.y >= PADDLE_Y - 12 && cap.y <= PADDLE_Y + 26 && Math.abs(cap.x - p.x) <= p.w / 2 + 16) {
      game.powers.capsules.splice(game.powers.capsules.indexOf(cap), 1);
      if (cap.kind === 'TWIN') {
        if (game.orbs.length === 1) {
          const o = game.orbs[0];
          const speed = orbSpeedForRound(game.round);
          const twin = createOrb(o.x, o.y, -o.vx, o.vy);
          antiStall(twin, speed);
          game.orbs.push(twin);
        }
        addFloater(game, p.x, PADDLE_Y - 44, 'TWIN ORB!', 30, '#ff3b1f');
      } else if (grantBoon(game.powers, cap.kind)) {
        addFloater(game, p.x, PADDLE_Y - 44, cap.kind + '!', 30, '#2ee6c8');
      }
      if (game.audio) game.audio.boon();
    }
  }
}

function collideOrbCells(game, orb) {
  for (const cell of game.cells) {
    if (!cell.alive) continue;
    const dx = orb.x - cell.x, dy = orb.y - cell.y;
    if (dx * dx + dy * dy <= (HEX_R + orb.r - 4) * (HEX_R + orb.r - 4)) {
      // Bounce away from the cell centre, favouring the dominant axis.
      if (Math.abs(dx) > Math.abs(dy)) orb.vx = dx > 0 ? Math.abs(orb.vx) : -Math.abs(orb.vx);
      else orb.vy = dy > 0 ? Math.abs(orb.vy) : -Math.abs(orb.vy);
      antiStall(orb, orbSpeedForRound(game.round));
      damageCell(game, cell);
      return;
    }
  }
}

function collideBolts(game) {
  for (const bolt of [...game.powers.bolts]) {
    for (const cell of game.cells) {
      if (!cell.alive) continue;
      if (Math.abs(bolt.x - cell.x) <= HEX_R && Math.abs(bolt.y - cell.y) <= HEX_R) {
        game.powers.bolts.splice(game.powers.bolts.indexOf(bolt), 1);
        damageCell(game, cell, true);
        break;
      }
    }
  }
}

export function stepGame(game, dt, input) {
  for (const f of game.floaters) { f.y -= 74 * dt; f.life -= dt * 1.5; }
  game.floaters = game.floaters.filter((f) => f.life > 0);
  for (const c of game.cells) if (c.flash > 0) c.flash -= dt;
  if (game.screen !== 'play' || game.paused) {
    // Attract mode on the title screen: the orb drifts and the paddle tracks it.
    if (game.screen === 'title') {
      game.attract += dt;
      if (game.orbs.length === 0) serveOrb(game, 0.4);
      const o = game.orbs[0];
      if (o) { game.paddle.x += Math.max(-260 * dt, Math.min(260 * dt, o.x - game.paddle.x)); }
    }
    return;
  }
  game.elapsed += dt;
  stepPaddle(game.paddle, dt, input, boonActive(game.powers, 'SPAN'));
  stepPowers(game.powers, dt);
  maybeFireLance(game.powers, game.paddle);
  if (game.powers.timers.LANCE > 0 && game.powers.bolts.length > 0 && game.audio) game.audio.lance();
  catchCapsules(game);
  collideBolts(game);

  const speed = orbSpeedForRound(game.round);
  const magnet = boonActive(game.powers, 'MAGNET');
  let lostLast = false;
  for (const orb of [...game.orbs]) {
    const res = stepOrb(orb, dt, game.paddle, speed, magnet, () => {
      game.chain = 0; game.multiplier = 1;
      if (game.audio) game.audio.bounce();
    });
    if (res === 'lost') {
      game.orbs.splice(game.orbs.indexOf(orb), 1);
      if (game.orbs.length === 0) lostLast = true;
    } else {
      collideOrbCells(game, orb);
    }
  }
  if (lostLast) { loseOrb(game); return; }

  // Descent pressure.
  game.descentIn -= dt;
  if (game.descentIn <= 3 && !game.warnPlayed) { game.warnPlayed = true; if (game.audio) game.audio.warn(); }
  if (game.descentIn <= 0) descend(game);

  // Round cleared: a fresh, denser hive rises.
  if (game.screen === 'play' && livingCells(game.cells).length === 0) {
    game.score += 250 * game.round;
    setRound(game, game.round + 1);
    if (game.orbs.length === 0) serveOrb(game);
  }
}
export { W, PADDLE_Y };
