// Input, the character you walk as, and the camera that follows behind.
import * as THREE from 'three';
import { clamp } from './look.js';
import { Figure } from './figure.js';
import { AliPlayer } from './ali-player.js';
const makePlayerFigure = look => look.portrait === 'ali' ? new AliPlayer(look) : new Figure(look);
import { CharacterMotor, MOTION } from './movement.js';
import { makeMouseLook, makePressBuffer } from './mouse-look.js';
import { makeGamepad } from './gamepad.js';
import { CAT_TOSS } from './weapon-models.js';

const GAME_KEYS = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','AltLeft','AltRight','Space','KeyC','KeyE','KeyR','KeyQ','KeyJ','KeyL']);
const turnToward = (from,to,share) => from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*share;

export function makeInput(stage,onFirstUse,gearNames,onFirearmsChanged,onMouseUnavailable){
  const keys=new Set(),drags=new Map();let jumpPending=false,touchSprint=false,takeControl=false;
  let offeredAction = null, pressedAction = null;
  let tunePending = false;
  const gearPress = makePressBuffer(), punchPress = makePressBuffer();
  let fireHeld=false;
  const gearButton=document.createElement('button');
  gearButton.type='button'; gearButton.className='gear-key'; gearButton.setAttribute('aria-keyshortcuts','Q');
  gearButton.innerHTML='<i aria-hidden="true"></i><span>Gear</span><kbd aria-hidden="true">Q</kbd>';
  stage.append(gearButton);
  const actions = document.createElement('div');
  actions.className = 'game-actions';
  actions.innerHTML = `
    <button type="button" data-action="interact" aria-keyshortcuts="E" hidden><kbd aria-hidden="true">E</kbd><span></span></button>
    <button type="button" data-action="fire" aria-label="Fire weapon" aria-keyshortcuts="J" hidden>FIRE</button>
    <button type="button" data-action="punch" aria-label="Punch" aria-keyshortcuts="J" title="Punch (J)">Punch</button>
    <button type="button" data-action="sprint" aria-label="Sprint" aria-keyshortcuts="Shift" aria-pressed="false">Sprint</button>
    <button type="button" data-action="jump" aria-label="Jump" aria-keyshortcuts="Space">Jump</button>`;
  const stickPad = document.createElement('div'), thumb = document.createElement('i');
  stickPad.className = 'life-stick';
  stickPad.setAttribute('aria-hidden', 'true');
  stickPad.hidden = true; stickPad.append(thumb); stage.append(stickPad);
  let stickId = null, stickSprint = false;
  function releaseStick() {
    stickId = null; stickSprint = false; stickPad.hidden = true;
    input.stick.x = input.stick.y = 0;
  }
  const pedals = document.createElement('div');
  pedals.className = 'drive-controls'; pedals.hidden = true;
  pedals.innerHTML = `<div><button type="button" data-drive="left" aria-label="Steer left"><kbd>A</kbd> ◀</button>
    <button type="button" data-drive="right" aria-label="Steer right"><kbd>D</kbd> ▶</button></div>
    <button type="button" data-tune aria-label="Tune car radio" aria-keyshortcuts="R" title="Tune car radio (R)"><kbd>R</kbd> <span>FM</span></button>
    <div><button type="button" data-drive="brake"><kbd>S</kbd> Brake</button><button type="button" data-drive="gas"><kbd>W</kbd> <span>Gas</span></button></div>`;
  const heldPedals = new Map();
  const interact = /** @type {HTMLButtonElement} */ (actions.querySelector('[data-action="interact"]'));
  const label = interact.querySelector('span');
  const sprint = /** @type {HTMLButtonElement} */ (actions.querySelector('[data-action="sprint"]'));
  const jump = /** @type {HTMLButtonElement} */ (actions.querySelector('[data-action="jump"]'));
  const punch = /** @type {HTMLButtonElement} */ (actions.querySelector('[data-action="punch"]'));
  const pedalLabel = pedals.querySelector('[data-drive="gas"] span');
  actions.classList.toggle('touch', matchMedia('(pointer: coarse)').matches);
  const input={keys,stick:{x:0,y:0},lookX:0,lookY:0,zoom:0,used:false,suspended:false,resetVersion:0,gear:0,get touch(){return actions.classList.contains('touch');}};
  const use=()=>{takeControl=true;actions.classList.add('active');if(!input.used){input.used=true;onFirstUse?.();}};
  const gamepad = makeGamepad(stage, input, use);
  gamepad.pad.append(actions, pedals);
  input.gamepad = gamepad;
  const rememberPointer = (e) => {
    actions.classList.toggle('touch', e.pointerType === 'touch');
  };
  const mouse = makeMouseLook(stage, input, use, onMouseUnavailable);
  const focus=()=>stage.focus({preventScroll:true});
  const active=()=>!input.suspended && !stage.inert && (document.activeElement === document.body ||
    document.pointerLockElement===stage || stage.contains(document.activeElement));
  const held=(...codes)=>codes.some(c=>keys.has(c));
  const fireButton=/** @type {HTMLButtonElement} */ (actions.querySelector('[data-action="fire"]'));
  const firearmPreference='life-game.firearms-enabled';
  let firearmsEnabled=false;
  try { localStorage.removeItem(firearmPreference); } catch { /* Storage is optional. */ }
  function nextGear(index) {
    if (firearmsEnabled) return (index + 1) % gearNames.length;
    return index === 0 ? CAT_TOSS : 0;
  }

  input.selectGear = index => {
    if(!firearmsEnabled && index!==CAT_TOSS)index=0;
    input.gear=index; gearPress.clear(); punchPress.clear(); fireHeld=false;
    gearButton.querySelector('span').textContent=!index && !firearmsEnabled ? 'Equip cat' : gearNames[index];
    const next=nextGear(index);
    gearButton.setAttribute('aria-label',(index ? gearNames[index] : 'Unarmed')+' · '+(next===0 ? 'Holster' : 'Equip '+gearNames[next]));
    const cats=index===CAT_TOSS;
    stage.classList.toggle('cat-toss',cats);
    if (cats) gearButton.title='Holster (Q) · Toss cat (J or click)';
    else if (index) gearButton.title='Switch gear (Q) · Fire (J or click)';
    else gearButton.title='Equip '+gearNames[next]+' (Q)';
    fireButton.textContent=cats?'TOSS':'FIRE';
    fireButton.setAttribute('aria-label',cats?'Toss cat':'Fire weapon');
    fireButton.hidden=!index; punch.hidden=Boolean(index); stage.classList.toggle('armed',Boolean(index));
  };
  input.firearms = {
    get enabled(){return firearmsEnabled;},
    setEnabled(enabled){
      if (enabled === firearmsEnabled) return;
      const wasArmed=input.gear!==0 && input.gear!==CAT_TOSS;
      firearmsEnabled=enabled;
      input.selectGear(input.gear);
      onFirearmsChanged?.(enabled,wasArmed);
    },
  };
  input.selectGear(0);
  const canEquip=()=>!input.suspended && pedals.hidden && !stage.querySelector('#fade.on');
  const cycleGear=()=>{
    if(!canEquip() || gearButton.hidden)return;
    focus();use();
    input.selectGear(nextGear(input.gear));
  };
  gearButton.addEventListener('pointerdown',e=>{e.stopPropagation();rememberPointer(e);});
  gearButton.addEventListener('dblclick',e=>e.stopPropagation());
  gearButton.addEventListener('click',e=>{e.stopPropagation();cycleGear();});
  input.consumeFire = ready => gearPress.consume(ready) || (input.gear===2 && (fireHeld || keys.has('KeyJ')));
  input.axes=()=>({
    ahead: Number(held('KeyW','ArrowUp')) - Number(held('KeyS','ArrowDown')) - input.stick.y,
    right: Number(held('KeyD','ArrowRight')) - Number(held('KeyA','ArrowLeft')) + input.stick.x,
    run: held('ShiftLeft','ShiftRight') || touchSprint || stickSprint || gamepad.running,
    walk: held('AltLeft','AltRight'), jump: held('Space'), lookBack: held('KeyC') || gamepad.lookingBack,
  });
  input.consumeJump=()=>{const value=jumpPending;jumpPending=false;return value;};
  input.consumeControl=()=>{const value=takeControl;takeControl=false;return value;};
  input.consumePunch = punchPress.consume;
  input.consumeInteraction = () => {
    const action = pressedAction;
    pressedAction = null;
    return action;
  };
  input.reset=()=>{
    keys.clear(); drags.clear(); heldPedals.clear(); releaseStick(); gamepad.reset();
    input.lookX=input.lookY=input.zoom=0;
    jumpPending=touchSprint=takeControl=tunePending=fireHeld=false;
    gearPress.clear(); punchPress.clear();
    pressedAction=null; input.resetVersion++; sprint.setAttribute('aria-pressed','false');
  };
  input.setVehicle = mode => {
    input.reset(); input.offerInteraction(null);
    pedals.hidden = !mode;
    pedalLabel.textContent = mode === 'bike' ? 'Pedal' : 'Gas';
    stage.classList.toggle('driving', Boolean(mode));
    stage.classList.toggle('cycling', mode === 'bike');
    tuner.hidden = mode === 'bike';
  };
  input.setDriving = driving => input.setVehicle(driving ? 'car' : null);
  input.pedalAxes = () => {
    const {right, lookBack} = input.axes(), down = new Set(heldPedals.values());
    const brake = down.has('brake') || held('KeyS','ArrowDown');
    const gas = down.has('gas') || held('KeyW','ArrowUp');
    return { ahead: brake ? -1 : gas ? 1 : clamp(-input.stick.y,-1,1),
      right: clamp(right + Number(down.has('right')) - Number(down.has('left')),-1,1), lookBack };
  };
  input.driveAxes = () => {
    const controls = { ...input.pedalAxes(), lookX: input.lookX, lookY: input.lookY, zoom: input.zoom };
    input.lookX = input.lookY = input.zoom = 0;
    controls.tune = tunePending; tunePending = false;
    return controls;
  };
  addEventListener('keydown',e=>{
    const onActionButton = (e.code === 'KeyE' && e.target === interact) || (e.code === 'KeyJ' && e.target === punch);
    const formControl = e.target instanceof Element && e.target.closest('input, textarea, select, button, [contenteditable="true"]');
    if (!active() || e.metaKey || e.ctrlKey || !GAME_KEYS.has(e.code) || (formControl && !onActionButton)) return;
    if (document.activeElement === document.body) focus();
    if (e.code === 'KeyL') {
      if (e.repeat || e.altKey) return;
      if (mouse.locked()) document.exitPointerLock();
      else mouse.capture();
    }
    if (e.code==='KeyQ' || e.code==='KeyJ') {
      if (e.metaKey || e.ctrlKey || e.altKey || !canEquip()) return;
      if (!e.repeat && !keys.has(e.code)) {
        if(e.code==='KeyQ') cycleGear(); else if(input.gear) gearPress.press();
      }
    }
    if (e.code === 'KeyR') {
      if (pedals.hidden || tuner.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!e.repeat && !keys.has(e.code)) tunePending = true;
    }
    if (e.code === 'KeyE') {
      if (e.metaKey || e.ctrlKey) return;
      if (onActionButton) focus();
      if (!e.repeat && !keys.has(e.code)) pressedAction = offeredAction;
    }
    // J fires the equipped gear (above); unarmed, it throws a punch.
    if (e.code === 'KeyJ' && !input.gear) {
      if (!pedals.hidden || e.metaKey || e.ctrlKey || e.altKey) return;
      if (onActionButton) focus();
      if (!e.repeat && !keys.has(e.code)) punchPress.press();
    }
    actions.classList.remove('touch');
    e.preventDefault();if(e.code==='Space'&&!keys.has('Space')&&!e.repeat)jumpPending=true;keys.add(e.code);use();
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',()=>input.reset());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)input.reset();});
  stage.addEventListener('pointerdown',e=>{
    if(input.suspended || stage.inert || e.target.closest?.('button,.gamepad'))return;
    focus();use();rememberPointer(e);
    if(e.pointerType==='mouse' && e.button===0 && !e.ctrlKey && !e.metaKey){
      const captured = mouse.locked();
      mouse.capture();
      // Record the down edge once. A lock change can retarget or suppress
      // click, and small aiming movements should never swallow a press.
      if(canEquip()){
        if(input.gear){gearPress.press();fireHeld=true;}
        else if(captured) punchPress.press();
      }
    }
    if(mouse.locked())return;
    try{stage.setPointerCapture(e.pointerId);}catch{}
    const r = stage.getBoundingClientRect();
    const look = e.pointerType !== 'touch' || gamepad.enabled || e.clientX-r.left > r.width/2;
    if (!look) {
      if (stickId !== null) return;
      stickId = e.pointerId;
      stickPad.style.left = (e.clientX-r.left)+'px';
      stickPad.style.top = (e.clientY-r.top)+'px';
      thumb.style.transform = '';
      stickPad.classList.remove('fast'); stickPad.hidden = false;
    }
    drags.set(e.pointerId,{x:e.clientX,y:e.clientY,look});
  });
  stage.addEventListener('pointermove',e=>{
    if(document.pointerLockElement===stage)return;
    const d=drags.get(e.pointerId);if(!d)return;
    const dx=e.clientX-d.x,dy=e.clientY-d.y;if(!dx&&!dy)return;use();
    if(d.look){input.lookX+=dx;input.lookY+=dy;d.x=e.clientX;d.y=e.clientY;}
    else {
      // A radial gate keeps diagonal movement proportional. Pull past the
      // rim to sprint while leaving the other thumb free to look and jump.
      const distance = Math.hypot(dx, dy), length = Math.max(distance, 1);
      const amount = clamp((distance - 4) / 46);
      input.stick.x = dx / length * amount; input.stick.y = dy / length * amount;
      stickSprint = pedals.hidden && distance > (stickSprint ? 62 : 78);
      stickPad.classList.toggle('fast', stickSprint);
      thumb.style.transform = 'translate(' + input.stick.x*36 + 'px,' + input.stick.y*36 + 'px)';
    }
  });
  const release=e=>{if (stickId === e.pointerId) releaseStick(); drags.delete(e.pointerId);};
  stage.addEventListener('pointerup',release);stage.addEventListener('pointercancel',release);stage.addEventListener('lostpointercapture',release);
  stage.addEventListener('contextmenu',e=>e.preventDefault());
  stage.addEventListener('wheel',e=>{
    if (input.suspended || e.ctrlKey || e.metaKey) return;
    e.preventDefault();input.zoom+=Math.sign(e.deltaY)*.45;use();
  },{passive:false});
  input.offerInteraction = (action) => {
    const text = action?.label ?? '';
    if (offeredAction === action && label.textContent === text) return;
    if (offeredAction !== action) pressedAction = null;
    offeredAction = action;
    interact.hidden = !action;
    label.textContent = text;
    actions.classList.toggle('nearby', Boolean(action));
  };
  const press = (button, fn) => button.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    if (input.suspended || stage.inert) return;
    rememberPointer(e); focus(); use();
    try { button.setPointerCapture(e.pointerId); } catch {}
    fn(e);
  });
  const tuner = /** @type {HTMLButtonElement} */ (pedals.querySelector('[data-tune]'));
  input.setFrequency = (station, tape = false) => {
    tuner.querySelector('span').textContent = tape ? 'Side B' : station ? station.frequency.toFixed(1)+' FM' : 'Radio off';
    tuner.setAttribute('aria-label', tape ? 'Switch to car radio' : 'Tune car radio, '+(station?.name ?? 'off'));
  };
  tuner.addEventListener('dblclick', e => e.stopPropagation());
  tuner.addEventListener('click', e => {
    e.stopPropagation();
    if (!pedals.hidden && !input.suspended) { tunePending = true; focus(); }
  });
  for (const button of /** @type {NodeListOf<HTMLButtonElement>} */ (pedals.querySelectorAll('[data-drive]'))) {
    press(button, e => heldPedals.set(e.pointerId,button.dataset.drive));
    for (const type of /** @type {const} */ (['pointerup','pointercancel','lostpointercapture'])) {
      button.addEventListener(type,e => heldPedals.delete(e.pointerId));
    }
    // Native keyboard activation also operates a pedal while its button has focus.
    button.addEventListener('keydown',e => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); heldPedals.set('keyboard',button.dataset.drive); }
    });
    button.addEventListener('keyup',e => { if (e.key === ' ' || e.key === 'Enter') heldPedals.delete('keyboard'); });
    button.addEventListener('blur',() => heldPedals.delete('keyboard'));
  }
  pedals.addEventListener('dblclick',e => e.stopPropagation());
  press(interact, () => { pressedAction = offeredAction; });
  interact.addEventListener('click', e => {
    if (e.detail === 0) { focus(); use(); pressedAction = offeredAction; }
  });
  press(punch, () => { if (!input.suspended && pedals.hidden) punchPress.press(); });
  punch.addEventListener('click', e => {
    if (e.detail === 0 && !input.suspended && pedals.hidden) { focus(); use(); punchPress.press(); }
  });
  actions.addEventListener('dblclick',e=>e.stopPropagation());
  press(fireButton,()=>{if(input.gear && canEquip()){fireHeld=true;gearPress.press();}});
  fireButton.addEventListener('click',e=>{if(!e.detail && input.gear && canEquip()){focus();use();gearPress.press();}});
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    fireButton.addEventListener(type,()=>{fireHeld=false;});
  }
  for(const type of /** @type {const} */ (['pointerup','pointercancel'])) {
    document.addEventListener(type,e=>{if(e.pointerType==='mouse')fireHeld=false;},true);
  }
  press(jump,()=>jumpPending=true);press(sprint,()=>{touchSprint=true;sprint.setAttribute('aria-pressed','true');});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])sprint.addEventListener(type,()=>{touchSprint=false;sprint.setAttribute('aria-pressed','false');});
  jump.addEventListener('click',e=>{if(e.detail===0){focus();use();jumpPending=true;}});
  sprint.addEventListener('click',e=>{if(e.detail===0){touchSprint=!touchSprint;sprint.setAttribute('aria-pressed',String(touchSprint));focus();use();}});
  return input;
}

