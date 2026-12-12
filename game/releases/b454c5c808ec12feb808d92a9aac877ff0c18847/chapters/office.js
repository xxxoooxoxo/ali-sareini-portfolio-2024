// Chapter 5. Coordinates follow the office plan in metres, with north at -Z.
import * as THREE from 'three';
import { World } from '../engine/world.js';
import { addLight, drawTex, rgb, smooth } from '../engine/look.js';
import { Figure } from '../engine/figure.js';
import { addPickup } from '../engine/interactions.js';
import { memories } from '../story.js';
import { furnishOffice } from './office-model.js';

function layout(world) {
  // Elevator, kitchen alcove, terrace windows and the conference partition.
  world.wall(0, 2.93, -8.1, 0);
  world.wall(2.93, 17.6, 0, .2);
  world.wall(2.93, 6.38, -8.1, -7.34);
  world.wall(6.38, 8.05, -8.3, -8.03);
  world.wall(7.97, 8.13, -8.1, -7.1);
  world.wall(8.05, 17.6, -7.3, -7.1);
  world.wall(17.48, 17.7, -7.1, 0);
  world.wall(13.72, 13.88, -7.1, -1.53);
  world.wall(13.72, 13.88, -.66, 0);
  world.wall(13.82, 14.66, -.7, -.63); // the open door
  world.wall(12.08, 13.12, -6.97, -5.73, 2.24);
  world.wall(10.25, 11.75, -6.73, -5.97, 1.35);
  world.wall(11.36, 11.85, -2.9, -1.32, 1.98); // whiteboard
  world.wall(8.3, 9.7, -.43, -.11, 1.9);
  world.wall(3.9, 6.1, -1, -.18, .99);
  world.wall(4.65, 5.75, -1.92, -1.38, .42);
  world.post(12.75, -3.4, .25, 1.6);
  world.post(9.65, -6.7, .23, 1.53);
  // Main desk pod, its chairs and the separate desk by the booth.
  world.wall(6.45, 9.55, -5.25, -4.5, 1.36);
  world.wall(6.45, 9.55, -3, -2.25, 1.36);
  world.wall(5.65, 6.4, -4.5, -3, 1.36);
  world.wall(9.6, 10.35, -4.5, -3, 1.36);
  world.post(8.8, -5.63, .32, 1.17); // Ali's chair
  world.post(11, -5.58, .32, 1.17); // spare seat
  world.wall(14.4, 16.96, -5.06, -2.04, 1.03);
  world.post(15.68, -1.66, .29, 1.02);
  world.post(15.68, -5.45, .29, 1.02);
}

// Use the game's character kit. The pod has two facing rows and one seat at
// each end. Ali sits beside Barna when he returns from the elevator.
const team = [
  { name:'Barna', role:'Product', x:7.2, z:-5.63, yaw:0,
    look:{ build:'f', height:1.68, face:0, hairStyle:'long', skin:[210,157,125], topStyle:'shirt', top:[43,42,58] } },
  { name:'Sam', role:'GTM & Partnerships', x:10.73, z:-3.75, yaw:-Math.PI/2,
    look:{ face:1, hairStyle:'parted', skin:[197,147,110], topStyle:'blazer', top:[34,47,66] } },
  { name:'Amayr', role:'Cofounder & CEO', x:8.8, z:-1.87, yaw:Math.PI,
    look:{ face:0, hairStyle:'wavy', skin:[168,119,88], topStyle:'blazer', top:[39,58,94], inner:[207,219,232] } },
  { name:'Cole', role:'Engineering', x:7.2, z:-1.87, yaw:Math.PI,
    look:{ face:3, hairStyle:'quiff', hair:[88,55,38], glasses:true, skin:[221,176,147], top:[49,85,134] } },
  { name:'Matthew', role:'Engineering', x:5.27, z:-3.75, yaw:Math.PI/2,
    look:{ face:2, hairStyle:'short', glasses:true, skin:[193,136,96], topStyle:'shirt', top:[48,47,46] } },
];

function coworkers(world) {
  for (const {name,role,x,z,yaw,look} of team) {
    const person = new Figure({ hair:[33,26,24], bottomStyle:'jeans', bottom:[53,59,70], ...look });
    person.place(x, .014, z, yaw).sitOn(.495,'typing');
    person.root.name = name;
    world.scene.add(person.root);
    world.post(x, z, .32, 1.17);
    // Turn and nod without disturbing the seated pose or making up dialogue.
    const head = person.head, rest = head?.isBone === true ? head.quaternion.clone() : null;
    let remaining = 0, turn = 0;
    world.interactions.push({
      x, y:1.68, z, r:1.27, kind:'teammate', label:'Say hi to '+name,
      act(player) {
        const angle = Math.atan2(player.pos.x-x, player.pos.z-z) - yaw;
        turn = Math.sign(Math.sin(angle)) * Math.min(1.12, Math.acos(Math.cos(angle)));
        remaining = 1.65;
        world.announce(name, role);
      },
    });
    world.ticks.push((_,dt) => {
      if (!rest || remaining <= 0 || person.root.userData.recoiling) return;
      remaining = Math.max(0, remaining-dt);
      const amount = smooth(0,.36,remaining)*smooth(0,.36,1.65-remaining);
      head.quaternion.copy(rest);
      head.rotateY(turn*amount);
      head.rotateX((.13*Math.cos(remaining*8)-.14)*amount);
    });
  }
}

