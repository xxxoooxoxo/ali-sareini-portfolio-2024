import { drawTex, hash } from '../engine/look.js';

function grain(g, w, h, amount) {
  const pixels = g.getImageData(0,0,w,h);
  for (let i=0;i<pixels.data.length;i+=4) {
    const variation = (hash(i,4,65)-.5)*amount;
    for (let c=0;c<3;c++) pixels.data[i+c] += variation;
  }
  g.putImageData(pixels,0,0);
}

// The floor is laid along the aisles. Stagger the joints across the tile seam.
export function floorboards(width, length) {
  return drawTex(512,1024,(g,w,h) => {
    g.fillStyle = '#56352a'; g.fillRect(0,0,w,h);
    for (let i=0;i<16;i++) {
      const x = i*32, offset = Math.floor(hash(i,1,23)*h);
      for (let k=-1;k<1;k++) {
        const y = offset + k*h, tone = hash(i,2,17);
        g.fillStyle = `rgb(${98+tone*28},${57+tone*23},${39+tone*19})`;
        g.fillRect(x+1,y+1,31,h-2);
        for (let s=0;s<90;s++) {
          g.strokeStyle = s%3 ? '#ffc99516' : '#32170721';
          g.lineWidth = .4 + hash(i,s,45)*1.1;
          const a=x+1+hash(i,s,27)*29, b=y+hash(i,s,88)*h;
          g.beginPath(); g.moveTo(a,b); g.quadraticCurveTo(a+1,b+55,a-.5,b+145); g.stroke();
        }
        g.fillStyle='#e6b38045'; g.fillRect(x+1,y+1,1,h-2);
      }
    }
    grain(g,w,h,13);
  },width/2.46,length/4.92);
}

export function plaster() {
  return drawTex(128,128,(g,w,h) => {
    g.fillStyle='#f8f6f1'; g.fillRect(0,0,w,h); grain(g,w,h,12);
  });
}

export function windowLight(arched) {
  return drawTex(256,384,(g,w,h) => {
    const sky = g.createLinearGradient(0,0,62,h);
    sky.addColorStop(0,'#98b2c8'); sky.addColorStop(.58,'#d7edf9'); sky.addColorStop(1,'#fffdf2');
    g.fillStyle=sky; g.fillRect(0,0,w,h);
    if (arched) {
      g.fillStyle='#f6ffff';
      g.beginPath(); g.arc(128,133,121,Math.PI,2*Math.PI); g.lineTo(249,h); g.lineTo(7,h); g.fill();
      g.fillStyle='#b6c9ce'; g.fillRect(0,126,256,12); g.fillRect(120,0,16,384);
      g.fillStyle='#e4f3f9'; g.fillRect(0,127,256,4); g.fillRect(122,0,6,384);
      g.fillStyle='#94aabc3d'; g.fillRect(0,300,w,84);
    } else {
      const shade=g.createLinearGradient(0,0,0,h);
      for (const p of [.25,.54,.85]) {
        shade.addColorStop(p-.07,'#718fa300'); shade.addColorStop(p,'#7087a64a');
        shade.addColorStop(p+.04,'#cad6df00');
      }
      g.fillStyle=shade; g.fillRect(0,0,w,h);
    }
    const edge=g.createLinearGradient(0,0,w,0);
    edge.addColorStop(0,'#77899782'); edge.addColorStop(.09,'#c7e5f320');
    edge.addColorStop(.94,'#dbeefd50'); edge.addColorStop(1,'#819bb977');
    g.fillStyle=edge; g.fillRect(0,0,w,h);
    grain(g,w,h,7);
  });
}

export function softLight() {
  return drawTex(128,128,(g,w,h) => {
    const beam = g.createRadialGradient(64,64,2,64,64,63);
    beam.addColorStop(0,'#fff'); beam.addColorStop(.45,'#ffffff66'); beam.addColorStop(1,'#ffffff00');
    g.fillStyle=beam; g.fillRect(0,0,w,h);
  });
}

export function badge() {
  return drawTex(64,96,g => {
    g.fillStyle='#fffdfa'; g.fillRect(0,0,64,96);
    g.fillStyle='#ec5320'; g.fillRect(0,0,64,21); g.fillRect(0,84,64,12);
    g.fillStyle='#fff'; g.font='bold 13px Arial'; g.fillText('Y   S25',7,15);
    g.fillStyle='#262932'; g.fillRect(7,35,45,6); g.fillRect(7,48,34,3);
    for(let i=0;i<19;i++)g.fillRect(5+i*2.8,63,i%2+1,12);
  });
}
