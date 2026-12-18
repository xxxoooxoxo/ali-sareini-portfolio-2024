import * as THREE from 'three';
import { dogPalette, dogSit, dogStand } from './dog-asset.js';
import { dogMotion } from './dog-motion.js';
import { drawTex, hash } from './look.js';
import { beginPet } from './petting.js';

const coats = {
  tan: dogPalette.slice(0,3),
  brown: [[152,85,45],[69,42,34],[252,215,166]],
  white: [[240,231,210],[192,170,146],[255,248,228]],
  black: [[71,68,74],[36,34,44],[211,184,147]],
};
const decode = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
function geometry(asset,coat) {
  const palette = dogPalette.slice();
  const colors = Array.isArray(coat) ? [coat,coat.map(v=>v*.54),coats.tan[2]] : coats[coat] || coats.tan;
  palette.splice(0,3,...colors);
  const positions = new Int16Array(decode(asset.position).buffer);
  const skin = decode(asset.skin), n = positions.length/3;
  const uv = new Float32Array(n*2);
  const rgb = new Uint8ClampedArray(n*3), joints = new Uint16Array(n*4), weights = new Uint8Array(n*4);
  for (let i=0;i<n;i++) {
    const j=i*5;
    // Bind-space coat grain follows the legs as they bend.
    const x=positions[3*i],y=positions[3*i+1],z=positions[3*i+2];
    uv[2*i]=(z+.67*x-.22*y)/470;
    uv[2*i+1]=(y-.21*x+.26*z)/470;
    joints[i*4]=skin[j];
    joints[i*4+1]=skin[j+1];
    weights[i*4]=255-skin[j+2];
    weights[i*4+1]=skin[j+2];
    const color=palette[skin[j+3]], shade=skin[j+4]/200;
    for (let k=0;k<3;k++) rgb[3*i+k] = color[k]*shade;
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(positions,v=>v/1000),3));
  geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(decode(asset.index).buffer),1));
  geo.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(rgb.buffer),3,true));
  geo.setAttribute('skinIndex',new THREE.BufferAttribute(joints,4));
  geo.setAttribute('skinWeight',new THREE.BufferAttribute(weights,4,true));
  geo.computeVertexNormals();
  return geo;
}

function bind(root,asset,coat) {
  const map=drawTex(96,96,(ctx,w,h)=>{
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='rgba(57,36,23,.075)';
    for (let i=0; i<800; i++) {
      ctx.beginPath();
      const x=hash(i,1,7)*w,y=hash(i,2,7)*h;
      ctx.moveTo(x,y);
      ctx.lineTo(x+3+hash(i,3,7)*3,y+1+hash(i,4,7)*3);
      ctx.stroke();
    }
  });
  const material=new THREE.MeshLambertMaterial({vertexColors:true,map});
  // Preserve the painted coat and eye highlights in Dartmouth's night lighting.
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = emissive * diffuseColor.rgb;')
      .replace('#include <opaque_fragment>', `
      float wrap = max(0., dot(normal, vec3(-.31, .78, .54)));
      outgoingLight = diffuseColor.rgb * (.33 + .18 * wrap) + .66 * outgoingLight;
      #include <opaque_fragment>
    `);
  };
  const dog=new THREE.SkinnedMesh(geometry(asset,coat),material);
  const bones={};
  for (const [name,[pos,parent]] of Object.entries(asset.joints)) {
    const bone=new THREE.Bone();
    bone.name = name==='head' ? 'Dog head' : name;
    bone.position.fromArray(pos).multiplyScalar(.001);
    if (parent) {
      const origin=asset.joints[parent][0];
      bone.position.sub(new THREE.Vector3().fromArray(origin).multiplyScalar(.001));
      bones[parent].add(bone);
    } else dog.add(bone);
    bones[name]=bone;
  }
  dog.bind(new THREE.Skeleton(Object.values(bones)));
  dog.name='Dog coat';
  root.add(dog);
  return bones;
}

