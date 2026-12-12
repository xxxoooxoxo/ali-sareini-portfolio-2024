// Chapter 3. The presenters stand between the two screens on the long wall.
// All measurements are metres, with the audience facing north (-Z).
import * as THREE from 'three';
import { rgb, addLight, drawTex } from '../engine/look.js';
import { World } from '../engine/world.js';
import { Bake } from '../engine/bake.js';
import { Figure } from '../engine/figure.js';
import { memories, wardrobe } from '../story.js';
import { placeRadio } from '../engine/portable-radio.js';
import { addPickup } from '../engine/interactions.js';
import { hall, scenery, lit, basic, NORTH } from './yc-room.js';
import { audience } from './yc-audience.js';
import { demoDeck } from './yc-demo.js';

const RISER = { width: 6.4, front: -10.48, top: .28 };
const PITCH_Z = -11.43;

function pitch(world) {
  const amayr = new Figure({
    ...wardrobe.yc, portrait:'amayr', height:1.91, hairStyle:'short', hair:[23,21,20],
    skin:[154,99,69], bottom:[30,59,94], idleStyle:'relaxed',
  });
  amayr.place(-.085,RISER.top,PITCH_Z,-.035);
  amayr.root.name = 'Amayr';
  world.scene.add(amayr.root);
  world.post(-.085,PITCH_Z,.29,1.94);

  const mic = new THREE.Group(), black=lit(0x171b21);
  mic.name='YC microphone';
  mic.add(new THREE.Mesh(new THREE.CylinderGeometry(.021,.016,.214,12),black));
  const windscreen=new THREE.Mesh(new THREE.SphereGeometry(.039,12,9),lit(0x2b3036));
  windscreen.position.y=.141; windscreen.scale.y=1.17; mic.add(windscreen);
  const flag=new THREE.Mesh(new THREE.BoxGeometry(.069,.062,.062),basic(0xf76a12));
  flag.position.y=.076; mic.add(flag);
  const letter=new THREE.Mesh(new THREE.PlaneGeometry(.054,.054),basic(0xffffff,{map:drawTex(64,64,g=>{
    g.fillStyle='white'; g.font='bold 58px Arial'; g.fillText('Y',12,54);
  }),transparent:true}));
  letter.position.set(0,.076,.038); mic.add(letter);
  amayr.root.add(mic);
  const live = amayr.bones?.RightHand?.isBone === true;
  const hand = live ? amayr.bones.RightHand : amayr.arms[0].hand;
  const palm = new THREE.Vector3(), grip = new THREE.Vector3(.038,.052,-.018);
  function speak(t) {
    if (amayr.root.userData.recoiling) return;
    amayr.idle(t);
    const beat=Math.sin(2.5*t), turn=Math.sin(t*.84);
    amayr.head.rotateY(.17*turn);
    if (live) {
      const h=amayr.localJoint('Head');
      amayr.reach('Right',[-.17+.022*turn,h.y-.186+.012*beat,h.z+.268]);
      amayr.reach('Left',[.223+.048*turn,h.y-.313+.063*beat,.267+.045*beat]);
      amayr.aim(amayr.bones.LeftHand,[-.4,.55,.24]);
      for (const name of ['RightHandIndex1','RightHandIndex2','RightHandIndex3']) amayr.bones[name].rotateX(.87);
      amayr.bones.RightHandThumb2.rotateX(.48);
    } else {
      amayr.arms[0].shoulder.rotation.x=-.45; amayr.arms[0].elbow.rotation.x=-2.1;
    }
    hand.getWorldPosition(palm);
    mic.position.copy(amayr.root.worldToLocal(palm)).add(grip);
    mic.rotation.set(-.43,0,-.24);
  }
  speak(0);
  world.ticks.push(speak);
}

