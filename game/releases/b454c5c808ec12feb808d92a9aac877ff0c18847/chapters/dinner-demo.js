import { drawTex, hash } from '../engine/look.js';

// The two marker drawings become the two halves of the demo on stage.
function sketch(g, wash) {
  g.fillStyle = '#efeadd'; g.fillRect(0,0,256,128);
  g.strokeStyle = '#b94518'; g.lineWidth = 3; g.lineCap = g.lineJoin = 'round';
  g.fillStyle = '#333937'; g.font = 'bold 15px sans-serif';
  g.fillText(wash ? '01   /   CAR WASH' : '02   /   MEMBERSHIP',12,20);
  g.save(); g.rotate(-.025);
  const drawing = wash
    ? 'M18 104 L18 39 L137 39 L137 104 M25 104 L25 46 L130 46 L130 105 M14 106 H147 M40 91 L40 77 L53 73 L64 60 H93 L105 72 L116 76 L119 91 H109 M88 91 H64 M56 72 H103 M77 61 V72 M154 73 Q176 54 198 73 L190 62 M198 73 L184 77'
    : 'M30 50 Q31 43 44 44 L139 43 Q145 44 145 52 L145 98 L30 99 Z M32 58 L144 57 M148 78 Q164 74 176 66 M169 65 L176 66 L171 74 M181 83 L194 96 L230 54';
  g.stroke(new Path2D(drawing));
  for (const x of wash ? [54,98] : [48,72,96,120]) {
    g.beginPath(); g.arc(x,wash ? 91 : 78,wash ? 9 : 7,0,Math.PI*2); g.stroke();
  }
  if (wash) {
    g.font='italic bold 20px sans-serif'; g.fillText('SF',206,79);
    for (const x of [43,68,93,118]) { g.beginPath(); g.moveTo(x,49); g.lineTo(x-4,55); g.stroke(); }
  } else {
    g.font='italic 13px sans-serif'; g.fillText('come back!',161,114);
  }
  g.restore();
  g.fillStyle='#f7a148'; g.fillRect(216,4,27,18);
  g.fillStyle='#4a4239'; g.font='bold 10px monospace'; g.fillText(wash ? 'A' : 'B',226,16);
}

function paintDemo(g, time) {
  const phase = time % 6;
  g.save(); g.scale(2,2);
  g.fillStyle='#193f49'; g.fillRect(0,0,512,256);
  g.fillStyle='#fdf1ce'; g.font='bold 49px Georgia,serif'; g.fillText('Nautilus',26,61);
  g.fillStyle='#a5e8d5'; g.font='bold 15px monospace'; g.fillText('CAR WASH',396,42);
  g.fillText('DEMO   01',396,61);
  g.fillStyle='#83b9af'; g.fillRect(24,76,464,2);
  // The gate recognises a member, turns green and runs a cycle.
  const open = phase > 1.2 && phase < 5.4;
  g.fillStyle=open ? '#96e9c3' : '#ff9457';
  g.fillRect(59,102,15,104); g.fillRect(59,100,183,15); g.fillRect(230,102,14,104);
  g.fillStyle='#9fb6ac'; g.fillRect(25,204,464,4);
  g.save();
  g.translate(-110 + phase*110,0);
  g.fillStyle='#ff9f51';
  g.fill(new Path2D('M0 189 L4 161 L21 159 L40 137 H80 L105 159 L128 164 L130 189Z'));
  g.fillStyle='#17343a';
  g.fill(new Path2D('M31 159 L44 143 H61 V159Z M67 143 H79 L96 159 H67Z'));
  for (const x of [28,102]) {
    g.fillStyle='#14292e'; g.beginPath(); g.arc(x,189,14,0,Math.PI*2); g.fill();
    g.fillStyle='#efd7aa'; g.beginPath(); g.arc(x,189,7,0,Math.PI*2); g.fill();
  }
  g.restore();
  if (open && phase < 3.25) {
    g.strokeStyle='#dafffb'; g.lineWidth=2; g.beginPath();
    for (let i=0; i<50; i++) {
      const y=118+(time*128+i*13)%78, x=88+hash(i,2,34)*134;
      g.moveTo(x,y); g.lineTo(x-2,y+6);
    }
    g.stroke();
  }
  g.fillStyle=open ? '#96e9c3' : '#ffbd73';
  g.font='bold 18px monospace'; g.fillText(open ? '✓  MEMBER' : 'SCAN PLATE',319,125);
  for (let i=0; i<4; i++) {
    g.fillStyle=phase > i+1 ? '#aff9d0' : '#46676b';
    g.fillRect(320+i*35,136,30,6);
  }
  g.restore();
}

export function dinnerDemo(world, screen, board, paintSlide) {
  let slide = 0, queued = false, sketches = 0, seconds = 0, lastFrame = -1;
  const projector = screen.image.getContext('2d');
  function present(index) {
    slide = index; queued = false; seconds = 0; lastFrame = -1;
    if (slide === 3) paintDemo(projector,0);
    else paintSlide(projector,slide);
    screen.needsUpdate = true;
  }
  world.ticks.push((_time,dt) => {
    if (slide !== 3) return;
    seconds += dt;
    // The little projector runs at 12 fps. Both the screen and the
    // presenter's laptop use this one texture, even during the live demo.
    const frame = Math.floor(seconds*12);
    if (frame === lastFrame) return;
    lastFrame = frame;
    paintDemo(projector,seconds); screen.needsUpdate = true;
  });
  return {
    get slide() { return slide; },
    get prompt() { return queued ? 'Run Nautilus demo' : slide === 3 ? 'Back to slides' : 'Next slide'; },
    next() {
      present(queued ? 3 : (slide+1) % (sketches === 2 ? 4 : 3));
      world.cue?.(slide === 3 ? 'launch' : 'click');
    },
    sketchpad(z) {
      const sheet = drawTex(256,128,g=>g.drawImage(board.image,0,0));
      let drawn = false;
      return {
        sheet,
        get drawn() { return drawn; },
        toggle() {
          const g = sheet.image.getContext('2d');
          drawn = !drawn; sketches += drawn ? 1 : -1;
          queued = sketches === 2;
          if (drawn) {
            sketch(g,z>0);
            world.announce?.(queued ? 'Demo ready' : 'One more sketch',
              queued ? 'Try the laptop by the stage' : z > 0 ? 'East wall · By the stage' : 'East wall · By the door');
          } else {
            g.drawImage(board.image,0,0);
            if (slide === 3) present(0);
            world.announce?.('Board cleared');
          }
          sheet.needsUpdate = true;
          world.cue?.(drawn ? 'marker' : 'erase');
        },
      };
    },
  };
}
