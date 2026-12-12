// Keep the 30 fps cadence across 60, 90, 120 and variable refresh displays.
// Advancing the deadline (rather than zeroing elapsed time) preserves fractional frames.
export function frameClock() {
  const interval = 1000 / 30;
  let last, due;
  return function tick(now) {
    if (last === undefined || now - last > 250) {
      last = now;
      due = now + interval;
      return 0;
    }
    if (now < due - .5) return 0;
    const dt = Math.min(.1, (now - last) / 1000);
    last = now;
    do { due += interval; } while (due <= now + .5);
    return dt;
  };
}