function stage(world, kit, bake, demo, {wood,trim}) {
  const {box,panel,post}=kit, {width,front,top}=RISER;
  const black=lit(0x23242a), silver=lit(0xb3b3af);
  const depth=front-NORTH;
  box(wood,width,top-.045,depth,0,(top-.045)/2,NORTH+depth/2);
  box(black,width+.01,.045,depth+.01,0,top-.0225,NORTH+depth/2);
  box(silver,width,.022,.022,0,top-.051,front+.011);
  box(black,width,.048,.02,0,.026,front+.011);
  bake.contact(-width/2,front,width/2,front,.6,.46,.023);
  for(const x of [-.65,-.085]) {
    box(trim,.16,.005,.028,x,top+.003,PITCH_Z+.12);
    box(trim,.027,.005,.09,x,top+.003,PITCH_Z+.152);
  }

  const projection = basic(0xffffff,{map:demo.screen});
  projection.name = 'Demo Day projection';
  const glass = basic(0xa6e0fb,{transparent:true,opacity:.42,depthWrite:false,side:THREE.DoubleSide});
  for (const s of [-1,1]) {
    const x = s*4.53;
    box(black,5.32,2.91,.082,x,2.46,NORTH+.29);
    box(black,5.42,.073,.124,x,1.005,NORTH+.29);
    box(trim,5.44,.094,.12,x,3.96,NORTH+.29);
    panel(projection,5.17,2.75,x,2.46,NORTH+.338);
    bake.pool(x,NORTH+1.07,2.66,[145,204,248],.20,.021);

    // Angled glass prompters on telescoping stands, flanking the founders.
    const px=s*1.48-.20, z=front-.32;
    post(black,.149,.032,px,top+.016,z);
    post(black,.013,1.30,px,top+.66,z);
    post(black,.024,.07,px,top+.91,z);
    box(black,.116,.031,.076,px,top+1.295,z);
    const yaw=-s*.77, lean=-.69;
    const pane = new THREE.Mesh(new THREE.BoxGeometry(.44,.35,.009),glass);
    pane.rotation.set(lean,yaw,0,'YXZ'); pane.position.set(px,top+1.435,z); world.scene.add(pane);
    const outline = new THREE.EdgesGeometry(pane.geometry);
    const edge = new THREE.LineSegments(outline,new THREE.LineBasicMaterial({color:0xe2f8ff,transparent:true,opacity:.75}));
    pane.add(edge); world.post(px,z,.12,1.52);
  }
  // A small white equipment stand and the orange foam wedges beside the speaker.
  box(trim,.54,.033,.41,1.32,top+.97,-12.09);
  post(silver,.034,.94,1.32,top+.47,-12.09);
  box(trim,.49,.047,.33,1.32,top+.03,-12.09);
  const wedge=new THREE.ConeGeometry(.108,.125,4).rotateY(Math.PI/4);
  const orange=lit(0xff6413,{emissive:0x582000});
  for (const x of [1.15,1.32,1.49]) kit.put(wedge,orange,1,1,1,x,top+1.05,-12.09);
  world.post(1.32,-12.09,.28,1.09);

  // The deck control lives beside the stage. Both projectors and the laptop
  // sample the same canvas through the entire slide and live-demo cycle.
  const x=-3.79, z=-10.93;
  box(black,1.05,.063,.61,x,.94,z);
  for (const s of [-1,1]) box(silver,.07,.92,.49,x+s*.42,.46,z);
  box(silver,.50,.023,.34,x,.988,z);
  box(black,.50,.29,.026,x,1.14,z-.157);
  panel(projection,.466,.245,x,1.145,z-.141);
  for (let i=0;i<5;i++) box(black,.41,.004,.025,x,1.002,z-.085+.032*i);
  world.wall(x-.54,x+.54,z-.32,z+.32,1.26);
  world.interactions.push({x,y:1.49,z,r:2.42,get label(){return demo.prompt;},act:demo.next});
  pitch(world);
}

