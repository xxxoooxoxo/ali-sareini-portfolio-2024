import * as THREE from 'three';
import { drawTex, hash, smooth } from '../engine/look.js';

// The open ends of the cross streets used to terminate in empty sky.
// Distant hills and pinpricks of house lights stay beyond the last block.
function hills(sky) {
  const positions = [], faces = [], lights = [];
  const count = 144, radius = 870;
  for (let i=0; i<=count; i++) {
    const a = i/count*Math.PI*2, x = radius*Math.cos(a), z = radius*Math.sin(a);
    const height = 50+25*Math.sin(a*5)+10*Math.sin(a*14)+hash(i%count,1,41)*9;
    positions.push(x,-80,z,x,height,z);
    const k = 2*i;
    if (i) faces.push(k-2,k-1,k,k,k-1,k+1);
    for (let j=0; j<10; j++) {
      const theta = a+hash(i,j,37)/count*Math.PI*2;
      lights.push((radius-5)*Math.cos(theta),hash(i,j,89)*height*.78-7,(radius-5)*Math.sin(theta));
    }
  }
  const ridge = new THREE.BufferGeometry();
  ridge.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  ridge.setIndex(faces);
  const hill = new THREE.MeshBasicMaterial({color:0xbc8c8b,side:THREE.DoubleSide,fog:false});
  const ridgeMesh = new THREE.Mesh(ridge,hill);
  ridgeMesh.name='Hills beyond the avenue'; sky.add(ridgeMesh);
  const dots = new THREE.BufferGeometry();
  dots.setAttribute('position',new THREE.Float32BufferAttribute(lights,3));
  const town = new THREE.PointsMaterial({color:0xffbf71,size:1.45,sizeAttenuation:false,
    transparent:true,fog:false,depthWrite:false});
  sky.add(new THREE.Points(dots,town));
  return { hill, town };
}

// A dusk-to-night transition paced by the drive. Pausing, parking and
// boarding again must leave the next visitor's first view at sunset.
export function cityEvening(scene, sky, ambient, sun, rim, pools, lamps) {
  const { hill, town } = hills(sky);
  const palette = [
    [sky.material.color,0x444579], [hill.color,0x3c3856], [scene.fog.color,0x393b5d],
    [ambient.color,0x8796cd], [ambient.groundColor,0x746889], [sun.color,0xe9a397], [rim.color,0x90b6ff],
  ].map(([color,hex])=>({color, day:color.clone(), night:new THREE.Color(hex)}));
  const halo = drawTex(48,48,g=>{
    const radial = g.createRadialGradient(24,24,1,24,24,23);
    radial.addColorStop(0,'#ffeed0'); radial.addColorStop(.12,'#ffc182b0');
    radial.addColorStop(.4,'#ff9d5648'); radial.addColorStop(1,'#ff701400');
    g.fillStyle=radial; g.fillRect(0,0,48,48);
  });
  const bulbs = new THREE.BufferGeometry();
  bulbs.setAttribute('position',new THREE.Float32BufferAttribute(lamps,3));
  const glow = new THREE.PointsMaterial({map:halo,transparent:true,depthWrite:false,
    blending:THREE.AdditiveBlending, size:2.5});
  scene.add(new THREE.Points(bulbs,glow));
  let previous = -1;
  return (progress) => {
    const night = smooth(.12,.66,progress);
    if (previous === night) return night;
    previous = night;
    for (const {color,day,night:dark} of palette) color.lerpColors(day,dark,night);
    ambient.intensity = 1.95 - .64*night;
    sun.intensity = 1.95 - 1.48*night;
    rim.intensity = .85 + .15*night;
    pools.opacity = .23+.39*night;
    glow.opacity = .23+.65*night;
    town.opacity = .32+.60*night;
    return night;
  };
}

// Project warm beams and short red tail light reflections onto the road.
// Subdivide them so they follow the street even on the crest of a hill.
export function roadLights(scene, ground) {
  const geo = new THREE.BufferGeometry(), uv = [], indices = [], beams = [];
  for (const front of [true,false]) for (const side of [-1,1]) {
    for (let i=0; i<=4; i++) {
      const u=i/4, base=beams.length;
      for (const s of [-1,1]) {
        const width = front ? .75+2.9*u : .8;
        beams.push({x:side*.64+s*width,z:front ? 1.8+u*10 : -1.8-u*2.6,front});
        uv.push((s+1)/2,u);
      }
      if (i) indices.push(base-2,base-1,base,base-1,base,base+1);
    }
  }
  const positions = new THREE.BufferAttribute(new Float32Array(beams.length*3),3).setUsage(THREE.DynamicDrawUsage);
  const colors = new THREE.BufferAttribute(new Float32Array(beams.length*3),3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position',positions); geo.setAttribute('color',colors);
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); geo.setIndex(indices);
  const map=drawTex(64,64,g=>{
    const fade=g.createRadialGradient(32,32,0,32,32,32);
    fade.addColorStop(0,'#fff'); fade.addColorStop(.45,'#999'); fade.addColorStop(1,'#000');
    g.fillStyle=fade; g.fillRect(0,0,64,64);
  });
  const material = new THREE.MeshBasicMaterial({map,vertexColors:true,blending:THREE.AdditiveBlending,
    transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  material.forceSinglePass = true;
  const light = new THREE.Mesh(geo,material);
  light.name = 'Road reflections'; light.frustumCulled=false; light.renderOrder=60;
  scene.add(light);
  return (car,night,braking) => {
    const sx=Math.sin(car.rotation.y), cz=Math.cos(car.rotation.y);
    const amber = .03+.23*night, red = .035+.16*night+(braking ? .3 : 0);
    beams.forEach((beam,i)=>{
      const x=car.position.x+beam.x*cz+beam.z*sx, z=car.position.z-beam.x*sx+beam.z*cz;
      positions.setXYZ(i,x,ground(x)+.057,z);
      if (beam.front) colors.setXYZ(i,amber,amber*.81,amber*.53);
      else colors.setXYZ(i,red,red*.11,red*.05);
    });
    positions.needsUpdate=colors.needsUpdate=true;
  };
}
