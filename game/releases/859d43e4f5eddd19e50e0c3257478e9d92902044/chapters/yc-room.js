import * as THREE from 'three';
import { drawTex, hash } from '../engine/look.js';
import { Props } from '../engine/props.js';
import { floorboards, plaster, softLight, windowLight } from './yc-textures.js';

export const NORTH = -13.3, SOUTH = 13.9, EAST = 13.4;
const H = 4.48, PI = Math.PI;
export const basic = (color, options) => new THREE.MeshBasicMaterial({ color, fog:false, ...options });
export const lit = (color, options) => new THREE.MeshLambertMaterial({ color, ...options });

// Keep the repeated trim, lamps, foam tiles and chairs to one draw per finish
// and shape, including the tilted pieces that don't fit World.boxes.
export function scenery(world) {
  const cube = new THREE.BoxGeometry(), quad = new THREE.PlaneGeometry();
  const cylinder = new THREE.CylinderGeometry(1,1,1,10);
  const batches = new Map(), part = new THREE.Object3D();
  function put(geo, mat, w,h,d, x,y,z, yaw=0, pitch=0, roll=0) {
    const key = geo.uuid + mat.uuid;
    if (!batches.has(key)) batches.set(key,{geo,mat,transforms:[]});
    part.position.set(x,y,z); part.scale.set(w,h,d);
    part.rotation.set(pitch,yaw,roll,'YXZ'); part.updateMatrix();
    batches.get(key).transforms.push(part.matrix.clone());
  }
  function finish() {
    for (const {geo,mat,transforms} of batches.values()) {
      const mesh = new THREE.InstancedMesh(geo,mat,transforms.length);
      transforms.forEach((matrix,i) => mesh.setMatrixAt(i,matrix));
      world.scene.add(mesh);
    }
  }
  const box = (mat,...args) => put(cube,mat,...args);
  const post = (mat,r,h,x,y,z,yaw,pitch,roll) => put(cylinder,mat,r,h,r,x,y,z,yaw,pitch,roll);
  const panel = (mat,w,h,x,y,z,yaw,pitch) => put(quad,mat,w,h,1,x,y,z,yaw,pitch);
  return { put, box, post, panel, finish };
}

// The orange panels have real relief. Vertex shading keeps their folds visible
// on the walls facing away from the windows, even with shadows disabled.
function foamTile() {
  const geo = new THREE.BufferGeometry(), vertices=[], colours=[];
  const corners=[[-.5,-.5,0],[.5,-.5,0],[.5,.5,0],[-.5,.5,0]];
  const faces=[[.78,.18,.053],[.89,.24,.06],[1,.36,.09],[.68,.125,.024]];
  for (let i=0;i<4;i++) {
    vertices.push(...corners[i],...corners[(i+1)%4],0,0,.41);
    for (const mult of [.76,.85,1.23]) colours.push(...faces[i].map(c=>c*mult));
  }
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  return geo;
}