const BODY_RADIUS = 0.35;
const LANDING_SECONDS = 0.30;

export class Player {
  constructor(look){
    this.figure=makePlayerFigure(look);this.pos=new THREE.Vector3();this.motor=new CharacterMotor(this.pos,{radius:BODY_RADIUS,height:look.height||1.8});
    this.heading=0;this.phase=0;this.moving=0;this.speed=0;this.running=false;this.landing=0;this.inputVersion=0;this.turnLean=0;
  }
  get grounded(){return this.motor.grounded;}
  get verticalVelocity(){return this.motor.velocity.y;}
  get supportY(){return this.motor.supportY;}
  dress(look){this.figure.dispose?.();this.figure.root.removeFromParent();this.figure=makePlayerFigure(look);this.motor.height=this.figure.look.height;}
  place({x,z,heading},world){
    this.motor.radius = world.playerRadius ?? BODY_RADIUS;
    this.motor.place(x,world.ground(x,z),z);
    this.heading=heading;this.moving=0;this.speed=0;this.running=false;this.landing=0;this.turnLean=0;this.sync();
  }
  update(dt,world,input,camYaw){
    if(input.resetVersion!==undefined&&input.resetVersion!==this.inputVersion){this.motor.cancelInput();this.inputVersion=input.resetVersion;}
    const controls=input.axes(), jumpPressed=input.consumeJump?.()||false;
    const approach=world.pet?.steer(dt,controls,jumpPressed || controls.jump || input.gear || !this.grounded);
    const axes=approach || controls;
    this.running=Boolean(axes.run&&!axes.walk);
    const beforeX = this.motor.velocity.x, beforeZ = this.motor.velocity.z;
    this.motor.update(dt,world,{...axes,jumpPressed},approach ? 0 : camYaw);
    this.landing=this.motor.landed ? LANDING_SECONDS : Math.max(0,this.landing-dt);
    // Resume on the leading foot, counting only travel after the touchdown substep.
    const strideLanding = this.motor.landed && this.speed > 1.5 && this.figure.airborne && this.figure.landingPhase;
    if (strideLanding) this.phase = this.figure.landingPhase();
    const heading=approach?.heading ?? this.motor.desiredHeading;
    if(heading!==null)this.heading=turnToward(this.heading,heading,1-Math.exp(-dt*12));
    const actual=dt>0?this.motor.distance/dt:0,want=clamp(actual/(this.running?MOTION.sprint:MOTION.jog),0,1);
    // Bank toward the acceleration across the runner's path. A straight start, stop or reversal has no side force.
    const beforeSpeed = Math.hypot(beforeX, beforeZ);
    const lateral = this.grounded && beforeSpeed > MOTION.walk && dt > 0
      ? (beforeZ * this.motor.velocity.x - beforeX * this.motor.velocity.z) / (beforeSpeed * dt) : 0;
    const runShare = clamp((actual - MOTION.walk) / (MOTION.jog - MOTION.walk), 0, 1);
    const lean = runShare * clamp(Math.atan2(lateral, MOTION.gravity), -0.22, 0.22);
    this.turnLean += (lean - this.turnLean) * (1 - Math.exp(-dt * 9));
    this.moving+=(want-this.moving)*(1-Math.exp(-dt*14));
    // The gait follows the speed actually made good, eased so a step does not snap between walk and run.
    this.speed+=(actual-this.speed)*(1-Math.exp(-dt*10));if(this.speed<.02&&actual===0)this.speed=0;
    // A first step from standing starts where the walk is closest to standing, so the feet do not jump apart.
    if(this.grounded&&this.motor.distance>0&&this.figure.standing>=.999&&this.figure.startPhase)this.phase=this.figure.startPhase(axes.walk);
    const strideDistance = this.motor.distance - (strideLanding ? this.motor.distanceAtLanding : 0);
    this.phase+=strideDistance*this.phaseRate(Math.max(this.speed,actual));this.sync(dt,this.motor.tookOff);
  }
  // Radians of walk cycle for each metre travelled. A model with authored gaits sets it from its stride, so planted feet do not slide.
  phaseRate(speed){return this.figure.phasePerMetre?this.figure.phasePerMetre(speed):this.running?1.5:2.1;}
  // dt is the time since the last frame in play. Without it the figure is posed at once, as for a still or a new place.
  sync(dt=0,tookOff=false){
    this.figure.dt=dt;
    this.figure.place(this.pos.x,this.pos.y,this.pos.z,this.heading);
    const speed=this.grounded?this.speed:Math.hypot(this.motor.velocity.x,this.motor.velocity.z);
    if(!this.grounded)this.figure.jump(this.verticalVelocity,speed,this.pos.y-this.supportY,tookOff);
    else if(this.landing>0)this.figure.land(this.phase,this.moving*(this.running?1.4:1),this.landing/LANDING_SECONDS,speed,this.turnLean);
    else if(this.figure.locomote)this.figure.locomote(this.phase,speed,undefined,this.turnLean);
    else this.figure.walk(this.phase,this.moving*(this.running?1.4:1));
  }
}

