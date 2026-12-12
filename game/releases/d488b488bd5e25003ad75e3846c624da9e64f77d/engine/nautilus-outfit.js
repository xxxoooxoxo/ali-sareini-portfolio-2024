import * as THREE from 'three';
import { drawTex } from './look.js';

// The projection screens and classic-script edition use this canvas wordmark.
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

// The classic-script artifact uses procedural figures. Only that page needs this hat.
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
  const joint = root.worldToLocal(head.getWorldPosition(new THREE.Vector3()));
  cap.position.set(joint.x, joint.y + .185, joint.z);
  cap.rotation.x = -.025;
  cap.rotation.z = f.look.portrait === 'ali' ? -.092 : .015;
  cap.scale.set(.96,.90,.98);
  root.add(cap); head.attach(cap);

  if (f.look.portrait === 'ali') {
    const stud = piece(new THREE.OctahedronGeometry(.005),white,-.070,-.097,-.011);
    stud.name = 'Silver stud';
  }
  const print = new THREE.Mesh(new THREE.PlaneGeometry(.30,.065),
    new THREE.MeshBasicMaterial({map:drawTex(512,112,g=>nautilusMark(g,11,6,490)),transparent:true}));
  print.position.set(0,1.36,.13); root.add(print); f.spine.attach(print);
}
