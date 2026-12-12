// North is -Z. The radar uses the same walls, posts and fence as the player.
// The exit stays on the rim when it is beyond the map's range.
/**
 * @param {HTMLCanvasElement} canvas
 * @param {{rects: number[][], circles: number[][], fence?: ((x:number,z:number)=>boolean)|null,
 *   interactions: {x:number,z:number,label:string|null,kind?:string}[], exit: {x:number,z:number}|null}} world
 * @param {{pos:{x:number,z:number},heading:number}} player
 * @param {number} range
 * @param {number} [viewHeading]
 */
export function drawRadar(canvas, world, player, range, viewHeading = player.heading) {
  const g = canvas.getContext('2d');
  if (!g) return;
  const half = canvas.width / 2, radius = half - 2, scale = radius / range;
  const { x, z } = player.pos;
  g.save();
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.translate(half, half);
  g.beginPath(); g.arc(0, 0, radius, 0, 2 * Math.PI); g.clip();
  g.fillStyle = '#354741'; g.fillRect(-half, -half, canvas.width, canvas.height);
  const tile = range < 20 ? 4 : 8;
  for (let tx = Math.floor((x - range) / tile) * tile; tx < x + range; tx += tile) {
    for (let tz = Math.floor((z - range) / tile) * tile; tz < z + range; tz += tile) {
      const cx = (tx - x) * scale, cz = (tz - z) * scale;
      if (world.fence?.(tx + tile / 2, tz + tile / 2)) {
        g.fillStyle = '#223236'; g.fillRect(cx, cz, tile * scale, tile * scale);
      }
      g.strokeStyle = '#53625a'; g.lineWidth = .7; g.strokeRect(cx, cz, tile * scale, tile * scale);
    }
  }
  g.fillStyle = '#7c8271'; g.strokeStyle = '#a2a48a'; g.lineWidth = .7;
  for (const [x0, x1, z0, z1] of world.rects) {
    if (x1 < x-range || x0 > x+range || z1 < z-range || z0 > z+range) continue;
    const left = (x0-x)*scale, top = (z0-z)*scale, w = (x1-x0)*scale, h = (z1-z0)*scale;
    g.fillRect(left, top, w, h); g.strokeRect(left, top, w, h);
  }
  g.fillStyle = '#667365'; g.beginPath();
  for (const [cx, cz, r] of world.circles) {
    if (r < .45 || Math.abs(cx-x) > range+r || Math.abs(cz-z) > range+r) continue;
    g.moveTo((cx-x+r)*scale, (cz-z)*scale);
    g.arc((cx-x)*scale, (cz-z)*scale, r*scale, 0, Math.PI*2);
  }
  g.fill();
  // A view cone stays with the camera while the arrow turns with the walker.
  g.save();
  g.rotate(-viewHeading);
  const beam = g.createRadialGradient(0,0,0,0,0,radius);
  beam.addColorStop(0, '#ffefbf66'); beam.addColorStop(1, '#ffefbf00');
  g.fillStyle = beam; g.beginPath(); g.moveTo(0,0);
  g.arc(0,0,radius,Math.PI*.32,Math.PI*.68); g.fill(); g.restore();
  g.lineWidth = 1.8; g.strokeStyle = '#162326';
  let keepsake;
  for (const action of world.interactions) {
    if (!action.label) continue;
    if (action.kind === 'souvenir') { keepsake = action; continue; }
    if (Math.hypot(action.x-x, action.z-z) > range) continue;
    if (action.kind === 'radio') {
      const px = Math.round((action.x-x)*scale), py = Math.round((action.z-z)*scale);
      g.font = 'bold 14px sans-serif'; g.textAlign = 'center'; g.lineWidth = 2;
      g.strokeText('♪',px,py+4); g.fillStyle = '#ffcd82'; g.fillText('♪',px,py+4);
      continue;
    }
    g.beginPath(); g.arc((action.x-x)*scale, (action.z-z)*scale, 3.1, 0, Math.PI*2);
    g.fillStyle = '#e7ecde'; g.fill(); g.stroke();
  }
  if (keepsake) {
    const dx = (keepsake.x-x)*scale, dz = (keepsake.z-z)*scale;
    const fit = Math.min(1, (radius-8) / (Math.hypot(dx,dz) || 1));
    g.save(); g.translate(dx*fit,dz*fit);
    g.beginPath(); g.moveTo(0,-7);
    for (let i=0; i<4; i++) { g.lineTo(2,-2); g.lineTo(7,0); g.rotate(Math.PI/2); }
    g.closePath(); g.fillStyle = '#86ffdb'; g.stroke(); g.fill(); g.restore();
  }
  if (world.exit) {
    const dx = (world.exit.x-x)*scale, dz = (world.exit.z-z)*scale;
    const fit = Math.min(1, (radius-7) / (Math.hypot(dx,dz) || 1));
    g.save(); g.translate(dx*fit, dz*fit); g.rotate(Math.PI/4);
    g.fillStyle = '#ffd675'; g.fillRect(-3.6,-3.6,7.2,7.2); g.strokeRect(-3.6,-3.6,7.2,7.2); g.restore();
  }
  g.rotate(-player.heading);
  g.beginPath(); g.moveTo(0,8); g.lineTo(-5,-5); g.lineTo(0,-2); g.lineTo(5,-5); g.closePath();
  g.fillStyle = '#fffae5'; g.fill(); g.stroke(); g.restore();
}

// Trace the same path the car follows, starting at the lap seam. The gold
// part fills in as you drive. This miniature needs no separate map assets.
export function circuitMap(canvas, points) {
  const g = canvas.getContext('2d');
  const xs = points.map(p=>p.x), zs = points.map(p=>p.z);
  const left = Math.min(...xs), top = Math.min(...zs);
  const width = Math.max(...xs)-left, depth = Math.max(...zs)-top;
  const scale = Math.min((canvas.width-24)/width,(canvas.height-24)/depth);
  const coords = points.map(p=>[
    (p.x-left-width/2)*scale+canvas.width/2, (p.z-top-depth/2)*scale+canvas.height/2,
  ]);
  coords.push(coords[0]);
  g.lineCap = g.lineJoin = 'round';
  function trace(i, color, size) {
    g.beginPath();
    for (let p=0;p<=i;p++) g.lineTo(coords[p][0],coords[p][1]);
    g.strokeStyle=color; g.lineWidth=size; g.stroke();
  }
  let last = -1;
  return fraction => {
    const i = Math.round(fraction*points.length);
    if (i === last) return;
    last = i;
    const [x,y] = coords[i];
    g.clearRect(0,0,canvas.width,canvas.height);
    trace(points.length,'#101919',12);
    trace(points.length,'#98afa7',5);
    trace(i,'#ffc966',6);
    g.beginPath(); g.arc(x,y,8,0,Math.PI*2);
    g.fillStyle='#fff9dd'; g.fill();
    g.strokeStyle='#17221d'; g.lineWidth=3; g.stroke();
  };
}
