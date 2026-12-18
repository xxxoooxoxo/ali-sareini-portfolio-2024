// Approach the crown from the front or either flank. The seated dogs have
// their neck further back than the standing one. Walk around the haunches
// when approaching from behind, and reject paths through people or props.
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
export const PET_SECONDS = 2;

function petPath(world, player, dog, crown) {
  const {pos, motor} = player;
  const yaw = dog.rotation.y;
  const at = (origin, a, r) => ({
    x: origin.x + r*Math.sin(a+yaw),
    z: origin.z + r*Math.cos(a+yaw),
  });
  const start = angle(Math.atan2(pos.x-crown.x,pos.z-crown.z)-yaw);
  const facing = clamp(start,-1.5,1.5);
  const clear = (from,to) => {
    const n = Math.ceil(distance(from,to)/.08);
    let previousY = world.ground(from.x,from.z);
    for (let i=1; i<=n; i++) {
      const x=from.x+(to.x-from.x)*i/n, z=from.z+(to.z-from.z)*i/n;
      const y=world.ground(x,z);
      if (Math.abs(y-previousY)>.16 || world.bodyBlocked(x,z,motor.radius,y,motor.height)) return false;
      previousY = y;
    }
    return true;
  };
  let best, shortest=Infinity;
  for (const a of [facing, -1.5, 1.5, -.95, .95, -.45, .45, 0]) {
    const end = at(crown,a,.71*player.figure.root.scale.y);
    const side = Math.sign(a || start || 1);
    const via = at(dog.position,side*1.98,.94);
    const rear = at(dog.position,side*2.76,.94);
    const path = [end];
    if (!clear(pos,end)) {
      if (!clear(via,end)) continue;
      path.unshift(via);
      if (!clear(pos,via)) {
        if (!clear(pos,rear) || !clear(rear,via)) continue;
        path.unshift(rear);
      }
    }
    const length = path.reduce((d,p,i)=>d+distance(p,path[i-1] || pos),0);
    if (length < shortest) {
      best = {path, heading:yaw+a+Math.PI+.19, turn:clamp(a,-1,1)};
      shortest = length;
    }
  }
  return best;
}

export function beginPet(world, player, dog, crown) {
  const plan = petPath(world,player,dog,crown);
  if (!plan) return null;
  const {path, heading, turn} = plan;
  player.motor.cancelInput();
  return {
    dog, turn, heading, goal:path.at(-1), age:0, elapsed:0,
    // Two complete strokes between reaching the fur and lifting away.
    get stroke() { return Math.cos((this.elapsed-.48)*Math.PI*4/1.08); },
    // Feed the normal character motor so steps, collisions and footsteps
    // still work. Stop before reaching down. Movement returns control.
    steer(dt, axes, interrupt) {
      this.age += dt;
      if (interrupt || (this.age>.2 && Math.hypot(axes.ahead,axes.right)>.1) || this.age>5) {
        world.pet = null;
        return null;
      }
      while (path.length && distance(path[0],player.pos)<.025) path.shift();
      if (path.length) {
        const dx=path[0].x-player.pos.x, dz=path[0].z-player.pos.z;
        const d=Math.hypot(dx,dz), speed=Math.min(1/d, 6);
        return {ahead:dx*speed, right:dz*speed, walk:true};
      }
      if (!this.elapsed) player.motor.cancelInput();
      this.elapsed += dt;
      if (this.elapsed>=PET_SECONDS) world.pet=null;
      return {ahead:0,right:0,heading};
    },
  };
}
