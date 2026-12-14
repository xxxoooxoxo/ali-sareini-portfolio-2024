// Input, the character you walk as, and the camera that follows behind.
import * as THREE from 'three';
import { clamp } from './look.js';
import { Figure } from './figure.js';
import { AliPlayer } from './ali-player.js';
const makePlayerFigure = look => look.portrait === 'ali' ? new AliPlayer(look) : new Figure(look);
import { CharacterMotor, MOTION } from './movement.js';
import { CAT_TOSS } from './weapon-models.js';

const GAME_KEYS = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','AltLeft','AltRight','Space','KeyC','KeyE','KeyR','KeyQ','KeyJ','KeyL']);
const turnToward = (from,to,share) => from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*share;

export function makeInput(stage,onFirstUse,gearNames,onFirearmsChanged){
  const keys=new Set(),drags=new Map();let jumpPending=false,touchSprint=false,takeControl=false,lastPointer='mouse',dragged=false,dragDistance=0;
  let offeredAction = null, pressedAction = null, punchPending = false;
  let tunePending = false;
  let firePending=false, fireHeld=false;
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
  stage.appendChild(actions);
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
  stage.append(pedals);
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
  const rememberPointer = (e) => {
    lastPointer = e.pointerType || 'mouse';
    actions.classList.toggle('touch', lastPointer === 'touch');
  };
  const focus=()=>stage.focus({preventScroll:true});
  const active=()=>!input.suspended && !stage.inert && (document.activeElement === document.body ||
    document.pointerLockElement===stage || stage.contains(document.activeElement));
  const held=(...codes)=>codes.some(c=>keys.has(c));
  const fireButton=/** @type {HTMLButtonElement} */ (actions.querySelector('[data-action="fire"]'));
  const firearmPreference='life-game.firearms-enabled';
  let firearmsEnabled=false;
  try { firearmsEnabled=localStorage.getItem(firearmPreference)==='1'; } catch { /* Storage is optional. */ }
  function nextGear(index) {
    if (firearmsEnabled) return (index + 1) % gearNames.length;
    return index === 0 ? CAT_TOSS : 0;
  }

  input.selectGear = index => {
    if(!firearmsEnabled && index!==CAT_TOSS)index=0;
    input.gear=index; firePending=fireHeld=false;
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
      try { localStorage.setItem(firearmPreference,enabled?'1':'0'); } catch { /* Keep the session preference. */ }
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
  input.consumeFire=()=>{
    const fire=firePending || (input.gear===2 && (fireHeld || keys.has('KeyJ')));
    firePending=false; return fire;
  };
  input.axes=()=>({ahead:Number(held('KeyW','ArrowUp'))-Number(held('KeyS','ArrowDown'))-input.stick.y,right:Number(held('KeyD','ArrowRight'))-Number(held('KeyA','ArrowLeft'))+input.stick.x,run:held('ShiftLeft','ShiftRight')||touchSprint||stickSprint,walk:held('AltLeft','AltRight'),jump:held('Space'),lookBack:held('KeyC')});
  input.consumeJump=()=>{const value=jumpPending;jumpPending=false;return value;};
  input.consumeControl=()=>{const value=takeControl;takeControl=false;return value;};
  input.consumePunch = () => { const pressed = punchPending; punchPending = false; return pressed; };
  input.consumeInteraction = () => {
    const action = pressedAction;
    pressedAction = null;
    return action;
  };
  input.reset=()=>{
    keys.clear(); drags.clear(); heldPedals.clear(); releaseStick();
    input.lookX=input.lookY=input.zoom=0;
    jumpPending=touchSprint=takeControl=tunePending=firePending=fireHeld=punchPending=false;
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
      if (document.pointerLockElement === stage) document.exitPointerLock();
      else {
        try { stage.requestPointerLock?.()?.catch?.(() => {}); } catch { /* Drag-look is always available. */ }
      }
    }
    if (e.code==='KeyQ' || e.code==='KeyJ') {
      if (e.metaKey || e.ctrlKey || e.altKey || !canEquip()) return;
      if (!e.repeat && !keys.has(e.code)) {
        if(e.code==='KeyQ') cycleGear(); else if(input.gear) firePending=true;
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
      if (!e.repeat && !keys.has(e.code)) punchPending = true;
    }
    actions.classList.remove('touch');
    e.preventDefault();if(e.code==='Space'&&!keys.has('Space')&&!e.repeat)jumpPending=true;keys.add(e.code);use();
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',()=>input.reset());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)input.reset();});
  document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement!==stage)input.reset();});
  document.addEventListener('mousemove',e=>{if(!input.suspended&&document.pointerLockElement===stage){input.lookX+=e.movementX;input.lookY+=e.movementY;use();}});
  stage.addEventListener('pointerdown',e=>{
    if(input.suspended||e.target.closest?.('.game-actions,.drive-controls'))return;
    focus();use();rememberPointer(e);dragged=false;dragDistance=0;
    if(document.pointerLockElement===stage){
      if(e.button===0 && input.gear) fireHeld=firePending=true;
      return;
    }
    try{stage.setPointerCapture(e.pointerId);}catch{}
    const r = stage.getBoundingClientRect();
    const look = e.pointerType !== 'touch' || e.clientX-r.left > r.width/2;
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
    const dx=e.clientX-d.x,dy=e.clientY-d.y;if(!dx&&!dy)return;dragDistance+=Math.hypot(dx,dy);if(dragDistance>4)dragged=true;use();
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
  stage.addEventListener('click',e=>{
    if(input.suspended||e.target.closest?.('.game-actions,.drive-controls')||lastPointer!=='mouse'||dragged||document.pointerLockElement===stage)return;
    if(input.gear && e.button===0) firePending=true;
  });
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
  press(punch, () => { if (!input.suspended && pedals.hidden) punchPending = true; });
  punch.addEventListener('click', e => {
    if (e.detail === 0 && !input.suspended && pedals.hidden) { focus(); use(); punchPending = true; }
  });
  actions.addEventListener('dblclick',e=>e.stopPropagation());
  press(fireButton,()=>{if(input.gear && canEquip()) fireHeld=firePending=true;});
  fireButton.addEventListener('click',e=>{if(!e.detail && input.gear && canEquip()){focus();use();firePending=true;}});
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    fireButton.addEventListener(type,()=>{fireHeld=false;});
  }
  stage.addEventListener('pointerup',e=>{if(e.pointerType==='mouse') fireHeld=false;});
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
    const axes=input.axes();this.running=Boolean(axes.run&&!axes.walk);
    const beforeX = this.motor.velocity.x, beforeZ = this.motor.velocity.z;
    this.motor.update(dt,world,{...axes,jumpPressed:input.consumeJump?.()||false},camYaw);
    this.landing=this.motor.landed ? LANDING_SECONDS : Math.max(0,this.landing-dt);
    // Resume on the leading foot, counting only travel after the touchdown substep.
    const strideLanding = this.motor.landed && this.speed > 1.5 && this.figure.airborne && this.figure.landingPhase;
    if (strideLanding) this.phase = this.figure.landingPhase();
    if(this.motor.desiredHeading!==null)this.heading=turnToward(this.heading,this.motor.desiredHeading,1-Math.exp(-dt*12));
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
    if (player.moving > 0.3 && !this.hold && !input.gear) {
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
  }
}
