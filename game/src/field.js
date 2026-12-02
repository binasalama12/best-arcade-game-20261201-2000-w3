// field.js — the ember hive: hexagon formation per round, HP, cores, descent, SMOULDER.
import { W, TOP_BAR, DESCENT_STEP, DANGER_Y } from './config.js';

export const HEX_R = 31;
export const HEX_DX = 57;
export const HEX_DY = 50;
export const HIVE_TOP = TOP_BAR + 44;

export function hexPoints(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

// Build one round's hive. Later rounds sit tighter, carry more HP-3 cells and burn faster.
export function buildFormation(rng, round) {
  const rows = Math.min(5 + Math.floor((round - 1) / 2), 7);
  const hp3Chance = Math.min(0.06 + round * 0.035, 0.34);
  const hp2Chance = Math.min(0.22 + round * 0.03, 0.45);
  const cells = [];
  for (let r = 0; r < rows; r++) {
    const cols = r % 2 === 0 ? 11 : 10;
    const rowWidth = (cols - 1) * HEX_DX;
    const x0 = (W - rowWidth) / 2;
    for (let c = 0; c < cols; c++) {
      const roll = rng();
      let hp = 1;
      if (roll < hp3Chance) hp = 3; else if (roll < hp3Chance + hp2Chance) hp = 2;
      cells.push({
        x: x0 + c * HEX_DX, y: HIVE_TOP + r * HEX_DY, row: r, col: c,
        hp, maxHp: hp, core: false, alive: true,
        descents: 0, // descents survived unbroken — feeds SMOULDER
        smoulder: 0, // times this cell has smouldered up a hit point
        flash: 0,
      });
    }
  }
  // A small share of living cells are glowing cores worth ten times a plain cell.
  const plain = cells.filter((c) => c.hp === 1);
  const coreCount = Math.max(2, Math.round(cells.length * 0.07));
  for (let i = 0; i < coreCount && plain.length > 0; i++) {
    const idx = Math.floor(rng() * plain.length);
    plain.splice(idx, 1)[0].core = true;
  }
  return cells;
}

// One descent step. Returns true when any living cell's lower edge reaches the danger line.
// SMOULDER (w3 signature): a cell that survives 3 descents unbroken gains +1 HP (max 3)
// and burns brighter — the longer the siege drags, the tougher the hive gets.
export function descendFormation(cells) {
  let landed = false;
  for (const cell of cells) {
    if (!cell.alive) continue;
    cell.y += DESCENT_STEP;
    cell.descents += 1;
    if (cell.descents % 3 === 0 && cell.hp < 3) {
      cell.hp += 1;
      cell.maxHp = Math.max(cell.maxHp, cell.hp);
      cell.smoulder += 1;
    }
    if (cell.y + HEX_R >= DANGER_Y) landed = true;
  }
  return landed;
}

export function livingCells(cells) { return cells.filter((c) => c.alive); }
export function lowestCellY(cells) {
  let m = 0;
  for (const c of cells) if (c.alive) m = Math.max(m, c.y + HEX_R);
  return m;
}
