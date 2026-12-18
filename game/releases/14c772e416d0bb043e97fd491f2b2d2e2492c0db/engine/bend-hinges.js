import * as THREE from 'three';

// The classic-script figure uses simple hinges. Bend a two-link limb toward a
// target in figure space, with the elbow outward or the knee forward.
export function bendHinges(figure, upper, lower, tip, target, bend) {
  const start = figure.root.worldToLocal(upper.getWorldPosition(new THREE.Vector3()));
  const dir = target.clone().sub(start), first = lower.position.length(), second = tip.position.length();
  const distance = THREE.MathUtils.clamp(dir.length(), Math.abs(first - second) + .001, first + second - .001);
  dir.normalize();
  const along = (first * first - second * second + distance * distance) / (2 * distance);
  const middle = dir.clone().multiplyScalar(along)
    .addScaledVector(bend.addScaledVector(dir, -bend.dot(dir)).normalize(), Math.sqrt(Math.max(0, first * first - along * along)));
  const rootTurn = figure.root.getWorldQuaternion(new THREE.Quaternion());
  const aim = (joint, child, direction) => {
    direction.applyQuaternion(rootTurn).applyQuaternion(joint.parent.getWorldQuaternion(new THREE.Quaternion()).invert());
    joint.quaternion.setFromUnitVectors(child.position.clone().normalize(), direction.normalize());
  };
  aim(upper, lower, middle.clone());
  aim(lower, tip, dir.multiplyScalar(distance).sub(middle));
  tip.quaternion.copy(tip.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(rootTurn));
}
