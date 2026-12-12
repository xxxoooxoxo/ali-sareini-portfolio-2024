// Each chapter leaves a different cancellation mark on a print. Coordinates
// are in a 100 x 100 stamp, with the local skyline above the chapter number.
const postmarks = {
  uva: { ink: '#9d432c', path: 'M31 42 A19 19 0 0 1 69 42 M24 46 L50 36 L76 46 Z M27 62 H73 M32 46 V61 M44 46 V61 M56 46 V61 M68 46 V61' },
  dartmouth: { ink: '#245245', path: 'M40 60 V28 H60 V60 M36 28 L50 15 L64 28 Z M26 60 H74 M25 55 L31 40 L37 55 Z M63 55 L69 40 L75 55 Z M55 39 A5 5 0 1 1 45 39 A5 5 0 1 1 55 39' },
  yc: { ink: '#c45528', path: 'M24 24 H76 V55 H24 Z M50 55 V63 M40 63 H60 M31 46 L41 36 L51 42 L67 30 M58 30 H67 V39' },
  office: { ink: '#146072', path: 'M26 61H74 M32 61V25H68V61 M39 34H45 M55 34H61 M39 42H45 M55 42H61 M45 61V51H55V61' },
  sf: { ink: '#aa422c', path: 'M18 51 H82 M31 57 V28 H39 V58 M61 58 V28 H69 V57 M17 44 Q30 40 31 27 M39 27 Q50 53 61 27 M69 27 Q70 40 83 44 M21 61 Q28 56 35 61 T50 61 T65 61 T79 61' },
};

function stamp(g, chapter, number) {
  g.translate(888, 33); g.rotate(-.14);
  g.strokeStyle = g.fillStyle = postmarks[chapter].ink;
  g.lineWidth = 2.4;
  for (const r of [48,43]) {
    g.beginPath(); g.arc(50,50,r,0,Math.PI*2); g.stroke();
  }
  g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 3;
  g.stroke(new Path2D(postmarks[chapter].path));
  g.font = 'bold 13px monospace'; g.textAlign = 'center';
  g.fillText('AHS ' + number, 50, 80);
  for (const y of [35,45,55,65]) {
    g.beginPath(); g.moveTo(-95,y);
    g.bezierCurveTo(-65,y-16,-37,y+10,-7,y-1); g.stroke();
  }
}

/**
 * Print the whole camera frame, including portrait views. The game canvas
 * stays at its usual resolution, so taking a photo never resizes the scene.
 * @param {HTMLCanvasElement} source
 * @param {{id:string, title:string, name:string}} chapter
 * @param {number} index
 * @param {boolean} driving
 */
export function postcard(source, chapter, index, driving) {
  const sheet = document.createElement('canvas');
  const width = Math.min(1280, Math.round(1640 * source.width / source.height));
  const margin = Math.round(width*.033);
  const height = Math.round(width * source.height / source.width);
  sheet.width = width + 2*margin;
  sheet.height = height + margin + Math.round(width*.155);
  const g = sheet.getContext('2d');
  g.fillStyle = '#f6edda'; g.fillRect(0,0,sheet.width,sheet.height);
  g.drawImage(source,margin,margin,width,height);
  g.strokeStyle = '#422d221f'; g.lineWidth = 2; g.strokeRect(margin,margin,width,height);
  g.translate(margin,height+margin);
  g.scale(width/1000,width/1000);
  const number = String(index+1).padStart(2,'0');
  g.fillStyle = '#282923'; g.font = 'italic bold 68px Georgia,serif';
  g.fillText(driving ? 'City Drive' : chapter.title, 0,78,780);
  g.fillStyle = postmarks[chapter.id].ink; g.font = 'bold 21px monospace';
  g.fillText(chapter.name.toUpperCase() + '   /   CHAPTER ' + number, 4,117,772);
  stamp(g,chapter.id,number);
  return sheet.toDataURL('image/png');
}
