// Request lock during the user gesture. Some browsers signal failure only
// through pointerlockerror, others also reject the returned promise.
export function makeMouseLook(stage, input, use, unavailable) {
  const doc = stage.ownerDocument;
  const locked = () => doc.pointerLockElement === stage;
  let pending = false, warned = false;
  function failed() {
    if (!pending) return;
    pending = false;
    if (!warned && !input.suspended && !doc.hidden) {
      warned = true;
      unavailable();
    }
  }
  function capture() {
    if (locked() || pending || input.suspended || stage.inert) return;
    pending = true;
    if (!stage.requestPointerLock) return failed();
    try { stage.requestPointerLock()?.catch(failed); } catch { failed(); }
  }
  doc.addEventListener('keydown', e => {
    if (e.key === 'Escape' && locked()) doc.exitPointerLock();
  });
  doc.addEventListener('pointerlockerror', failed);
  doc.addEventListener('pointerlockchange', () => {
    pending = false;
    if (!locked()) { input.reset(); return; }
    warned = false;
    // A permission prompt may have outlived the scene that requested it.
    if (input.suspended || stage.inert || doc.hidden) doc.exitPointerLock();
  });
  doc.addEventListener('mousemove', e => {
    if (!locked() || input.suspended || stage.inert) return;
    input.lookX += e.movementX;
    input.lookY += e.movementY;
    use();
  });
  return { locked, capture };
}

// Keep a second tap across a frame boundary or a busy animation. Capping the
// queue prevents a long run of actions after the player stops clicking.
export function makePressBuffer() {
  let count = 0;
  return {
    press() { count = Math.min(count + 1, 2); },
    consume(ready = true) {
      if (!ready || !count) return false;
      count--;
      return true;
    },
    clear() { count = 0; },
  };
}