// One soft shadow under the body plus tighter contacts at the paws.
// All five use one draw. A lifted paw loses its contact as it leaves the ground.
function contactShadow(root,bones,sitting) {
  const map = drawTex(64,64,ctx=>{
    const shade = ctx.createRadialGradient(32,32,2,32,32,32);
    shade.addColorStop(0,'rgba(0,0,0,.68)');
    shade.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=shade;
    ctx.fillRect(0,0,64,64);
  });
  const shadow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}),5);
  shadow.name='Dog contacts';
  shadow.renderOrder=3;
  const matrix=new THREE.Matrix4(), pos=new THREE.Vector3();
  function stamp(i,x,z,width,length) {
    matrix.makeScale(width,1,length).setPosition(x,.005,z);
    shadow.setMatrixAt(i,matrix);
  }
  stamp(0,0,sitting ? -.11 : -.035,.96,sitting ? 1.17 : 1.56);
  if (sitting) {
    stamp(3,-.17,-.10,.35,.80);
    stamp(4, .17,-.10,.35,.80);
  }
  const paws=[bones['front-1'],bones.front1];
  if (!sitting) paws.push(bones['back-1'],bones.back1);
  root.add(shadow);
  function update() {
    paws.forEach((bone,i)=>{
      pos.set(0,-(i<2 ? .093 : .083),.038);
      root.worldToLocal(bone.localToWorld(pos));
      const contact=Math.max(0,1-Math.abs(pos.y)*11);
      stamp(i+1,pos.x,pos.z,.27*contact,.34*contact);
    });
    shadow.instanceMatrix.needsUpdate=true;
  }
  update();
  return update;
}

export function rigDog(world,root,options) {
  const sitting = options.pose==='sit';
  const bones = bind(root,sitting ? dogSit : dogStand,options.coat);
  const pose = dogMotion(bones,sitting);
  const {x,z} = root.position, scale=root.scale.y;
  const [tx,tz]=options.to || [x+3,z];
  const length=Math.hypot(tx-x,tz-z);
  const walking=options.pose==='walk' && length>.001;
  const speed=options.speed ?? .8;
  const collider=world.circles.length, solid=options.solid ?? options.friendly;
  if (solid) world.post(x,z,.4*scale,1.2*scale);
  root.name='Park dog';
  root.userData.keepAnimated=true;
  const updateShadow=contactShadow(root,bones,sitting);

  let distance=0;
  const crown=new THREE.Vector3();
  if (options.friendly) world.interactions.push({
    get x(){return root.position.x;},
    get y(){return root.position.y+1.2*scale;},
    get z(){return root.position.z;},
    r:1.7,
    get label(){return world.pet ? null : 'Pet dog';},
    act(player) {
      if (world.pet) return;
      bones.head.localToWorld(crown.set(0,.234,.058));
      world.pet=beginPet(world,player,root,crown);
      if (!world.pet) return world.announce?.('Move closer to the dog');
      world.cue?.('tags',.26);
    },
  });
  world.ticks.push((t,dt,player)=>{
    const pet=world.pet?.dog===root ? world.pet : null;
    if (walking && !pet) {
      distance += speed*dt;
      const q=distance/length%2, k=q<1 ? q : 2-q;
      root.position.x=x+(tx-x)*k;
      root.position.z=z+(tz-z)*k;
      root.position.y=options.y ?? world.ground(root.position.x,root.position.z);
      root.rotation.y=Math.atan2(tx-x,tz-z)+(q>=1 ? Math.PI : 0);
      if (solid) {
        const c=world.circles[collider];
        c[0]=root.position.x;
        c[1]=root.position.z;
      }
    }
    const reach=pose(t,pet,walking && !pet ? distance/scale : null);
    if (pet && reach>0) {
      // Transform after the head tilt so the palm follows the fur.
      bones.head.localToWorld(crown.set(0,.227,.058+.06*pet.stroke));
      player.figure.petDog(crown,reach);
    }
    updateShadow();
  });
  return root;
}
