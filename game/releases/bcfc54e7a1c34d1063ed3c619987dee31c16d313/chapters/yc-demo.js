import { drawTex, hash } from '../engine/look.js';
import { nautilusMark } from '../engine/nautilus-outfit.js';

function paintSlide(g, slide) {
  g.save();
  g.scale(2,2);
  const paper=g.createLinearGradient(0,0,490,220);
  paper.addColorStop(0,['#e4f8fe','#134366','#dbf6ff'][slide]);
  paper.addColorStop(1,['#c0e7f3','#0b6988','#f3fbff'][slide]);
  g.fillStyle=paper; g.fillRect(0,0,512,256);
  if (slide === 0) {
    g.fillStyle='#f46724'; g.fillRect(27,23,23,23);
    g.fillStyle='#fff'; g.font='bold 18px Arial'; g.fillText('Y',32,41);
    g.fillStyle='#3b5766'; g.font='17px Arial'; g.fillText('Combinator',56,41);
    g.fillStyle='#ef6530'; g.font='bold 46px Arial'; g.fillText('S25 Demo Day',25,133);
    nautilusMark(g,28,157,177);
  } else if (slide === 1) {
    g.fillStyle='#0fb8cd'; g.fillRect(0,0,512,8);
    g.fillStyle='#b0f5ff'; g.font='bold 16px Arial'; g.fillText('NAUTILUS',26,40);
    g.fillStyle='#fff'; g.font='bold 37px Arial';
    g.fillText('Software for',26,117); g.fillText('car washes',26,158);
    g.strokeStyle='#7be5ef'; g.lineWidth=5; g.lineJoin='round';
    g.stroke(new Path2D('M300 184 V74 H462 V184 M316 184 V92 H446 V184 M329 168 V146 L341 139 L353 116 H409 L421 139 L433 146 V168 Z M338 140 H423 M340 154 H359 M403 154 H422'));
    g.fillStyle='#83eff6'; g.fillRect(337,171,12,11); g.fillRect(414,171,12,11);
  } else {
    nautilusMark(g,26,18,132);
    g.fillStyle='#20729c'; g.font='bold 28px Arial'; g.fillText('Revenue growth',26,89);
    g.strokeStyle='#97c4cf'; g.lineWidth=1;
    for(let i=0;i<4;i++) { g.beginPath(); g.moveTo(28,116+i*31); g.lineTo(481,116+i*31); g.stroke(); }
    // Illustrative trajectory only. No financial figures are implied.
    g.strokeStyle='#95b52c'; g.lineWidth=4;
    g.stroke(new Path2D('M36 205 L139 188 L242 181 L345 144 L470 78'));
    g.fillStyle='#a7bf32';
    for (const [x,y] of [[36,205],[139,188],[242,181],[345,144],[470,78]]) {
      g.beginPath(); g.arc(x,y,5,0,Math.PI*2); g.fill();
    }
    g.font='13px Arial'; g.fillStyle='#3f8ba8'; g.fillText('July',330,231); g.fillText('August',443,231);
  }
  const roll=g.createLinearGradient(0,0,0,16);
  roll.addColorStop(0,'#38526842'); roll.addColorStop(1,'#38526800');
  g.fillStyle=roll; g.fillRect(0,0,512,16);
  g.restore();
}

function rehearsalBoard(g) {
  g.fillStyle='#f5f7f4'; g.fillRect(0,0,256,128);
  g.fillStyle='#e95b1d'; g.fillRect(9,8,16,16);
  g.fillStyle='#fff'; g.font='bold 13px Arial'; g.fillText('Y',13,21);
  g.fillStyle='#233b51'; g.font='bold 11px Arial'; g.fillText('S25    /    PITCH PREP',32,20);
  g.strokeStyle='#43697f'; g.lineWidth=1.7;
  g.stroke(new Path2D('M12 34 H242 M18 49 L77 48 L78 88 L17 89 Z M100 48 H154 L155 90 H99 Z M181 48 H236 V90 L182 89 Z M81 64 L94 65 L89 60 M158 64 L174 65 L169 59'));
  g.font='italic 10px Arial';
  for (const [i,word] of ['Problem','Product','Growth'].entries())g.fillText(word,25+81*i,72);
  g.fillStyle='#ffce59'; g.fillRect(211,100,24,20); g.fillStyle='#e5825a'; g.fillRect(185,99,21,18);
}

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

export function demoDeck(world) {
  const screen = drawTex(1024,512,g => paintSlide(g,0));
  const board = drawTex(256,128,rehearsalBoard);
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
    // The little projector runs at 12 fps. Both screens and the
    // presenter's laptop use this one texture, even during the live demo.
    const frame = Math.floor(seconds*12);
    if (frame === lastFrame) return;
    lastFrame = frame;
    paintDemo(projector,seconds); screen.needsUpdate = true;
  });
  return {
    screen,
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
