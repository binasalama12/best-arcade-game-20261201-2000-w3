// shots.js — deterministic screenshot staging. Every scene is built by playing the game's
// own rules (setRound, damageCell, serveOrb, descend, grantBoon, dropCapsule), never by
// painting a fake frame: the renderer only ever draws the staged state.
import { PADDLE_Y } from './config.js';
import { setRound, serveOrb, damageCell, descend } from './gamecore.js';
import { grantBoon, dropCapsule } from './powers.js';
import { createOrb } from './ball.js';
import { livingCells } from './field.js';

function destroySome(game, count, preferCoresFirst) {
  let cells = livingCells(game.cells);
  if (preferCoresFirst === 'plain') cells = [...cells.filter((c) => !c.core), ...cells.filter((c) => c.core)];
  else if (preferCoresFirst) cells = [...cells.filter((c) => c.core), ...cells.filter((c) => !c.core)];
  let done = 0;
  for (const cell of cells) {
    if (done >= count) break;
    let guard = 0;
    while (cell.alive && guard++ < 5) { damageCell(game, cell); done += cell.alive ? 0 : 1; if (!cell.alive) break; }
    if (!cell.alive) { /* counted */ }
  }
  return done;
}

function placeOrb(game, x, y, vx, vy) {
  const orb = createOrb(x, y, vx, vy);
  game.orbs = [orb];
  return orb;
}

export function stageShot(game, kind) {
  game.screen = 'play';
  game.paused = false;
  if (kind === 'play') {
    // Cover: round 2, about a third of the hive burned away, a x3 chain running, one capsule falling.
    setRound(game, 2);
    destroySome(game, 19, 'plain');
    game.chain = 4; game.multiplier = 3;
    game.paddle.x = 620;
    placeOrb(game, 690, 430, 210, -380);
    dropCapsule(game.powers, 'LANCE', 470, 300);
    game.descentIn = 11;
  } else if (kind === 'risk') {
    // Risk pays: round 3, a x7 chain off 12+ breaks, TWIN ORB with both orbs high, MAGNET on,
    // and a giant core floater still hanging in the air.
    setRound(game, 3);
    const cores = livingCells(game.cells).filter((c) => c.core);
    for (const core of cores.slice(0, 1)) { while (core.alive) damageCell(game, core); }
    destroySome(game, 13, false);
    game.chain = 13; game.multiplier = 7;
    grantBoon(game.powers, 'MAGNET');
    game.paddle.x = 640;
    const a = placeOrb(game, 380, 210, 250, -340);
    const b = createOrb(905, 165, -230, -360);
    game.orbs = [a, b];
    game.floaters.push({ x: 640, y: 330, text: '+2800 CORE!', size: 52, color: '#fff3a6', life: 4 });
    game.descentIn = 8;
  } else if (kind === 'late') {
    // Escalation: round 7, hive almost whole, descended to the lip of the danger line,
    // one life left, descent imminent, three boons burning at once. The three real descents
    // also trigger SMOULDER, so many cells have already flared up a hit point.
    setRound(game, 7);
    for (let i = 0; i < 3; i++) descend(game); // 3 descents: bottom edge sits just above the line, and SMOULDER fires
    game.lives = 1;
    grantBoon(game.powers, 'SPAN');
    grantBoon(game.powers, 'MAGNET');
    grantBoon(game.powers, 'LANCE');
    game.paddle.x = 560;
    placeOrb(game, 585, 470, 240, 360);
    game.descentIn = 2;
    game.chain = 6; game.multiplier = 4;
  } else if (kind === 'over') {
    // A real game over: burn through hives with real damage until the score passes 10,000,
    // then let the final hive land on the danger line with the last life.
    setRound(game, 2);
    let rounds = 0;
    while (game.score < 10200 && rounds < 6) {
      destroySome(game, livingCells(game.cells).length, true);
      if (game.score >= 10200) break;
      setRound(game, game.round + 1);
      rounds++;
    }
    if (game.screen !== 'play') game.screen = 'play';
    // The score loop burned the whole hive down; raise a fresh one so the landing is real.
    setRound(game, game.round + 1);
    game.lives = 1;
    let guard = 0;
    while (game.screen === 'play' && guard++ < 14) descend(game);
    if (game.screen !== 'over') { // fallback: hive pushed down but lives remained — spend them by landing again
      game.lives = 1;
      guard = 0;
      while (game.screen === 'play' && guard++ < 14) descend(game);
    }
  }
}
