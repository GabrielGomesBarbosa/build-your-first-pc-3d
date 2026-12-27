/**
 * Lightweight promise-based tweening engine and easing curves.
 */
const activeTweens = [];

export const ease = {
  outCubic: (k) => 1 - Math.pow(1 - k, 3),
  inCubic: (k) => k * k * k,
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  linear: (k) => k,
};

export function tween(dur, fn, easing = ease.inOut) {
  return new Promise((resolve) => {
    activeTweens.push({ start: performance.now(), dur, fn, easing, resolve });
  });
}

export function updateTweens(now) {
  for (let i = activeTweens.length - 1; i >= 0; i--) {
    const tw = activeTweens[i];
    const k = Math.min(1, (now - tw.start) / tw.dur);
    tw.fn(tw.easing(k));
    if (k >= 1) {
      activeTweens.splice(i, 1);
      tw.resolve();
    }
  }
}

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
