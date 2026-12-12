// Short, original effects rendered once per sound. The world mixer handles
// unlocking, muting, pausing and removing any tails on chapter changes.
import { radioRate } from './radio-score.js';

const duration = {
  stone: .15, wood: .18, sand: .22, wings: .86, click: .12, marker: .41, erase: .35,
  launch: .86, bell: 1.5, tags: .42, ball: .17, snow: .17,
};
const wave = (hz,t) => Math.sin(Math.PI*2*hz*t);

export function renderCue(name) {
  const samples = new Float32Array(Math.ceil(duration[name]*radioRate));
  let seed = 390, low = 0, mid = 0;
  for (let i=0; i<samples.length; i++) {
    const t = i/radioRate;
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    const noise = seed/2147483648-1;
    low += .095*(noise-low); mid += .42*(noise-mid);
    const grain = mid-low;
    let value = 0;
    switch (name) {
      case 'stone': case 'wood': {
        const floor = name === 'wood' ? 161 : 298;
        value = (.45*wave(floor,t)+.25*wave(floor*1.43,t)+grain)*Math.exp(-46*t)
          + .29*mid*Math.exp(-Math.abs(t-.067)*55);
        break;
      }
      case 'sand': case 'snow':
        value = (grain*.6 + low + .32*noise**7)*Math.sin(Math.PI*t/duration[name])**2;
        break;
      case 'wings':
        value = (low + .22*mid)*(.55+.45*wave(7.4,t))**2*Math.sin(t/.86*Math.PI);
        break;
      case 'marker': case 'erase': {
        const stroke = Math.sin(Math.PI*3*t/duration[name])**2;
        const squeak = wave(740,t+.00092*wave(17,t)) * .12;
        value = stroke * (name === 'marker' ? squeak + .28*grain : .58*mid);
        break;
      }
      case 'click':
        value = (grain+.25*wave(1520,t))*Math.exp(-t*104) + .34*mid*Math.exp(-Math.abs(t-.056)*135);
        break;
      case 'ball':
        value = (.52*wave(147-227*t,t)+mid*.83)*Math.exp(-26*t);
        break;
      case 'tags':
        value = (.19*wave(1706,t)+.12*wave(2450,t))*Math.exp(-32*(t%.109))*Math.exp(-4*t);
        break;
      case 'bell':
        value = (.29*wave(682,t)+.18*wave(1024,t)+.08*wave(1562,t))*Math.exp(-2.9*t);
        break;
      case 'launch':
        for (const [j,hz] of [392,494,587,784].entries()) {
          const age = t-j*.085;
          if (age>0) value += .19*wave(hz,age)*Math.exp(-6*age);
        }
        break;
    }
    samples[i] = Math.tanh(value)*Math.min(1,i/38,(samples.length-i)/180);
  }
  return samples;
}