function badge(world, inventory) {
  const pass = new THREE.Group();
  const face = drawTex(96, 144, g => {
    g.fillStyle = '#fff5dd'; g.fillRect(0,0,96,144);
    g.fillStyle = '#0a3856'; g.fillRect(0,0,96,39);
    g.fillStyle = '#fff'; g.font = 'bold 18px sans-serif'; g.fillText('Nautilus',10,27);
    g.fillStyle = '#12899c'; g.fillRect(10,50,32,42);
    g.fillStyle = '#284657'; g.font = 'bold 21px monospace'; g.fillText('410',47,77);
    for (let i=0; i<20; i++) g.fillRect(10+i*4,108,1+i%3,20);
  });
  const card = new THREE.Mesh(new THREE.PlaneGeometry(.135,.202), new THREE.MeshBasicMaterial({map:face}));
  card.rotation.x = -Math.PI/2;
  const strap = new THREE.Mesh(new THREE.TorusGeometry(.073,.011,5,16), new THREE.MeshBasicMaterial({color:0x37bcb6}));
  strap.rotation.x = Math.PI/2;
  strap.position.z = -.165;
  pass.add(card,strap);
  pass.rotation.y = -.33;
  pass.position.set(15.31,.787,-2.19);
  addPickup(world, inventory, 'office-badge', pass, 'Pick up Nautilus badge', 1.45);
}

function workstation(world) {
  // The existing code editor faces north. On release, light up that screen
  // and the team display across the pod with the same animated status.
  const map = drawTex(256,112, () => {});
  const material = new THREE.MeshBasicMaterial({map});
  const screens = new THREE.Group();
  for (const [x,y,z,w,h] of [[8.8,1.13,-4.715,.79,.33],[9,1.48,-.39,1.38,.76]]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
    panel.position.set(x,y,z);
    panel.rotation.y = Math.PI;
    screens.add(panel);
  }
  screens.visible = false;
  world.scene.add(screens);
  let elapsed = 0;
  world.exit = { x:8.8, z:-6.31, r:.54, manual:true };
  const ship = {
    x:8.8, y:1.44, z:-5.22, r:1.72, label:'Ship an update',
    act() {
      ship.label = null;
      screens.visible = true;
      world.exit = null;
      world.cue('launch');
    },
  };
  world.interactions.push(ship);
  world.ticks.push((_,dt) => {
    if (!screens.visible || elapsed >= 1.6) return;
    elapsed += dt;
    const g = map.image.getContext('2d');
    g.fillStyle = '#102c40'; g.fillRect(0,0,256,112);
    g.fillStyle = '#83ffe4'; g.font = 'bold 18px monospace'; g.fillText('NAUTILUS',18,28);
    g.fillStyle = '#fff4de'; g.font = 'bold 24px monospace';
    g.fillText(elapsed >= 1.6 ? 'Update shipped' : 'Shipping…',18,64);
    g.fillStyle = '#255673'; g.fillRect(18,83,220,9);
    g.fillStyle = '#65edcc'; g.fillRect(18,83,220*smooth(0,1.6,elapsed),9);
    map.needsUpdate = true;
    if (elapsed >= 1.6) {
      world.cue('bell');
      world.announce('Update shipped', 'Nautilus · The end, so far');
    }
  });
}

/** @param {import('../engine/world.js').ChapterEvents} [events] */
export function buildOffice({ inventory } = {}) {
  const world = new World(), { scene } = world;
  scene.background = rgb(167,214,240);
  scene.fog = new THREE.Fog(0xd6e5ea, 18, 107);
  world.far = 145;
  world.shadow = false;
  addLight(scene, [177,181,191], [94,80,65], [-3,6,4]);
  world.ground = () => .014;
  world.fov = 76;
  world.ceiling = 3.05;
  world.playerRadius = .27;
  world.indoorCamera = { distance:2.55, ceiling:2.47 };
  world.start = { x:4.18, z:-3.65, heading:1.74, camYaw:.17, camPitch:-.16 };
  world.opening = { pos:[3.43,1.65,-1.58], look:[8.55,1.1,-2.77], drift:[.4,.12,-.26],
    seconds:4.5, stroll:0, fov:59, wideZoom:1 };
  world.spots = memories.office.map(({at:[x,z],within,text}) => ({x,z,r:within,text}));
  const door = new THREE.Group();
  door.name = 'Porthole door';
  scene.add(door);
  world.ready = furnishOffice(scene, door);
  world.ticks.push((_,dt,player) => {
    const distance = Math.hypot(player.pos.x - 13.8, player.pos.z + 1.1);
    const angle = -Math.PI/2 * (1-smooth(.98,2.2,distance));
    if (angle < door.rotation.y) door.rotation.y = angle;
    else door.rotation.y += (angle - door.rotation.y)*(1 - Math.exp(-dt*6));
  });
  layout(world);
  coworkers(world);
  badge(world, inventory);
  workstation(world);
  return world;
}