export class FollowCamera {
  constructor(camera) {
    this.camera = camera;
    this.yaw = 0; this.pitch = -0.04; this.dist = 6;
    this.shoulder = 0.8; // metres the camera sits to your right, so you stand left of centre and the view ahead stays open
    this.focusY = null; this.groundY = null; this.aimMix=0;
    this.clearance = null;
    this.hold = 0;  // seconds left before the camera drifts back behind you after a drag
  }

  reset(player) {
    this.groundY=player.pos.y; this.focusY=null; this.clearance=null;
    this.petView=null;
    this.hold=0; this.aimMix=0;
  }

  update(dt, player, world, input) {
    if(input.zoom){this.dist=clamp(this.dist+input.zoom,2.3,9);input.zoom=0;}
    if (input.lookX || input.lookY) {
      this.yaw -= input.lookX * 0.005;
      this.pitch = clamp(this.pitch - input.lookY * 0.005, -0.7, 0.9);
      input.lookX = input.lookY = 0; this.hold = 1.5;
    }
    this.hold = Math.max(0, this.hold - dt);
    // While you walk, the camera swings round to sit behind you. It does not when you walk toward it.
    if (player.moving > 0.3 && !this.hold && !input.gear && !world.pet) {
      const behind = player.heading - Math.PI / 2;
      this.yaw = turnToward(this.yaw, behind, (1 - Math.exp(-dt * 1.6)) * clamp(0.5 + 0.5 * Math.cos(behind - this.yaw)));
    }
    const viewYaw=this.yaw+(input.axes().lookBack?Math.PI:0);
    const cp = Math.cos(this.pitch), dx = cp * Math.cos(viewYaw), dy = Math.sin(this.pitch), dz = -cp * Math.sin(viewYaw);
    // The pivot sits above your head, so you stand in the lower part of the frame and the view stays open.
    if (player.grounded || this.groundY === null) this.groundY = player.pos.y;
    const rise = Math.max(0, player.pos.y - this.groundY);
    this.aimMix+=((input.gear ? 1 : 0)-this.aimMix)*(1-Math.exp(-dt*9));
    // Keep the outdoor wheel setting when visiting a room with a low ceiling.
    const room = world.indoorCamera;
    const distance = room ? clamp(this.dist * room.distance / 6, 1.3, room.distance + .8) : this.dist;
    const focusHeight = Math.min(2.15,1.28+.145*distance);
    const targetY=player.pos.y+focusHeight+(1.61-focusHeight)*this.aimMix-0.65*rise;
    this.focusY=this.focusY===null?targetY:this.focusY+(targetY-this.focusY)*(1-Math.exp(-dt*12));
    const px = player.pos.x, py = this.focusY, pz = player.pos.z;
    const followDist=distance+(Math.min(distance,3.15)-distance)*this.aimMix;
    // At close range a fixed shoulder offset can push the whole player
    // outside a portrait frame. Cast along the actual offset camera path.
    const halfWidth = Math.tan(this.camera.fov*Math.PI/360)*this.camera.aspect/this.camera.zoom;
    const shoulder = Math.min(this.shoulder, .4*halfWidth*followDist);
    const rightX = Math.sin(viewYaw), rightZ = Math.cos(viewYaw);
    let dist = followDist;
    const probes = Math.ceil(followDist/(room ? .10 : .30));
    for (let i=1; i<=probes; i++) {
      const u=i/probes, s=followDist*u, side=shoulder*u*u;
      const x=px-dx*s+side*rightX, z=pz-dz*s+side*rightZ;
      const height=Math.max(.001,py-dy*s-world.ground(x,z));
      if (world.blocked(x,z,room ? .14 : .25, Math.min(height, room?.ceiling ?? Infinity))) {
        dist=Math.max(room ? .08 : .35,followDist*(i-1)/probes);
        break;
      }
    }
    // Move in immediately at an obstruction and ease back out past it.
    if (this.clearance !== null && dist > this.clearance && dt > 0) {
      dist = this.clearance+(dist-this.clearance)*(1-Math.exp(-dt*8));
    }
    this.clearance = dist;
    const side = shoulder*(dist/followDist)**2;
    const cx=px-dx*dist+rightX*side, cz=pz-dz*dist+rightZ*side;
    const cy = Math.max(py - dy * dist, world.ground(cx, cz) + 0.35);
    // Inside a doorway pull into first person instead of looking through
    // the back of the player's head. The next chapter dresses a fresh figure.
    if (room) player.figure.root.visible = dist > .85;
    this.camera.position.set(cx, Math.min(cy, room?.ceiling ?? Infinity), cz);
    this.camera.lookAt(cx + dx*dist, py, cz + dz*dist);
    if (world.pet || this.petView) {
      this.framePet(dt,world,player,new THREE.Vector3(cx+dx*dist,py,cz+dz*dist));
    }
  }

