// Fixed sticks on the lower half of the unfolded display. A stick reports a
// direction even while the thumb is still, unlike a drag on the scene.
export function padVector(x, y, digital) {
  const distance = Math.hypot(x, y);
  if (digital) {
    if (distance < .18) return { x: 0, y: 0 };
    const step = v => Math.abs(v) / distance > Math.sin(Math.PI / 8) ? Math.sign(v) : 0;
    return { x: step(x), y: step(y) };
  }
  if (distance < .09) return { x: 0, y: 0 };
  const scale = Math.min(1, (distance - .09) / .64) / distance;
  return { x: x * scale, y: y * scale };
}

/** @param {HTMLElement} stage
 * @param {{stick: {x:number,y:number}, lookX:number, lookY:number, suspended:boolean}} input
 * @param {()=>void} use */
export function makeGamepad(stage, input, use) {
  // Keep the regular buttons inside the stage for audio unlock, focus, and
  // loading/inert. Outside the split, the wrapper has no box (display: contents).
  const pad = document.createElement('div');
  pad.className = 'gamepad';
  pad.innerHTML = `
    <div class="pad-parts">
      <button type="button" class="pad-back" data-pad="back" aria-label="Look back" aria-keyshortcuts="C" aria-pressed="false">Look back</button>
      <div class="pad-idle" aria-hidden="true">Interact</div>
      <div class="pad-cross" data-pad="dpad" role="group" aria-label="Directional pad" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight">
        <div class="rocker"><i></i><i></i><i></i><i></i></div>
      </div>
      <div class="pad-stick" data-pad="move" role="group" aria-label="Move" aria-keyshortcuts="W A S D"><i></i></div>
      <div class="pad-stick" data-pad="look" role="group" aria-label="Look around"><i></i></div>
      <div class="pad-speakers" aria-hidden="true"></div>
    </div>`;
  stage.append(pad);
  const parts = /** @type {HTMLElement} */ (pad.querySelector('.pad-parts'));
  const back = parts.querySelector('button');
  const arrows = parts.querySelectorAll('.rocker i');
  const active = new Map();
  let look = { x: 0, y: 0 }, run = false, rearView = false;
  function setRearView(on) {
    rearView = on;
    back.setAttribute('aria-pressed', String(on));
  }
  function move({ control, kind, rect }, e) {
    if (kind === 'back') return;
    const x = (e.clientX - rect.left) * 2 / rect.width - 1;
    const y = (e.clientY - rect.top) * 2 / rect.height - 1;
    const vector = padVector(x, y, kind === 'dpad');
    if (kind === 'look') look = vector;
    else {
      Object.assign(input.stick, vector);
      run = kind === 'move' && !stage.classList.contains('driving') && Math.hypot(x, y) > (run ? .88 : 1.06);
      control.classList.toggle('fast', run);
    }
    if (kind === 'dpad') {
      const directions = [-vector.y, vector.x, vector.y, -vector.x];
      directions.forEach((v, i) => arrows[i].classList.toggle('down', v > 0));
    } else {
      control.firstElementChild.style.transform = 'translate(' + vector.x*52 + '%,' + vector.y*52 + '%)';
    }
  }
  function release(id) {
    const held = active.get(id);
    if (!held) return;
    active.delete(id);
    const { control, kind } = held;
    if (kind === 'back') setRearView(false);
    else {
      if (kind === 'look') look = { x: 0, y: 0 };
      else { run = false; input.stick.x = input.stick.y = 0; }
      control.classList.remove('fast');
      if (kind === 'dpad') arrows.forEach(arrow => arrow.classList.remove('down'));
      else control.firstElementChild.style.transform = '';
    }
  }
  parts.addEventListener('pointerdown', e => {
    const control = /** @type {HTMLElement} */ (e.target).closest('[data-pad]');
    if (!control || input.suspended || stage.inert || e.button !== 0 || !pad.clientWidth) return;
    const kind = control.getAttribute('data-pad'), axis = kind === 'dpad' ? 'move' : kind;
    for (const held of active.values()) if (held.axis === axis) return;
    e.preventDefault();
    stage.focus({ preventScroll: true });
    use();
    try { control.setPointerCapture(e.pointerId); } catch {}
    const held = { axis, kind, control, rect: control.getBoundingClientRect() };
    active.set(e.pointerId, held);
    if (kind === 'back') setRearView(true);
    move(held, e);
  });
  parts.addEventListener('pointermove', e => {
    const held = active.get(e.pointerId);
    if (held) move(held, e);
  });
  for (const type of /** @type {const} */ (['pointerup', 'pointercancel', 'lostpointercapture'])) {
    parts.addEventListener(type, e => release(e.pointerId));
  }
  back.addEventListener('click', e => {
    if (e.detail || input.suspended) return;
    use();
    setRearView(!rearView);
  });
  return {
    pad,
    get enabled() { return pad.clientWidth > 0; },
    get running() { return run; },
    get lookingBack() { return rearView; },
    pan(dt) {
      // The cameras consume pixel deltas. Scale by simulation time so holding
      // the stick turns at the same rate on a busy frame as on an idle one.
      input.lookX += look.x * 480 * dt;
      input.lookY += look.y * 310 * dt;
    },
    reset() {
      for (const id of active.keys()) release(id);
      setRearView(false);
    },
  };
}
