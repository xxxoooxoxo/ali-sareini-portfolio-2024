import * as THREE from 'three';
import { drawTex, fbm, smooth } from '../engine/look.js';

// A faint ribbon above Hanover, powered by the switch at the ice castle.
// Two different wave speeds move the curtain against the fixed stars.
export function northernLights(world, lit) {
  const map = drawTex(512,128,(g,w,h) => {
    const sky = g.createImageData(w,h);
    for (let x=0; x<w; x++) {
      const u=x/w, wave = Math.sin(u*12.566)*.09 + Math.cos(u*31.416)*.07;
      const glow = .5+.48*fbm(u,0,130,1,54)+.28*Math.sin(u*25.133);
      for (let y=0; y<h; y++) {
        const v=y/h, height=.72+wave-v;
        const strength = smooth(-.07,.03,height)*(1-smooth(.03,.51,height));
        const fringe = smooth(.025,.37,height);
        const at = (y*w+x)*4;
        sky.data[at] = 66+fringe*90;
        sky.data[at+1] = 224-fringe*142;
        sky.data[at+2] = 165+fringe*90;
        sky.data[at+3] = 255*strength*glow;
      }
    }
    g.putImageData(sky,0,0);
  });
  map.wrapT = THREE.ClampToEdgeWrapping;
  const material = new THREE.MeshBasicMaterial({map,blending:THREE.AdditiveBlending,
    transparent:true, opacity:0, fog:false, side:THREE.BackSide, depthWrite:false});
  const curtain = new THREE.Mesh(new THREE.CylinderGeometry(985,1480,1030,64,1,true),material);
  curtain.name = 'Northern lights'; curtain.position.y = 875;
  world.sky.add(curtain);
  let intensity = 0;
  world.ticks.push((time,dt) => {
    intensity = THREE.MathUtils.clamp(intensity+(lit() ? .42 : -.65)*dt,0,1);
    curtain.visible = intensity > 0;
    if (!curtain.visible) return;
    material.opacity = intensity*(.43+.06*Math.cos(time*.54));
    map.offset.x = time*.009;
    curtain.rotation.z = Math.sin(time*.22)*.09;
    curtain.rotation.x = Math.cos(time*.28)*.085;
  });
}

// Condensation leaves the mouth, then hangs in world space as the runner
// moves away. The cadence picks up after a sprint and eases back at rest.
export function winterBreath(world, softDot) {
  const breath = new THREE.Group();
  breath.name = 'Winter breath'; world.scene.add(breath);
  const vapour = Array.from({length:5}, () => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      color:0xe0e4f3, map:softDot, transparent:true, depthWrite:false,
    }));
    breath.add(sprite);
    return sprite;
  });
  let effort = 0, next = .8, age = 2, dx = 0, dz = 0;
  world.ticks.push((time,dt,player) => {
    if (!player?.figure?.head) return;
    effort += (Math.min(1,player.speed/7)-effort)*(1-Math.exp(-dt*1.3));
    next -= dt;
    if (next <= 0) {
      age = 0; next = 3.1-1.8*effort;
      dx = Math.sin(player.heading); dz = Math.cos(player.heading);
      player.figure.head.getWorldPosition(breath.position);
      breath.position.x += dx*.14; breath.position.z += dz*.14; breath.position.y += .05;
    }
    age += dt;
    breath.visible = age < 1.26;
    if (!breath.visible) return;
    vapour.forEach((p,i) => {
      const u = THREE.MathUtils.clamp(age-i*.067,0,1);
      const distance = .07 + u*.43;
      p.position.set(dx*distance + u*(.35+.08*Math.sin(i*3+time)),u*(.28+.09*Math.cos(i)),dz*distance);
      p.material.opacity = Math.sin(Math.PI*u)*.24;
      p.scale.setScalar(.12+u*.46);
    });
  });
}
