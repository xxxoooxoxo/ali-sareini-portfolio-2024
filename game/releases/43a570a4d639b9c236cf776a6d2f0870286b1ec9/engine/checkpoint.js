import * as THREE from 'three';
import { drawTex, smooth } from './look.js';

let lightMap;
const beaconGeometry = new THREE.OctahedronGeometry(.38);
const beaconMaterial = new THREE.MeshLambertMaterial({ color: 0xffc750, emissive: 0xa97627, flatShading:true, fog:false });
const column = new THREE.CylinderGeometry(1,1,1,32,1,true);

// Each chapter has one keepsake. Give it its own tiny glint so a closer
// radio or bike can't steal the marker. Walls still occlude it.
export function markSouvenir(world) {
  const item = world.interactions.find(action => action.kind === 'souvenir' && action.label);
  if (!item) return;
  const map = drawTex(24,24,g => {
    const layers = /** @type {const} */ ([[11,'#152f31'],[8,'#8ff1d5'],[4,'#ffffdf']]);
    for (const [size, color] of layers) {
      g.fillStyle = color;
      for (let j = -size; j <= size; j++) {
        const width = Math.max(1, Math.round(size*(1-Math.abs(j)/size)**3));
        g.fillRect(12-width,12+j,width*2,1);
      }
    }
  });
  map.magFilter = THREE.NearestFilter;
  const mark = new THREE.Sprite(new THREE.SpriteMaterial({map, transparent:true, depthWrite:false, fog:false}));
  mark.name = 'Souvenir glint';
  mark.userData.noShot = true;
  world.scene.add(mark);
  world.ticks.push(t => {
    mark.visible = Boolean(item.label);
    if (!mark.visible) return;
    const distance = Math.hypot(item.x-world.you.x,item.z-world.you.z);
    const pulse = .94 + .10*Math.sin(t*3);
    mark.scale.setScalar(Math.min(1.2,.42 + .03*distance)*pulse);
    mark.position.set(item.x,item.y + .09*Math.sin(t*2),item.z);
  });
}

// The edge of the light is the actual walk-in trigger. On the last chapter
// it sits at the driver's door and the beacon hangs above the car.
export function addCheckpoint(world) {
  if (!world.exit) return;
  lightMap ??= drawTex(4,64,g => {
    const glow = g.createLinearGradient(0,64,0,0);
    glow.addColorStop(0,'#ffcd63cc'); glow.addColorStop(.045,'#ffbc4bba');
    glow.addColorStop(.08,'#ffa63a5c'); glow.addColorStop(.50,'#ffbd4d25'); glow.addColorStop(1,'#ffcc6900');
    g.fillStyle = glow; g.fillRect(0,0,4,64);
  });
  lightMap.wrapT = THREE.ClampToEdgeWrapping;
  const { x,z,r } = world.exit, base = world.ground(x,z);
  const mat = new THREE.MeshBasicMaterial({ map:lightMap, transparent:true, depthWrite:false,
    side:THREE.DoubleSide, fog:false });
  mat.forceSinglePass = true;
  const group = new THREE.Group(), ring = new THREE.Mesh(column,mat);
  group.name = 'Chapter checkpoint'; group.userData.noShot=true;
  ring.position.set(x,base+.68,z); ring.scale.set(r,1.28,r); ring.renderOrder = 62;
  const beacon = new THREE.Mesh(beaconGeometry,beaconMaterial);
  const car = world.drive?.car;
  beacon.position.set(car?.position.x ?? x, car ? car.position.y+2.4 : base+2.1, car?.position.z ?? z);
  const height = beacon.position.y;
  group.add(ring,beacon); world.scene.add(group);
  world.ticks.push(time => {
    group.visible = !world.drive?.motor;
    const lower = world.exit.lowerBy ?? 0;
    const near = lower ? 1-smooth(10,18,Math.hypot(world.you.x-x,world.you.z-z)) : 0;
    beacon.position.y = height - lower*near + .13*Math.sin(time*2.1);
    beacon.rotation.y = time*1.55;
    mat.opacity = .81+.13*Math.sin(time*2.1);
  });
}
