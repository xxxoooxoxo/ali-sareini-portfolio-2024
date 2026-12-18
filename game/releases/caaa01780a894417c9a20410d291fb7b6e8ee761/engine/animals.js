// const animals = new Animals(world); animals attach immediately; build() is optional (returns roots).
// dog(x,z,heading=0,{coat:'tan'|'black'|'white'|'brown'|RGB, pose:'stand'|'sit'|'walk',
//   to:[x,z], speed:0.8, scale:1, y:absoluteBase, solid:false, friendly:false}); +Z is forward.
// gull(x,z,heading=0,{flying:false,height:5,radius:3,speed:0.5,scale:1,y}); flying circles its start.
// pigeon(x,z,heading=0,{radius:0.4,speed:0.35,scale:1,y}); pecks and shuffles around its start.
// duck(x,z,heading=0,{y:waterHeight,radius:1,speed:0.2,scale:1}); drifts at the specified water height.
// add(kind,x,z,heading=0,options={}) dispatches to those four methods; every method returns a Group.
// Animation uses world.ticks(time,dt). The dog uses a skinned, vertex-painted Blender mesh.
import * as THREE from 'three';
import { rigDog } from './dog.js';
import {kitMaterial} from './kit-textures.js';
const sphere=new THREE.SphereGeometry(1,6,4),birdFace=sphere.clone(),cone=new THREE.ConeGeometry(1,1,6);
for(let i=0;i<birdFace.attributes.position.count;i++){const p=birdFace.attributes.position;birdFace.attributes.uv.setXY(i,.3+p.getZ(i)*.25,.55+p.getY(i)*.35);}
export class Animals{
 constructor(world){this.world=world;this.roots=[];this.mats=new Map();}
 mat(kind,c){const k=kind+JSON.stringify(c);if(!this.mats.has(k))this.mats.set(k,kitMaterial(kind,c));return this.mats.get(k);}
 add(kind,x,z,h=0,o={}){if(!['dog','gull','pigeon','duck'].includes(kind))throw new Error('Unknown animal '+kind);return this[kind](x,z,h,o);}
 build(){return this.roots;}
 root(x,z,h,o){const g=new THREE.Group();g.userData.noShot=true;g.position.set(x,o.y??this.world.ground(x,z),z);g.rotation.y=h;g.scale.setScalar(o.scale??1);this.world.scene.add(g);this.roots.push(g);return g;}
 shadow(){}
 part(g,s,p,mat,geo=sphere){const m=new THREE.Mesh(geo,mat);m.scale.set(...s);m.position.set(...p);g.add(m);return m;}
 dog(x,z,h=0,o={}){
  return rigDog(this.world,this.root(x,z,h,o),o);
 }
 bird(kind,x,z,h,o){const g=this.root(x,z,h,o),duck=kind==='duck',gull=kind==='gull',m=this.mat(kind,gull?0xe0dfd1:duck?0x887e67:0x7e8390),dark=this.mat('fur',0x343a3d),headmat=this.mat('fur',duck?0x435c46:gull?0xdeddd2:0x65756e),beak=this.mat('plastic',duck?0xbda252:0xc1a477);
 if(!o.flying)this.shadow(g,.24,.38);
 this.part(g,[.15,.16,.28],[0,.22,0],m);const head=new THREE.Group();head.position.set(0,.4,.18);g.add(head);this.part(head,[.095,.105,.11],[0,0,0],this.mat(kind+'head',0xffffff),birdFace);this.part(head,[duck?.065:.035,.025,.095],[0,-.015,.12],beak);for(const s of [-1,1])this.part(head,[.014,.014,.014],[s*.085,.025,.04],dark);
 if(duck){this.part(g,[.1,.025,.1],[0,.335,.18],this.mat('fur',0xc1c4b5));for(const s of [-1,1])this.part(g,[.022,.065,.17],[s*.148,.25,-.04],this.mat('fur',0x655c50));}
 const wings=[];for(const s of [-1,1]){const wing=new THREE.Group();wing.position.set(s*.12,.25,0);g.add(wing);this.part(wing,[.075,.46,.055],[s*.035,0,-.025],m,cone);wing.children[0].rotation.x=-Math.PI/2;wings.push(wing);if(!duck&&!o.flying){this.part(g,[.012,.1,.012],[s*.065,.08,0],beak);this.part(g,[.045,.012,.055],[s*.065,.012,.03],beak);}}
 const tail=this.part(g,[.1,.3,.035],[0,.24,-.27],dark,cone);tail.rotation.x=-Math.PI/2;
 if(gull&&o.flying){wings.forEach((w,i)=>{w.children[0].rotation.set(0,0,i?-Math.PI/2:Math.PI/2);w.children[0].scale.set(.12,.72,.035);w.children[0].position.set(i? .3:-.3,0,-.03);this.part(w,[.25,.025,.08],[i?.72:-.72,0,-.08],dark);});}
 const radius=o.radius??(duck?1:gull?3:.4),speed=o.speed??(duck?.2:.35);
 this.world.ticks.push(t=>{if(gull&&o.flying){const a=t*(o.speed??.5)+h;g.position.set(x+Math.cos(a)*radius,(o.y??this.world.ground(x,z))+(o.height??5)+Math.sin(t*.9)*.15,z+Math.sin(a)*radius);g.rotation.y=-a;wings.forEach((w,i)=>w.rotation.z=Math.sin(t*5)*(i?1:-1)*.35);}else if(!gull){const a=t*speed+h,move=duck?1:Math.max(0,Math.sin(t*1.1));g.position.x=x+Math.cos(a)*radius;g.position.z=z+Math.sin(a)*radius;g.position.y=o.y??this.world.ground(g.position.x,g.position.z);g.rotation.y=-a;head.rotation.x=duck?Math.sin(t)*.07:Math.max(0,Math.sin(t*2.7))*.8;g.rotation.z=duck?Math.sin(t*1.3)*.04:Math.sin(t*9)*move*.035;}});return g;}
 gull(x,z,h=0,o={}){return this.bird('gull',x,z,h,o);}pigeon(x,z,h=0,o={}){return this.bird('pigeon',x,z,h,o);}duck(x,z,h=0,o={}){return this.bird('duck',x,z,h,o);}
}
