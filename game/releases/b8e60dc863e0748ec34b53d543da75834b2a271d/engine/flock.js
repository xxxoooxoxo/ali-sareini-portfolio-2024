import * as THREE from 'three';
import { hash, smooth } from './look.js';

// One draw for the flock. Each bird has a folded tail, faceted breast and
// two wing joints. The outer feathers lag the elbow on the recovery stroke.
export function addFlock(world, from, to, { water = false, count = 6, onLift = () => {} } = {}) {
  const size = water ? 1.5 : 1;
  const plumage = water ? [0x96a9b1, 0xf7f1d9, 0xc8d3d2, 0x37454c] : [0x524b4b, 0x434341, 0x89796e, 0x332e2c];
  const [breast, head, feather, tip] = plumage;
  const points = [], colors = [], indices = [];
  const point = (x, y, z, color, wing = 0) => {
    colors.push(...new THREE.Color(color).toArray());
    return points.push({x,y,z,wing}) - 1;
  };
  function patch(color, a,b,c,d, wing = 0) {
    const start = points.length;
    for (const p of [a,b,c,d]) point(p[0],p[1],p[2],color,wing);
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  function oval(y,z,rx,ry,rz,color) {
    const top = point(0,y+ry,z,color), base = point(0,y-ry,z,breast);
    for (let j=0; j<6; j++) {
      const a = j*Math.PI/3;
      const i = point(Math.cos(a)*rx,y,z+Math.sin(a)*rz,color);
      const next = j === 5 ? base+1 : i+1;
      indices.push(top,i,next, base,next,i);
    }
  }
  oval(0,0,.105,.115,.23,breast);
  oval(.116,.14,.075,.083,.082,head);
  patch(0xecaa54,[-.042,.113,.19],[0,.14,.19],[.042,.113,.19],[0,.098,.295]);
  patch(tip,[-.075,.03,-.11],[.075,.03,-.11],[.106,.064,-.31],[-.106,.064,-.31]);
  for (const side of [-1,1]) {
    const a = [.061*side,.04,.092], b = [.31*side,.065,.055];
    const c = [.30*side,.015,-.15], d = [.06*side,.02,-.136];
    patch(feather,a,b,c,d,side);
    patch(tip,b,[.58*side,0,-.07],[.46*side,-.005,-.118],c,side);
    if (!water) patch(0xa35c47,[side*.04,-.04,.03],[side*.064,-.04,.03],[side*.063,-.145,.09],[side*.039,-.145,.03]);
  }
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(count*points.length*3),3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position',position);
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(Array(count).fill(colors).flat(),3));
  geometry.setIndex(Array.from({length:count},(_,i)=>indices.map(n=>n+i*points.length)).flat());
  const flock = new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  flock.frustumCulled = false; flock.userData.noShot = true;
  flock.name = water ? 'Bay gulls' : 'Lawn pigeons';
  world.scene.add(flock);

  const birds = Array.from({length:count},(_,i) => ({
    x: Math.sin(i*2.4)*(.85+i*.23), z: Math.cos(i*2.4)*(.82+i*.26),
    delay: hash(i,3,1)*.34, duration: (water ? 4.6 : 3.4)+hash(i,2,4)*.85,
    height: (water ? 1.5 : 4.2)+hash(i,5,1)*1.8, size: size*(.86+.22*hash(i,1,4)),
  }));
  const delta = to.clone().sub(from), side = new THREE.Vector3(delta.z,0,-delta.x).normalize();
  const here = new THREE.Vector3(), pose = new THREE.Object3D(), vertex = new THREE.Vector3();
  let elapsed = -1, returning = false, rest = 0;
  function lift() {
    if (elapsed >= 0) return;
    elapsed = 0;
    onLift();
  }
  world.ticks.push((time,dt) => {
    const home = returning ? to : from;
    const distance = Math.hypot(world.you.x-home.x,world.you.z-home.z);
    if (elapsed < 0) {
      rest += dt;
      if (!water && rest > .65 && distance < 5.5) lift();
      if (water && returning && rest > 5) lift();
    }
    if (elapsed >= 0) elapsed += dt;
    let landed = true;
    birds.forEach((bird,i) => {
      const u = THREE.MathUtils.clamp((elapsed-bird.delay)/bird.duration,0,1);
      if (u < 1) landed = false;
      const angle = Math.PI*u, arch = Math.sin(angle), direction = returning ? -1 : 1;
      const spread = smooth(0,.065,u)*(1-smooth(.92,1,u));
      const curve = water ? 4 : -4;
      here.copy(home).addScaledVector(delta,u*direction).addScaledVector(side,curve*arch);
      here.x += bird.x; here.z += bird.z;
      here.y = water ? .12+.045*Math.sin(time*2+i) : world.ground(here.x,here.z)+.16;
      here.y += bird.height*arch;
      const turn = curve*Math.PI*Math.cos(angle);
      const yaw = Math.atan2(direction*delta.x+side.x*turn,direction*delta.z+side.z*turn);
      const face = i*2.4+.38*Math.sin(time*.56+i), bank = Math.sin(angle)*.32*direction;
      const bob = water ? 0 : Math.max(0,Math.cos(time*3.2+i))**8;
      pose.position.copy(here);
      pose.rotation.set(-.36*Math.cos(angle)*spread+.6*bob*(1-spread),
        face+Math.atan2(Math.sin(yaw-face),Math.cos(yaw-face))*spread,bank,'YXZ');
      pose.scale.setScalar(bird.size); pose.updateMatrix();
      const phase = (water ? 12 : 22)*time + i*1.4;
      const stroke = water ? .74-.55*arch : .93;
      const elbow = .15 + Math.sin(phase)*stroke, wrist = Math.sin(phase-.88)*stroke;
      const ex = Math.cos(elbow), ey = Math.sin(elbow), wx = Math.cos(wrist), wy = Math.sin(wrist);
      points.forEach(({x,y,z,wing},j) => {
        if (wing) {
          const span = Math.abs(x)-.06, upper = Math.min(span,.25), outer = span-upper;
          x = wing*(.06 + spread*(upper*ex+outer*wx)+(1-spread)*.048);
          y += spread*(upper*ey+outer*wy) - (1-spread)*span*.1;
          z -= (1-spread)*span*.46;
        }
        vertex.set(x,y,z).applyMatrix4(pose.matrix);
        position.setXYZ(i*points.length+j,vertex.x,vertex.y,vertex.z);
      });
    });
    position.needsUpdate = true;
    if (landed) { returning = !returning; elapsed = -1; rest = 0; }
  });
  return lift;
}
