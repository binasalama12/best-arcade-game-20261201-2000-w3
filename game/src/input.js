// input.js — keyboard + mouse state, exposed as a plain object the core reads each step.
export function createInput(canvas, onConfirm, onPause) {
  const input = { left: false, right: false, mouseX: null, confirmPulse: false };
  const keys = new Set();
  function sync() {
    input.left = keys.has('ArrowLeft') || keys.has('KeyA');
    input.right = keys.has('ArrowRight') || keys.has('KeyD');
  }
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    keys.add(e.code); sync();
    if (e.code === 'Enter' || e.code === 'KeyR' || e.code === 'Space') { input.confirmPulse = true; if (onConfirm) onConfirm(); }
    if (e.code === 'KeyP' && onPause) onPause();
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.code); sync(); });
  function toLogical(clientX) {
    const rect = canvas.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * 1280;
  }
  canvas.addEventListener('mousemove', (e) => { input.mouseX = toLogical(e.clientX); });
  canvas.addEventListener('mousedown', (e) => { input.mouseX = toLogical(e.clientX); input.confirmPulse = true; if (onConfirm) onConfirm(); });
  canvas.addEventListener('touchstart', (e) => { if (e.touches[0]) input.mouseX = toLogical(e.touches[0].clientX); input.confirmPulse = true; if (onConfirm) onConfirm(); }, { passive: true });
  canvas.addEventListener('touchmove', (e) => { if (e.touches[0]) input.mouseX = toLogical(e.touches[0].clientX); }, { passive: true });
  return input;
}
