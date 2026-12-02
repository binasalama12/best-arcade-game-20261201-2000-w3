// paddle.js — the charcoal keel: mouse/arrow movement, dynamic width under SPAN.
import { W, PADDLE_Y, PADDLE_W, PADDLE_W_WIDE, PADDLE_SPEED } from './config.js';

export function createPaddle() {
  return { x: W / 2, y: PADDLE_Y, w: PADDLE_W, baseW: PADDLE_W, targetX: null };
}

export function stepPaddle(paddle, dt, input, spanOn) {
  paddle.w = spanOn ? PADDLE_W_WIDE : paddle.baseW;
  if (input.mouseX !== null && input.mouseX !== undefined) paddle.targetX = input.mouseX;
  if (input.left) { paddle.x -= PADDLE_SPEED * dt; paddle.targetX = null; }
  if (input.right) { paddle.x += PADDLE_SPEED * dt; paddle.targetX = null; }
  if (paddle.targetX !== null && !input.left && !input.right) {
    const dx = paddle.targetX - paddle.x;
    const step = PADDLE_SPEED * 1.6 * dt;
    paddle.x += Math.abs(dx) <= step ? dx : Math.sign(dx) * step;
  }
  const half = paddle.w / 2;
  paddle.x = Math.max(half + 6, Math.min(W - half - 6, paddle.x));
}
