export const streetLevel = x => 9*Math.sin(x/82) + 2*Math.sin((x+37)/47);
export const halfWheelbase = 2.8;
export const railHeight = .03;

// A double-ended streetcar dwells at each stop. Its local X axis always
// points up the same side of the hill, even when it travels in reverse.
export function streetcarPose(time) {
  const cycle = time % 32;
  const leg = Math.min(cycle, 32 - cycle);
  const phase = Math.max(0, Math.min(1, (leg - 2) / 12));
  const x = -21 - 22*phase*phase*(3 - 2*phase);
  const left = streetLevel(x - halfWheelbase), right = streetLevel(x + halfWheelbase);
  return { x, y: (left + right)/2 + railHeight, tilt: Math.atan2(right - left, 2*halfWheelbase) };
}
