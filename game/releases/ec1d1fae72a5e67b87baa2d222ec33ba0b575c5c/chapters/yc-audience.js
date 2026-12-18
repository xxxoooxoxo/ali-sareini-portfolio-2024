import * as THREE from 'three';
import { Figure } from '../engine/figure.js';
import { hash, drawTex } from '../engine/look.js';
import { chestHeight } from '../engine/combat.js';
import { bakedBystander, bakeBraceOffsets } from '../engine/crowd-reactions.js';
import { lit, basic } from './yc-room.js';
import { badge } from './yc-textures.js';

const skins=[[209,161,127],[162,106,73],[231,191,156],[114,77,57],[193,144,97]];
const hair=[[37,29,25],[76,51,38],[143,106,70],[28,25,26],[106,97,89]];
const tops=[
  [37,48,64],[32,33,39],[62,65,72],[48,60,86],[100,65,45],[49,81,73],
  [191,161,132],[137,157,181],[82,99,126],[83,58,60],[223,217,202],[67,62,53],
  [43,43,50],[119,59,43],[97,104,98],[227,201,190],[24,37,50],
];
const trousers=[[35,37,41],[57,74,96],[115,94,75],[46,49,58],[69,76,85],[169,149,120]];

function guest(id) {
  const pick=(a,n)=>a[Math.floor(hash(id,n,19)*a.length)];
  const woman=hash(id,1,19)<.29;
  return new Figure({
    variant:id, build:woman?'f':'m', height:1.61+.30*hash(id,2,19), face:id%4,
    physique:pick(['regular','slim','stocky','regular','tall'],3), skin:pick(skins,4),
    hair:pick(hair,5), hairStyle:pick(woman?['bob','bun','long','tied']:
      ['crop','parted','swept','receding','short','wavy','quiff','cap','bald'],6),
    glasses:hash(id,7,19)<.21, top:pick(tops,8), topStyle:pick(['shirt','jacket','blazer','tee','cardigan'],9),
    bottom:pick(trousers,10), shoes:pick([[36,34,31],[208,204,195],[86,61,44]],11),
  });
}

// A dense room cannot afford a draw and skeleton update for every garment.
// Bake the posed vertices once. Retain indices, vertex colours and the head
// shader's blend coordinates so seated guests match the live walkers.
function seatCrowd(world, figures) {
  const batches=new Map(), point=new THREE.Vector3();
  for (const figure of figures) {
    const root=figure.root, parts=[];
    root.updateMatrixWorld(true);
    // The classic-script page uses a multi-material procedural figure.
    if (!root.getObjectByName('People_Body')) { world.scene.add(root); continue; }
    const person=bakedBystander(root.position);
    world.bakedBystanders.push(person);
    world.contacts.push([root.position.x,0,root.position.z,.8]);
    const anchor=new THREE.Group();
    anchor.name='Pedestrian'; anchor.position.copy(root.position);
    anchor.rotation.copy(root.rotation); anchor.scale.copy(root.scale);
    Object.defineProperty(anchor.userData,'frozenRoot',{value:root});
    anchor.userData.chestHeight=chestHeight(root);
    anchor.userData.frozenRanges=[];
    world.scene.add(anchor);
    root.traverse(source=>{
      if (!source.isMesh) return;
      const {material,geometry}=source, count=geometry.attributes.position.count;
      source.skeleton?.update();
      const position=new THREE.BufferAttribute(new Float32Array(3*count),3);
      for (let i=0;i<count;i++) {
        source.getVertexPosition(i,point).applyMatrix4(source.matrixWorld);
        position.setXYZ(i,point.x,point.y,point.z);
      }
      const posed=new THREE.BufferGeometry();
      posed.setAttribute('position',position);
      parts.push({source,mesh:{geometry:posed}});
      if (!batches.has(material)) batches.set(material,{pieces:[],vertices:0,indices:0});
      const batch=batches.get(material);
      const range={first:batch.vertices,count,position:null};
      anchor.userData.frozenRanges.push(range);
      batch.pieces.push({geometry,posed,person,range});
      batch.vertices+=count;
      batch.indices+=geometry.index?.count ?? count;
    });
    bakeBraceOffsets(figure,parts,person);
  }

  for (const [material,{pieces,vertices,indices}] of batches) {
    const merged=new THREE.BufferGeometry(), attrs=pieces[0].geometry.attributes;
    const position=new THREE.BufferAttribute(new Float32Array(vertices*3),3);
    merged.setAttribute('position',position);
    const index=new Uint32Array(indices);
    for (const key of ['uv','color','faceMix','scalpMix']) {
      const a=attrs[key];
      if (a) merged.setAttribute(key,new THREE.BufferAttribute(new a.array.constructor(vertices*a.itemSize),a.itemSize,a.normalized));
    }
    let cursor=0;
    for (const {geometry,posed,range} of pieces) {
      const {first,count}=range;
      range.position=position;
      position.array.set(posed.attributes.position.array,first*3);
      for(const [key,a] of Object.entries(merged.attributes)) {
        if (key!=='position') a.array.set(geometry.attributes[key].array,first*a.itemSize);
      }
      const faces=geometry.index?.array;
      for(let i=0;i<(faces?.length ?? count);i++) index[cursor++]=first+(faces?faces[i]:i);
    }
    merged.setIndex(new THREE.BufferAttribute(index,1));
    merged.computeVertexNormals();
    for (const {person,posed,range} of pieces) person.bind(merged,range.first*3,posed.attributes.braceOffset.array);
    const mesh=new THREE.Mesh(merged,material);
    mesh.name='Demo Day audience'; mesh.userData.noShot=true;
    world.scene.add(mesh);
  }
}