function greenRoom(world, kit, demo, inventory, {wood,trim}) {
  const {box,panel}=kit;
  const steel=lit(0x84868b), tray=lit(0x404349), cap=basic(0xff610c);
  for(const z of [12,-8]) {
    const pad=demo.sketchpad(z);
    box(steel,.105,1.47,2.91,12.45,1.61,z);
    panel(basic(0xffffff,{map:pad.sheet}),2.84,1.39,12.389,1.61,z,-Math.PI/2);
    box(tray,.18,.035,2.79,12.335,.925,z);
    for (const s of [-1,1]) {
      box(steel,.064,.92,.059,12.45,.46,z+s*1.18);
      box(steel,.68,.063,.1,12.45,.074,z+s*1.18);
    }
    world.wall(12,12.8,z-1.49,z+1.49,2.36);
    world.interactions.push({
      x:12.36, y:1.65, z, r:2.15,
      get label() {
        if (!inventory?.has('yc-marker')) return null;
        return pad.drawn ? 'Erase sketch' : 'Draw on whiteboard';
      },
      act:pad.toggle,
    });
  }
  const pen=new THREE.Group();
  pen.add(new THREE.Mesh(new THREE.CylinderGeometry(.029,.029,.224,8),trim));
  const tip=new THREE.Mesh(new THREE.CylinderGeometry(.034,.034,.09,8),cap);
  tip.position.y=.117; pen.add(tip);
  pen.position.set(12.29,.977,12.54); pen.rotation.x=Math.PI/2;
  addPickup(world,inventory,'yc-marker',pen,'Take whiteboard marker');

  // Check-in along the back wall, behind the last row of seats.
  box(wood,3,.075,.76,5.34,.825,12.69);
  for (const x of [4.05,6.63]) box(tray,.087,.8,.64,x,.4,12.69);
  for (const x of [4.11,4.51,4.91,5.31]) {
    box(trim,.26,.045,.33,x,.886,12.66);
    box(cap,.26,.006,.075,x,.912,12.53);
  }
  world.wall(3.81,6.87,12.28,13.08,1.27);
  placeRadio(world,6.08,.864,12.62,Math.PI+.22);
}

/** @param {import('../engine/world.js').ChapterEvents} [events] */
export function buildYc({inventory}={}) {
  const world=new World(), {scene}=world, bake=new Bake(world), kit=scenery(world);
  scene.background=rgb(216,219,217);
  scene.fog=new THREE.Fog(rgb(189,202,210),11,62);
  addLight(scene,[158,156,155],[115,113,109],[-.49,.93,.52]);
  world.peopleFill=[29,31,36];
  world.indoorCamera={distance:4.6,ceiling:3.35};
  world.ceiling=4.16;
  world.shadow={range:24,size:2048,soft:4,keepPainted:true};
  world.contact=.31;
  world.grade={multiply:[251,249,248],add:[4,5,7]};
  // The low riser is a single walkable step. No railing across the pitch.
  world.ground=(x,z)=>Math.abs(x)<RISER.width/2 && z<RISER.front ? RISER.top : 0;
  const materials=hall(world,kit,bake), demo=demoDeck(world);
  stage(world,kit,bake,demo,materials);
  greenRoom(world,kit,demo,inventory,materials);
  audience(world,kit,bake);
  kit.finish(); bake.build();

  world.spots=memories.yc.map(({at:[x,z],within:r,text})=>({x,z,r,text}));
  world.start={x:-4.28,z:8.61,heading:Math.PI,camYaw:1.47,camPitch:-.134};
  world.opening={
    actor(ali,time) {
      ali.place(-.65,RISER.top,PITCH_Z-.10,-.17).idle(time);
      ali.head.rotateY(-.09+.16*Math.sin(time*.92));
    },
    pos:[.23,1.585,3.85], look:[.018,1.665,PITCH_Z], portraitLook:[-.35,1.44,PITCH_Z],
    drift:[.34,.012,-.53], lookDrift:[-.04,-.018,0],
    seconds:6.2, stroll:0, fov:12.3, wideZoom:1.21,
  };
  world.exit={x:2.56,z:-11.65,r:.78,lowerBy:1.04};
  return world;
}
