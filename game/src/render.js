// render.js — all canvas drawing: smoky charcoal field, hex hive, orb, keel, capsules,
// floaters, the full HUD, and the title / game-over screens. Vector sprites only.
import { W, H, TOP_BAR, PADDLE_Y, PADDLE_H, DANGER_Y, PALETTE, BOON_LETTER, BOON_COLOR } from './config.js';
import { hexPoints, HEX_R } from './field.js';

function pad6(n) { return String(Math.max(0, Math.floor(n))).padStart(6, '0'); }

function hexPath(ctx, x, y, r) {
  const pts = hexPoints(x, y, r);
  ctx.beginPath();
  pts.forEach(([px, py], i) => { if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
  ctx.closePath();
}

function cellColor(cell) {
  if (cell.core) return PALETTE.core;
  if (cell.hp >= 3) return PALETTE.ember3;
  if (cell.hp === 2) return PALETTE.ember2;
  return PALETTE.ember1;
}

function drawBackground(ctx, game) {
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, W, H);
  // Drifting smoke bands, deterministic from elapsed time only.
  ctx.fillStyle = PALETTE.smoke;
  for (let i = 0; i < 5; i++) {
    const y = 120 + i * 118 + Math.sin(game.elapsed * 0.24 + i * 1.7) * 9;
    ctx.globalAlpha = 0.16;
    ctx.fillRect(0, y, W, 34);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#3a2a1c';
  ctx.lineWidth = 2;
  ctx.strokeRect(5, TOP_BAR + 5, W - 10, H - TOP_BAR - 12);
}

function drawDangerLine(ctx, game) {
  const urgent = game.descentIn <= 3 && game.screen === 'play';
  ctx.save();
  ctx.strokeStyle = urgent ? '#ff2e2e' : 'rgba(255,46,46,0.65)';
  ctx.lineWidth = urgent ? 3 : 2;
  ctx.setLineDash([16, 12]);
  ctx.beginPath(); ctx.moveTo(10, DANGER_Y); ctx.lineTo(W - 10, DANGER_Y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = urgent ? '#ff2e2e' : 'rgba(255,120,120,0.9)';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('DANGER — HIVE LANDING LINE', 16, DANGER_Y - 8);
  ctx.restore();
}

function drawCells(ctx, game) {
  for (const cell of game.cells) {
    if (!cell.alive) continue;
    const glow = 10 + cell.smoulder * 9 + (cell.core ? 14 : 0);
    ctx.save();
    ctx.shadowColor = cellColor(cell);
    ctx.shadowBlur = glow;
    ctx.fillStyle = cell.flash > 0 ? '#ffffff' : cellColor(cell);
    hexPath(ctx, cell.x, cell.y, HEX_R - 3);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = cell.core ? PALETTE.coreEdge : 'rgba(0,0,0,0.45)';
    ctx.lineWidth = cell.core ? 3 : 2;
    ctx.stroke();
    // Inner ember heart, brighter the more the cell has smouldered.
    ctx.fillStyle = cell.smoulder > 0 ? '#fff7cc' : 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(cell.x, cell.y, 4 + cell.smoulder * 2.5, 0, Math.PI * 2);
    ctx.fill();
    if (cell.core) {
      ctx.fillStyle = '#7a3c00';
      ctx.font = 'bold 17px monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('×10', cell.x, cell.y - 13);
    } else if (cell.hp > 1) {
      ctx.fillStyle = 'rgba(40,8,0,0.85)';
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(cell.hp), cell.x, cell.y + 14);
    }
    ctx.restore();
  }
}

function drawOrb(ctx, orb) {
  ctx.save();
  for (let i = 0; i < orb.trail.length; i++) {
    const t = orb.trail[i];
    ctx.globalAlpha = (i / orb.trail.length) * 0.3;
    ctx.fillStyle = PALETTE.orbHot;
    ctx.beginPath(); ctx.arc(t.x, t.y, orb.r * 0.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.shadowColor = PALETTE.orbHot;
  ctx.shadowBlur = 22;
  ctx.fillStyle = PALETTE.orb;
  ctx.beginPath(); ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.orbHot;
  ctx.beginPath(); ctx.arc(orb.x, orb.y, orb.r * 0.45, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPaddle(ctx, game) {
  const p = game.paddle;
  ctx.save();
  ctx.shadowColor = PALETTE.keelEdge;
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#2b1d12';
  ctx.fillRect(p.x - p.w / 2, PADDLE_Y, p.w, PADDLE_H);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = PALETTE.keelEdge;
  ctx.lineWidth = 3;
  ctx.strokeRect(p.x - p.w / 2, PADDLE_Y, p.w, PADDLE_H);
  ctx.fillStyle = PALETTE.keel;
  ctx.fillRect(p.x - p.w / 2 + 5, PADDLE_Y + 4, p.w - 10, 3);
  ctx.restore();
}

function drawCapsulesAndBolts(ctx, game) {
  for (const cap of game.powers.capsules) {
    ctx.save();
    ctx.shadowColor = BOON_COLOR[cap.kind];
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#160d06';
    ctx.beginPath(); ctx.arc(cap.x, cap.y, 17, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = BOON_COLOR[cap.kind];
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cap.x, cap.y, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = BOON_COLOR[cap.kind];
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(BOON_LETTER[cap.kind], cap.x, cap.y + 1);
    ctx.restore();
  }
  ctx.fillStyle = PALETTE.ember3;
  for (const b of game.powers.bolts) ctx.fillRect(b.x - 3, b.y - 16, 6, 20);
}

function drawFloaters(ctx, game) {
  for (const f of game.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.font = 'bold ' + f.size + 'px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = f.color; ctx.shadowBlur = 12;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

function drawHUD(ctx, game) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, TOP_BAR);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 27px monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('SCORE ' + pad6(game.score), 18, TOP_BAR / 2);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.teal;
  ctx.font = 'bold 31px monospace';
  ctx.fillText('ROUND ' + game.round, W / 2, TOP_BAR / 2);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 27px monospace';
  ctx.fillText('HI-SCORE ' + pad6(Math.max(game.hiScore, game.score)), W - 18, TOP_BAR / 2);
  // Combo, large under the top bar on the right.
  if (game.multiplier >= 2 && game.screen === 'play') {
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.amber;
    ctx.font = 'bold 44px monospace';
    ctx.shadowColor = PALETTE.amber; ctx.shadowBlur = 14;
    ctx.fillText('×' + game.multiplier + ' COMBO', W - 22, 92);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 19px monospace';
    ctx.fillText(game.chain + ' chained', W - 22, 122);
  }
  // Bottom strip: lives left, boon timers centre, descent countdown right.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 21px monospace';
  ctx.fillText('LIVES', 18, H - 22);
  for (let i = 0; i < game.lives; i++) {
    ctx.save();
    ctx.fillStyle = PALETTE.ember2;
    ctx.shadowColor = PALETTE.ember2; ctx.shadowBlur = 8;
    hexPath(ctx, 108 + i * 36, H - 22, 13);
    ctx.fill();
    ctx.restore();
  }
  const active = Object.entries(game.powers.timers).filter(([, v]) => v > 0);
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px monospace';
  active.forEach(([kind, left], i) => {
    ctx.fillStyle = BOON_COLOR[kind];
    ctx.fillText(kind + ' ' + Math.ceil(left) + 's', W / 2 + (i - (active.length - 1) / 2) * 170, H - 22);
  });
  ctx.textAlign = 'right';
  const urgent = game.descentIn <= 3 && game.screen === 'play';
  ctx.fillStyle = urgent ? PALETTE.red : PALETTE.text;
  ctx.font = 'bold 22px monospace';
  if (urgent) { ctx.shadowColor = PALETTE.red; ctx.shadowBlur = 12; }
  ctx.fillText('NEXT DESCENT ' + Math.max(0, Math.ceil(game.descentIn)) + 's', W - 18, H - 22);
  ctx.shadowBlur = 0;
}

function drawTitle(ctx, game) {
  drawCells(ctx, game);
  ctx.fillStyle = 'rgba(5,3,2,0.55)';
  ctx.fillRect(0, TOP_BAR, W, H - TOP_BAR);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ember2;
  ctx.font = 'bold 76px monospace';
  ctx.shadowColor = PALETTE.ember1; ctx.shadowBlur = 30;
  ctx.fillText('EMBERHIVE', W / 2, 300);
  ctx.fillStyle = PALETTE.ember3;
  ctx.fillText('SIEGE', W / 2, 382);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 24px monospace';
  ctx.fillText('Burn the hex hive down fast — cells that survive 3 descents SMOULDER tougher.', W / 2, 448);
  ctx.font = 'bold 28px monospace';
  ctx.fillStyle = PALETTE.teal;
  ctx.fillText('CLICK OR PRESS ENTER', W / 2, 520);
}

function drawOver(ctx, game) {
  ctx.fillStyle = 'rgba(5,3,2,0.78)';
  ctx.fillRect(0, TOP_BAR, W, H - TOP_BAR);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.red;
  ctx.font = 'bold 84px monospace';
  ctx.shadowColor = PALETTE.red; ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', W / 2, 218);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 25px monospace';
  ctx.fillText(game.overCause || 'THE HIVE STILL BURNS', W / 2, 276);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = 'bold 64px monospace';
  ctx.fillText('FINAL SCORE ' + pad6(game.score), W / 2, 368);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 30px monospace';
  ctx.fillText('ROUND REACHED ' + game.round, W / 2, 436);
  ctx.fillText('HI-SCORE ' + pad6(Math.max(game.hiScore, game.score)), W / 2, 482);
  ctx.fillStyle = PALETTE.teal;
  ctx.font = 'bold 27px monospace';
  ctx.fillText('PRESS ENTER OR R TO PLAY AGAIN', W / 2, 556);
}

export function render(ctx, game) {
  drawBackground(ctx, game);
  drawDangerLine(ctx, game);
  drawCells(ctx, game);
  drawCapsulesAndBolts(ctx, game);
  for (const orb of game.orbs) drawOrb(ctx, orb);
  drawPaddle(ctx, game);
  drawFloaters(ctx, game);
  if (game.screen === 'title') drawTitle(ctx, game);
  if (game.screen === 'over') drawOver(ctx, game);
  if (game.paused && game.screen === 'play') {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, TOP_BAR, W, H - TOP_BAR);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 54px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', W / 2, H / 2);
  }
  drawHUD(ctx, game);
}
