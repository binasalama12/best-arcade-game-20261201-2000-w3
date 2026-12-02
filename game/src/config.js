// config.js — every constant for Emberhive Siege: field, paddle, orb, hive, scoring, palette.
export const W = 1280;
export const H = 720;
export const TOP_BAR = 54;
export const PADDLE_Y = 648;
export const PADDLE_H = 16;
export const PADDLE_W = 132;
export const PADDLE_W_WIDE = 208;
export const PADDLE_SPEED = 880;
export const ORB_R = 10;
export const ORB_SPEED = 430;
export const DANGER_Y = 596;
export const DESCENT_SECONDS = 20;
export const DESCENT_STEP = 50;
export const START_LIVES = 3;
export const CELL_SCORE = 40;
export const CORE_MULT = 10;
export const COMBO_MAX = 9;
export const LANCE_SECONDS = 10; // w3 variation: the LANCE boon burns for a full ten seconds
export const SPAN_SECONDS = 12;
export const MAGNET_SECONDS = 10;
export const BOON_MAX_ACTIVE = 3;

// Fire palette: ember reds, oranges and yellows flaring over smoky charcoal black.
export const PALETTE = {
  bg: '#0d0906',
  bgDeep: '#070403',
  smoke: '#241a12',
  ember1: '#ff3b1f', // HP 1 — fresh ember red
  ember2: '#ff7a1a', // HP 2 — orange flame
  ember3: '#ffc21f', // HP 3 — yellow-hot
  core: '#fff3a6',
  coreEdge: '#ffb300',
  keel: '#f5e9d6',
  keelEdge: '#ff7a1a',
  orb: '#ffe9a8',
  orbHot: '#ff5a1f',
  teal: '#2ee6c8',
  amber: '#ffb300',
  red: '#ff2e2e',
  text: '#ffeedd',
  dim: '#a68b74',
};
export const BOON_KINDS = ['SPAN', 'MAGNET', 'LANCE', 'TWIN'];
export const BOON_LETTER = { SPAN: 'S', MAGNET: 'M', LANCE: 'L', TWIN: 'T' };
export const BOON_COLOR = { SPAN: '#2ee6c8', MAGNET: '#ff7a1a', LANCE: '#ffc21f', TWIN: '#ff3b1f' };
