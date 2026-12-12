import * as THREE from 'three';
import { drawTex } from './look.js';

// The same porthole and wordmark go on the slides, T-shirts and sleeves.
export function nautilusMark(g, x, y, width, iconOnly = false) {
  g.save();
  g.translate(x, y);
  const scale = width / (iconOnly ? 100 : 490);
  g.scale(scale, scale);
  g.fillStyle = '#063f61';
  g.beginPath(); g.arc(50, 50, 49, 0, 2*Math.PI); g.fill();
  g.fillStyle = '#f4fcff';
  g.beginPath(); g.arc(50, 50, 38, 0, 2*Math.PI); g.fill();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI/4;
    g.beginPath(); g.arc(50 + Math.cos(a)*43, 50 + Math.sin(a)*43, 2.4, 0, 2*Math.PI); g.fill();
  }
  g.fillStyle = '#04aecb';
  g.fill(new Path2D('M15 52 C41 66 55 32 85 50 A35 35 0 0 1 15 52'));
  if (!iconOnly) {
    g.fillStyle = '#063f61'; g.font = 'italic bold 94px Arial, sans-serif';
    g.fillText('Nautilus', 106, 83, 384);
  }
  g.restore();
}

let ink;
function printMap() {
  return ink ??= drawTex(512, 256, g => {
    nautilusMark(g, 11, 12, 490);
    nautilusMark(g, 10, 138, 106, true);
    // Black linework just below Ali's right sleeve.
    g.strokeStyle = '#262520'; g.lineWidth = 6; g.lineCap = 'round';
    g.stroke(new Path2D('M167 135 Q150 201 182 201 C215 201 191 152 218 135 M227 135 Q201 159 221 181 L243 195'));
  });
}

