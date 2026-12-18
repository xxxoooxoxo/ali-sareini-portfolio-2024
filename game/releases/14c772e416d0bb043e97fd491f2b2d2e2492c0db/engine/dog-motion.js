import { PET_SECONDS } from './petting.js';

// The bind poses use +Z forward, +Y up. Solve in each leg's vertical plane
// so that an elbow can fold without rotating the sole of the supporting paw.
const clamp = t => Math.min(1, Math.max(0, t));
const ease = t => clamp(t) ** 2 * (3 - 2 * clamp(t));
const angle = (a, b) => Math.atan2(b.z-a.z, a.y-b.y);

export function dogLeg(bones, side, front) {
  const top = bones[(front ? 'arm' : 'thigh')+side];
  const lower = bones[(front ? 'elbow' : 'knee')+side];
  const ankle = front ? null : bones['hock'+side];
  const paw = bones[(front ? 'front' : 'back')+side];
  const a = top.position, b = lower.position, c = (ankle || paw).position;
  const origin = {y:0,z:0};
  const first = angle(origin,b), second = angle(origin,c);
  const l1 = Math.hypot(b.y,b.z), l2 = Math.hypot(c.y,c.z);
  const y = b.y+c.y, z = b.z+c.z;
  const height = a.y;

  return function place(lift, reach, pitch, bob) {
    top.position.y = height+bob;
    const dy = y+lift-bob, dz = z+reach;
    const d = Math.max(.001,Math.hypot(dy,dz));
    const bend = Math.acos(Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))));
    const upper = Math.atan2(dz,-dy) + (front ? -bend : bend);
    const fore = Math.atan2(dz-l1*Math.sin(upper), -dy-l1*Math.cos(upper));
    top.rotation.x = first-upper;
    lower.rotation.x = second-fore-top.rotation.x;
    if (ankle) ankle.rotation.x = fore-second;
    paw.rotation.x = pitch + (ankle ? 0 : fore-second);
  };
}

export function dogMotion(bones, sitting) {
  const front = [-1,1].map(side => dogLeg(bones,side,true));
  const back = sitting ? [] : [-1,1].map(side => dogLeg(bones,side,false));
  const head = bones.head, neck = bones.neck;
  const chestHeight = bones.chest.position.y;
  const tails = Array.from({length:6},(_,i)=>bones['tail'+i]);

  return function pose(t, pet = null, distance = null) {
    const elapsed = pet?.elapsed ?? PET_SECONDS, remaining = PET_SECONDS-elapsed;
    const turn = pet?.turn ?? 0;
    const attention = pet ? ease(pet.age/.22)*ease(remaining/.39) : 0;
    const reach = ease((elapsed-.06)/.42)*ease((remaining-.02)/.42);
    const nudge = pet ? reach*pet.stroke : 0;
    const raise = ease((elapsed-.12)/.32)*ease((remaining-.20)/.36);
    const breath = Math.sin(2.8*t);
    const bob = .005*breath;
    bones.chest.position.y = chestHeight+bob;
    neck.rotation.y = turn*.30*attention;
    neck.rotation.x = -.083*attention;
    head.rotation.set(-.20*attention+.066*nudge,turn*.70*attention,.28*attention+.05*nudge,'YXZ');
    bones.jaw.rotation.x = .032 + .026*Math.sin(t*6.4) + .045*attention;
    for (let i=0; i<2; i++) {
      const side = 2*i-1;
      const flick = Math.max(0,Math.sin(1.82*t+side))**20;
      bones['ear'+side].rotation.set(-.14*flick-.07*attention,0,side*(.15*attention-.13*flick));
    }
    tails.forEach((tail,i) => {
      const amplitude = sitting ? .47 : 1;
      tail.rotation.y = amplitude*(.077*Math.sin(3.7*t-i*.54) + .205*attention*Math.sin(13*t-i*.46));
    });

    if (distance === null) {
      // Lift at the elbow before extending the wrist. Ease back through
      // the same arc so the pads land flat and the other paw stays planted.
      const offer = ease((elapsed-.23)/.42)*ease((remaining-.24)/.44);
      front[0](.28*raise, .34*offer, .78*raise-.49*offer, bob);
      front[1](0,0,0,bob);
      return reach;
    }

    // Distance along the path drives a four-beat walk. During stance each
    // paw travels backwards at exactly the rate the body moves forwards.
    const step = phase => {
      const u = phase % 1, duty = .6, swing = clamp((u-duty)/(1-duty));
      const lift = Math.sin(Math.PI*swing)**2;
      const reach = u<duty ? .5-u/duty : ease(swing)-.5;
      return [.084*lift,.24*reach,.23*lift,bob];
    };
    for (let i=0;i<2;i++) {
      const phase = distance/.4+i*.5;
      front[i](...step(phase));
      back[i](...step(phase+.23));
    }
  };
}