export function audience(world,kit,bake) {
  const {box,panel}=kit;
  const guests=[];
  const seat=lit(0xeeeae4), shell=lit(0xfffefa), feet=lit(0x494845);
  const metal=lit(0xaeb5be), black=lit(0x202331), strap=lit(0x0e664d);
  const back=new THREE.BoxGeometry(.515,.212,.035,8,1,1);
  const p=back.attributes.position;
  for(let i=0;i<p.count;i++) {
    const a=p.getX(i)/.258;
    p.setY(i,p.getY(i)-.017*a*a); p.setZ(i,p.getZ(i)-.054*a*a);
  }
  back.computeVertexNormals();
  const nameTag=basic(0xffffff,{map:badge()});
  const screen=basic(0xffffff,{map:drawTex(128,80,g=>{
    g.fillStyle='#c6dce0'; g.fillRect(0,0,128,80);
    g.fillStyle='#2f414b';g.fillRect(0,0,32,80);
    for(let j=0;j<7;j++) { g.fillStyle=j%3?'#78999d':'#eb8156';g.fillRect(39,12+9*j,42+j%3*12,3); }
  })});
  function chair(x,z) {
    box(seat,.51,.048,.464,x,.442,z-.064);
    kit.put(back,shell,1,1,1,x,.819,z+.235,0,.12);
    for (const s of [-1,1]) {
      box(seat,.037,.93,.038,x+s*.241,.461,z+.182,0,-.045);
      box(seat,.036,.472,.038,x+s*.232,.23,z-.259,0,.125);
      box(feet,.043,.033,.046,x+s*.241,.017,z+.202);
      box(feet,.043,.033,.046,x+s*.232,.017,z-.287);
    }
    box(seat,.46,.042,.03,x,.36,z+.174);
    bake.shadow(x,z,.55,.46,.66,.018);
  }
  function credentials(f) {
    if(f.bones?.Spine2?.isBone!==true)return;
    const chest=f.localJoint('Spine2'), n=f.localJoint('Neck');
    const z=chest.z+.165, y=chest.y-.177;
    const path=[[-.10,n.y,n.z],[-.089,n.y-.07,z-.024],[0,y,z+.022],[.089,n.y-.07,z-.024],[.10,n.y,n.z],
      [.067,n.y+.024,n.z-.083],[0,n.y+.028,n.z-.093],[-.067,n.y+.024,n.z-.083],[-.10,n.y,n.z]];
    const string=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.map(v=>new THREE.Vector3(...v))),20,.011,4),strap);
    const tag=new THREE.Mesh(new THREE.PlaneGeometry(.084,.124),nameTag);
    tag.position.set(0,y-.047,z+.022);
    f.root.add(string,tag); f.bones.Spine2.attach(string); f.bones.Spine2.attach(tag);
  }
  const rows=[-7.32,-6.18,-5.04,-3.90,-2.76,-1.62,1.35,2.49,3.63,4.77,5.91,7.05];
  // Two aisles line up with the screen centres, and a cross aisle links
  // all four entrances to the seating blocks.
  let id=0;
  for (const [centre,count] of [[-7.77,8],[0,10],[7.77,8]]) {
    const step=.644, half=step*(count-1)/2;
    for (const [first,last] of [[0,5],[6,11]]) {
      world.wall(centre-half-.30,centre+half+.30,rows[first]-.79,rows[last]+.285,1.51);
    }
    for (const [row,z] of rows.entries()) for(let i=0;i<count;i++) {
      const x=centre-half+step*i;
      chair(x,z);
      id++;
      if (hash(id,7,52)<.081 && row!==0) continue;
      const laptop = hash(id,3,56)<.082;
      const phone = !laptop && hash(id,6,56)<.14;
      const yaw = Math.PI+.12*Math.sign(x)+.28*(hash(id,2,43)-.5);
      const f=guest(id).place(x+.105*(hash(id,3,43)-.5),0,z,yaw).sitOn(.466,laptop?'typing':false);
      f.spine.rotateX(.31*hash(id,2,87)-.083);
      f.spine.rotateZ(.24*(hash(id,1,87)-.5));
      f.head.rotateY(.51*(hash(id,9,87)-.5));
      f.head.rotateX(phone?.48:laptop?.21:.16*(hash(id,4,87)-.69));
      if(laptop) {
        box(metal,.36,.018,.244,x-.04,.673,z-.375);
        box(black,.36,.231,.019,x-.04,.79,z-.51,0,-.19);
        panel(screen,.335,.201,x-.04,.79,z-.497,0,-.19);
      } else if(phone) f.hold('phone');
      if(hash(id,5,96)<.76) credentials(f);
      guests.push(f);
    }
  }
  // A few people lingering at the walls, taking pictures or checking in.
  const standing = /** @type {const} */ ([
    [-11.67,-6.2,2.06,'photograph'],[-11.89,-3.16,1.7,'phone'],[-11.62,2.92,2.7,'armsCrossed'],
    [-10.67,9.37,2.02,'talk'],[-9.64,9.1,5.16,'talk'],[-9.48,10.17,3.64,'phone'],
    [-6.33,12.44,2.36,'armsCrossed'],[-5.47,11.69,-.75,'talk'],[-2.13,12.42,2.93,'phone'],
    [2.03,12.5,2.92,'talk'],[4.45,11.53,.21,'phone'],[7.84,10.66,4.72,'talk'],
    [6.9,10.37,.97,'talk'],[11.9,6.3,4.16,'armsCrossed'],[11.74,2.4,4.39,'phone'],
    [11.96,-2.55,4.16,'photograph'],[11.15,-3.38,3.72,'armsCrossed'],
  ]);
  for (const [x,z,turn,action] of standing) {
    const f=guest(++id).place(x,0,z,turn);
    f[action](id*.89); credentials(f); guests.push(f); world.post(x,z,.31,1.91);
  }
  seatCrowd(world,guests);
  world.walker(guest(++id),-11.06,8.05,-11.06,-8.53,.88,6.18);
  world.walker(guest(++id),-8.64,9.82,8.83,9.82,1.02,9.72);
  world.walker(guest(++id),10.94,-7.3,10.94,8.3,.92,11.9);
}