  // A view straight over the player's shoulder hides the dog. Move around
  // the pair for the stroke, preserving the player's normal zoom and yaw.
  framePet(dt,world,player,look) {
    const pet=world.pet, camera=this.camera;
    const halfHeight=Math.tan(camera.fov*Math.PI/360)/camera.zoom;
    const close=Math.max(1,1.04/camera.aspect)/halfHeight;
    if (pet && this.petView?.pet!==pet) {
      if (Math.hypot(player.pos.x-pet.goal.x,player.pos.z-pet.goal.z)>.4) return;
      // Keep a clear line of sight past the handler and the promenade
      // planters. Choose once so a passing walker can't flip the shot.
      const side=pet.turn>.35 ? 1 : -1;
      const x=(pet.goal.x+pet.dog.position.x)/2, z=(pet.goal.z+pet.dog.position.z)/2;
      const from=Math.atan2(camera.position.x-x,camera.position.z-z);
      let best=-Infinity, angle;
      for(const offset of [1.38,1.7,1.12,2.1,-1.38,-1.7,-1.12,-2.1]){
        const a=pet.heading+side*offset;
        let r=.2;
        while(r<close+.2 && !world.blocked(x+Math.sin(a)*r,z+Math.cos(a)*r,.32,1)) r+=.12;
        const arc=Math.abs(turnToward(0,a-from,1));
        const score=r-Math.max(0,arc-2)-(offset<0 ? .55 : 0);
        if(score>best){best=score;angle=a;}
        if(r>=close+.2 && arc<=2 && offset>0)break;
      }
      this.petView={pet,angle,mix:0};
    }
    const view=this.petView;
    view.mix=clamp(view.mix+(pet && pet.elapsed<1.56 ? dt/.60 : -dt/.55));
    if (!view.mix) { this.petView=null; return; }
    const mix=view.mix**2*(3-2*view.mix);
    const center=player.pos.clone().lerp(view.pet.dog.position,.51);
    center.y+=.76;
    const delta=camera.position.clone().sub(center);
    const start=Math.atan2(delta.x,delta.z);
    // Keep the arc continuous when walking around the back crosses ±π.
    view.arc=turnToward(view.arc ?? 0,view.angle-start,1);
    const yaw=start+view.arc*mix;
    const radius=Math.hypot(delta.x,delta.z)*(1-mix)+close*mix;
    camera.position.set(center.x+Math.sin(yaw)*radius,
      center.y+delta.y*(1-mix)+.47*mix,center.z+Math.cos(yaw)*radius);
    camera.lookAt(look.lerp(center,mix));
  }
}