export function hall(world, kit, bake) {
  const {box,post,panel,put}=kit;
  const width=2*EAST, depth=SOUTH-NORTH, mid=(NORTH+SOUTH)/2;
  const floor=lit(0xffffff,{map:floorboards(width,depth)});
  panel(floor,width,depth,0,0,mid,0,-PI/2);
  world.wall(-EAST-1,-EAST,NORTH-1,SOUTH+1);
  world.wall(EAST,EAST+1,NORTH-1,SOUTH+1);
  world.wall(-EAST,EAST,NORTH-1,NORTH+.16);
  world.wall(-EAST,EAST,SOUTH-.16,SOUTH+1);

  const paint=plaster(), wall=basic(0xe4ded6,{map:paint});
  const trim=lit(0xf4f0e9,{fog:false,emissive:0x282825});
  const inset=basic(0xa6a19b), seal=basic(0x77736f);
  const foam=foamTile(), vermilion=basic(0xffffff,{vertexColors:true});
  const foamBase=basic(0xbb3815), wood=lit(0x9c6545);
  const windows=[false,true].map(arch=>basic(0xffffff,{map:windowLight(arch)}));
  const light=softLight();
  const reflection=basic(0x91b9dc,{map:light,transparent:true,blending:THREE.AdditiveBlending,opacity:.52,depthWrite:false});
  const archGeo=new THREE.TorusGeometry(.5,.018,5,24,PI);
  // Lay out each wall in its own frame, positive offset pointing into the hall.
  function elevation(x,z,yaw,span) {
    const cs=Math.cos(yaw), sn=Math.sin(yaw);
    function at(u,y,d) { return [x+cs*u+sn*d,y,z-sn*u+cs*d,yaw]; }
    /** @param {THREE.Material} [mat] */
    function beam(u,y,d,w,h,t,mat=trim) { box(mat,w,h,t,...at(u,y,d)); }
    function foamBank(u,cols,rows=23,cell=.145) {
      const w=cols*cell, h=rows*cell, bottom=4.06-h;
      beam(u,bottom+h/2,.067,w,h,.076,foamBase);
      for(let a=0;a<cols;a++) for(let b=0;b<rows;b++)
        put(foam,vermilion,cell,cell,cell,...at(u+(a-cols/2+.5)*cell,bottom+(b+.5)*cell,.105));
    }
    function window(u,arched=false) {
      const w=arched?2.16:1.95, h=3.15, y=2.34;
      beam(u,y,.052,w+.21,h+.19,.10,inset);
      panel(windows[Number(arched)],w,h,...at(u,y,.11));
      for(const s of [-1,1]) {
        beam(u+s*(w/2+.038),y,.145,.097,h+.25,.12);
        beam(u,y+s*(h/2+.037),.144,w+.21,.09,.12);
      }
      beam(u,.706,.19,w+.32,.075,.29);
      beam(u,3.97,.15,w+.20,.10,.165);
      if(arched) {
        put(archGeo,trim,w-.08,w-.08,1.7,...at(u,2.82,.16));
        beam(u,2.84,.145,w,.09,.084); beam(u,y,.15,.104,h,.09);
      }
      const [cx,,cz]=at(u,0,1.08);
      panel(reflection,w+.4,5.95,cx,.012,cz,yaw,-PI/2);
      bake.pool(cx,cz,2.48,[137,177,196],.17,.015);
    }
    function doors(u) {
      beam(u,1.25,.098,2.5,2.50,.14,seal);
      for (const s of [-1,1]) {
        const c=u+s*.554;
        beam(c,1.18,.175,1.09,2.34,.09,inset);
        beam(c,1.58,.235,.83,1.20,.035,windows[0]);
        beam(c,1.02,.28,.92,.078,.08,trim);
        beam(c,.195,.232,1.02,.31,.018,seal);
      }
      const exit = drawTex(128,48,g=>{
        g.fillStyle='#135041';g.fillRect(0,0,128,48);
        g.fillStyle='#aeffca';g.font='bold 37px Arial';g.fillText('EXIT',24,38);
      });
      panel(basic(0xffffff,{map:exit}),.61,.23,...at(u,2.72,.19));
      beam(u,2.72,.11,.66,.28,.15,seal);
    }
    panel(wall,span,H,...at(0,H/2,0));
    beam(0,.13,.042,span,.26,.07);
    beam(0,.27,.06,span,.025,.104);
    beam(0,4.23,.065,span,.11,.124);
    for (let i=-3;i<=3;i++) beam(i*3.75,2.24,.018,.027,3.99,.033,inset);
    const [a,,b]=at(-span/2,0,.023),[c,,d]=at(span/2,0,.023);
    bake.contact(a,b,c,d,1.05,.40,.026);
    bake.shade(a,b,c,d,0,.74,.20); bake.shade(a,b,c,d,H-.94,.94,.25,true);
    return {beam,window,foamBank,doors};
  }

  const front=elevation(0,NORTH,0,width);
  front.beam(0,2.45,.065,2.06,3.15,.076,basic(0xabb5c4));
  for(const side of [-1,1]) {
    front.beam(side*1.062,2.23,.14,.104,3.98,.125);
    front.beam(side*1.137,2.23,.11,.034,3.98,.10,inset);
    front.foamBank(side*1.565,6,27,.119); front.foamBank(side*7.64,5);
    front.window(side*9.53,true); front.foamBank(side*11.47,7);
    front.foamBank(side*12.72,6,26);
    front.beam(side*3.62,.59,.115,7.22,.04,.04);
    front.beam(side*3.62,.49,.115,7.22,.034,.034);
  }
  const west=elevation(-EAST,mid,PI/2,depth);
  const east=elevation(EAST,mid,-PI/2,depth);
  const back=elevation(0,SOUTH,PI,width);
  for(const side of [-1,1]) {
    for (const u of [2.65,6.95,11.25]) {
      back.window(side*u,true);
      back.foamBank(side*(u-1.54),4);
      back.foamBank(side*(u+1.54),4);
    }
    west.foamBank(side*12.62,8,26);
  }
  back.doors(0);
  for (const u of [-10,-6,-2,2,6,10]) {
    west.window(u);
    west.foamBank(u+1.72,5);
  }
  for (const u of [-11.2,-8.6,-6,-3.4,-.8,1.8,4.4,7,9.6,12.2]) east.foamBank(u,15,26);

  // The ceiling absorbs daylight. Shallow acoustic rafts hang between beams,
  // with a separate pool of warm light above each pinched pendant shade.
  panel(basic(0x96918b,{map:paint}),width,depth,0,H,mid,0,PI/2);
  const white=lit(0xdcd8d1,{fog:false,emissive:0x383837});
  const raft=basic(0xb2aeaa,{map:paint}), edge=basic(0x898581);
  const glow=basic(0xffbf63,{map:light,transparent:true,opacity:.53,depthWrite:false,blending:THREE.AdditiveBlending});
  const sleeve=new THREE.LatheGeometry([[.164,0],[.16,.05],[.128,.25],[.127,.35],[.14,.45]]
    .map(([x,y])=>new THREE.Vector2(x,y)),14);
  const linen=lit(0xfff9ed,{fog:false,emissive:0x39342d,side:THREE.DoubleSide});
  const bulb=basic(0xfff3ce), cable=basic(0xb6ada1);
  const rail=basic(0xf4f0e6);
  for (let n=-4;n<=4;n++) {
    const x=n*3;
    for(let j=0;j<7;j++) {
      const z=NORTH+depth*(j+.5)/7;
      box(raft,2.31,.08,depth/7-.045,x,4.409,z);
    }
    if (n<4) {
      box(white,.28,.30,depth,x+1.5,H-.15,mid);
      box(edge,.285,.028,depth,x+1.5,4.18,mid);
      box(rail,.06,.036,depth,x+1.60,4.16,mid);
    }
  }
  for (let x=-12;x<=12;x+=4) for (const z of [-10.42,-6.02,-1.62,2.78,7.18,11.58]) {
    panel(glow,2.35,2.35,x,4.345,z,0,PI/2);
    post(white,.153,.051,x,4.316,z);
    post(cable,.009,.40,x,4.096,z);
    post(bulb,.006,.39,x+.055,4.092,z);
    put(sleeve,linen,1,1,1,x,3.482,z);
    post(cable,.168,.018,x,3.48,z);
    post(bulb,.159,.011,x,3.468,z);
    bake.pool(x,z,1.67,[254,186,112],.094,.017);
  }
  for(const x of [-9,0,9]) for(const z of [-7.95,.32,9.03]) {
    box(white,.88,.10,.88,x,4.301,z);
    box(inset,.73,.024,.73,x,4.242,z);
    for(let i=-4;i<=4;i++) box(rail,.70,.018,.037,x,4.223,z+i*.073);
  }
  for(const x of [-4.53,4.53]) {
    post(white,.032,.676,x,4.03,-8.48);
    box(white,.57,.21,.42,x,3.64,-8.48);
    box(inset,.49,.14,.022,x,3.637,-8.255);
    for (let j=0;j<8;j++) box(seal,.015,.118,.026,x-.205+j*.037,3.637,-8.25);
    post(seal,.094,.106,x+.155,3.62,-8.73,0,PI/2);
    post(basic(0xdaeeff),.059,.108,x+.155,3.62,-8.738,0,PI/2);
    box(rail,5.32,.04,.042,x,4.07,-11.72);
    for(const dx of [-1.94,-.72,.72,1.94]) {
      post(white,.05,.19,x+dx,3.988,-11.72,0,-.42);
      post(bulb,.043,.018,x+dx,3.896,-11.68,0,-.42);
    }
  }
  const props=new Props(world);
  for (const [x,z] of [[-11.99,-11.86],[11.84,-11.85],[-11.94,12.65],[8.83,12.82]]) {
    props.add('plant',x,z,hash(x,z,8),{scale:1.62}); world.post(x,z,.43,1.9);
    bake.shadow(x,z,.92,.44,.62);
  }
  props.build();
  return {trim,wood};
}