// Sample the print in the kit's T-pose, before the arms bend. It shares
// the fabric's skin weights and lighting, including during a jump.
export function printedShirt(base, tattoo) {
  const mat = base.clone();
  mat.name = 'Nautilus tee';
  mat.printMap = printMap();
  mat.customProgramCacheKey = () => 'nautilus-shirt-' + tattoo;
  mat.onBeforeCompile = shader => {
    base.onBeforeCompile(shader);
    shader.uniforms.ink = { value: mat.printMap };
    shader.vertexShader = 'varying vec3 cloth;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncloth = position;');
    shader.fragmentShader = 'varying vec3 cloth; uniform sampler2D ink;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      vec2 uvInk = vec2(cloth.x/.30+.5, (cloth.y-1.408)/.074+.5);
      vec4 logo = vec4(0.);
      if (cloth.z > .045 && min(uvInk.x,uvInk.y)>0. && max(uvInk.x,uvInk.y)<1.)
        logo = texture2D(ink, vec2(uvInk.x,.512+.48*uvInk.y));
      logo.a *= smoothstep(0.,.055,min(min(uvInk.x,1.-uvInk.x),min(uvInk.y,1.-uvInk.y)));
      vec2 arm = vec2((cloth.z-.006)/.085+.5, (cloth.x+.286)/.078+.5);
      if (cloth.y > 1.465 && min(arm.x,arm.y)>0. && max(arm.x,arm.y)<1.)
        logo = texture2D(ink, vec2(.25*arm.x,.008+.48*arm.y));
      ${tattoo ? `arm = vec2((cloth.y-1.435)/.14+.5, (cloth.x+.415)/.175+.5);
      if (cloth.z > .02 && min(arm.x,arm.y)>0. && max(arm.x,arm.y)<1.)
        logo = texture2D(ink, vec2(.25+.25*arm.x,.008+.48*arm.y));` : ''}
      if (cloth.y > 1. && cloth.y < 1.31 && abs(cloth.x)<.21) {
        float crease = 82.*cloth.y + 6.*sin(17.*cloth.x + 26.*cloth.y);
        diffuseColor.rgb *= .962+.038*sin(crease);
      }
      diffuseColor.rgb *= mix(vec3(1.),logo.rgb,logo.a);`);
  };
  return mat;
}

function crest() {
  return drawTex(96, 96, g => {
    g.fillStyle = '#13202a';
    g.beginPath(); g.ellipse(48,51,46,43,0,0,Math.PI*2); g.fill();
    g.strokeStyle = '#ffcd53'; g.lineWidth = 5; g.lineCap = 'round';
    g.stroke(new Path2D('M48 30 V72 M33 38 H63 M25 52 Q48 88 71 52 M22 61 L24 50 L34 54 M62 54 L72 50 L74 61'));
    g.beginPath(); g.arc(48,23,7,0,Math.PI*2); g.stroke();
    for (const side of [-1,1]) {
      g.save(); g.translate(48,84); g.scale(side,1);
      g.lineWidth = 3; g.stroke(new Path2D('M0 0 Q43 -9 35 -48'));
      for (let i=0;i<5;i++) {
        const x=8+27*Math.sin(i*.36), y=-3-32*(1-Math.cos(i*.36));
        g.beginPath(); g.ellipse(x,y-4,2.4,7,-1+i*.12,0,Math.PI*2); g.stroke();
      }
      g.restore();
    }
  });
}

export function captainUniform(f) {
  const {root, head} = f, cap = new THREE.Group();
  const navy = new THREE.MeshLambertMaterial({color:0x121b27});
  const white = new THREE.MeshLambertMaterial({color:0xf4f8ff,emissive:0x30333c});
  const gold = new THREE.MeshLambertMaterial({color:0xf9bf42,emissive:0x563605});
  function piece(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x,y,z);
    cap.add(m); return m;
  }
  function band(top, bottom, height, y, material) {
    const m = piece(new THREE.CylinderGeometry(top,bottom,height,24),material,0,y,0);
    m.scale.z = 1.13; return m;
  }
  cap.name = 'Captain hat';
  band(.103,.099,.037,.014,navy);
  band(.127,.102,.042,.052,white);
  band(.11,.127,.024,.085,white);
  band(.077,.11,.011,.102,white);
  // A curved peak, with a raised braided cord across the band.
  const peak = piece(new THREE.SphereGeometry(1,22,8),navy,0,-.004,.101);
  peak.scale.set(.099,.009,.066); peak.rotation.x=.16;
  band(.105,.105,.008,.027,gold);
  for (const s of [-1,1]) piece(new THREE.SphereGeometry(.008,8,6),gold,s*.102,.027,.025);
  const badge = piece(new THREE.PlaneGeometry(.061,.059),
    new THREE.MeshBasicMaterial({map:crest(),alphaTest:.4}),0,.066,.142);
  badge.rotation.x=-.12;
  const rigged = f.bones?.Head?.isBone === true;
  const joint = root.worldToLocal(head.getWorldPosition(new THREE.Vector3()));
  cap.position.set(joint.x, joint.y + (rigged ? .166 : .185), joint.z + (rigged ? .006 : 0));
  cap.rotation.x = -.025;
  cap.rotation.z = f.look.portrait === 'ali' ? -.092 : .015;
  cap.scale.set(.96,.90,.98);
  root.add(cap); head.attach(cap);

  if (f.look.portrait === 'ali') {
    const stud = piece(new THREE.OctahedronGeometry(.005),white,-.084,-.096,.008);
    stud.name = 'Silver stud';
  }
  if (rigged) {
    const wrist = f.bones[f.look.portrait === 'ali' ? 'RightHand' : 'LeftHand'];
    const band = new THREE.Mesh(new THREE.CylinderGeometry(.039,.039,.026,12),navy);
    const centre = root.worldToLocal(wrist.getWorldPosition(new THREE.Vector3()));
    const forearm = root.worldToLocal(wrist.parent.getWorldPosition(new THREE.Vector3()));
    const axis = forearm.sub(centre).normalize();
    band.position.copy(centre).addScaledVector(axis,.036);
    band.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis);
    root.add(band); wrist.parent.attach(band);
  }
  if (!rigged) {
    const print = new THREE.Mesh(new THREE.PlaneGeometry(.30,.065),
      new THREE.MeshBasicMaterial({map:drawTex(512,112,g=>nautilusMark(g,11,6,490)),transparent:true}));
    print.position.set(0,1.36,.13); root.add(print); f.spine.attach(print);
  }
}
