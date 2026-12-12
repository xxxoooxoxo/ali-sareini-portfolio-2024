import * as THREE from 'three';
import { DriveMotor } from '../engine/drive-motor.js';
import { clamp } from '../engine/look.js';
import { carLensTexture } from '../engine/kit-textures.js';
import { makeCityscape, streetLevel } from './cityscape.js';

const cities = new WeakMap(); // Reuse the static city when this game revisits SF.
const startingLine = 18;
export function makeCityDrive(world, car, trafficCars) {
  const parking = car.position.clone(), parkedRotation = car.rotation.clone();
  let city = null;
  const traffic=trafficCars.map(mesh=>({mesh,distance:0,lane:-2.7,pace:15,
    original:mesh.position.clone(),rotation:mesh.rotation.clone()}));
  const behind=new THREE.Vector3(), ahead=new THREE.Vector3(), tangent=new THREE.Vector3();
  const pointAt = (s, target) => city.path.getPoint(((s % city.length + city.length) % city.length) / city.length,target);
  function pose(s,lane,target) {
    pointAt(s,target);
    pointAt(s+.2,tangent).sub(target).normalize();
    target.x-=tangent.z*lane; target.z+=tangent.x*lane;
    target.y = streetLevel(target.x) + .035;
    return Math.atan2(tangent.x,tangent.z);
  }
  // Light the existing rear lenses rather than floating new lamps behind the body.
  const lenses=car.children.find(part=>part.material?.map===carLensTexture());
  const paint=car.children.find(part=>part.material?.isMeshPhongMaterial && !part.userData.tyreRadius).material;
  const parkedGlow=paint.emissive.clone(), parkedLenses=lenses.material;
  const runningLenses=parkedLenses.clone();
  runningLenses.emissiveMap=runningLenses.map;
  runningLenses.emissive.setHex(0xffebd6);
  const rear=lenses.geometry.clone(), positions=rear.attributes.position, rearIndices=[];
  for (let i=0;i<positions.count;i++) if (positions.getZ(i)<0) rearIndices.push(i);
  rear.setIndex(rearIndices);
  const brakeLamps=new THREE.Mesh(rear,new THREE.MeshBasicMaterial({color:0xff4d39,side:THREE.DoubleSide}));
  brakeLamps.name='Brake lights'; brakeLamps.position.z=-.006; brakeLamps.visible=false; car.add(brakeLamps);
  const wheels=car.children.filter(part=>part.userData.tyreRadius);
  let motor = null, orbit = 0, height = 0, zoom = 0, hold = 0, rearView = false;
  function alignToStreet(mesh, heading, lean = 0) {
    const x = mesh.position.x, slope = (streetLevel(x+1)-streetLevel(x-1))*.5;
    const pitch = -Math.atan(slope*Math.sin(heading));
    const roll = Math.atan(slope*Math.cos(heading)*Math.cos(pitch));
    mesh.rotation.set(pitch, heading, roll+lean, 'YXZ');
  }
  function positionCarAndCamera(camera, dt, lookBack) {
    const heading=pose(motor.distance,motor.lane,car.position);
    alignToStreet(car,heading-Math.atan2(motor.sideSpeed, Math.max(motor.speed,.5)),motor.sideSpeed*.008);
    const sign = lookBack ? -1 : 1;
    const portrait = clamp((1-camera.aspect)/.55);
    const chase = Math.max(6.5,7.8+motor.speed*.045+zoom) + portrait*2.8;
    pose(motor.distance-sign*chase,motor.lane,behind);
    // A lane on the inside of a bend is much shorter than the centreline.
    // Use its direction, but keep a full camera boom behind the fastback.
    const x = (behind.x-car.position.x)*sign, z = (behind.z-car.position.z)*sign;
    const angle = Math.atan2(-x,-z)-heading;
    const trail = heading + Math.atan2(Math.sin(angle),Math.cos(angle))*.53 + orbit;
    behind.x = car.position.x-sign*Math.sin(trail)*chase;
    behind.z = car.position.z-sign*Math.cos(trail)*chase;
    behind.y = streetLevel(behind.x)+3.15+height+portrait*.54;
    // Switch ends immediately when looking back. Interpolating the camera
    // across the roof put it inside the car for a few frames.
    if (dt===0 || rearView !== Boolean(lookBack)) camera.position.copy(behind);
    else camera.position.lerp(behind,1-Math.exp(-dt*13));
    rearView = Boolean(lookBack);
    city.keepCameraClear(car.position,camera.position);
    const lead = (3.2 - 2.8*portrait)*Math.max(0,1-Math.abs(orbit));
    pose(motor.distance+sign*lead,motor.lane,ahead);
    ahead.y += 1.15;
    camera.lookAt(ahead);
    for (const npc of traffic) {
      alignToStreet(npc.mesh,pose(npc.distance,npc.lane,npc.mesh.position));
    }
    city.lightAt(car.position);
    const night=city.setEvening(motor.lap-1+motor.lapDistance/city.length);
    city.paintRoad(car,night,brakeLamps.visible);
    runningLenses.emissiveIntensity=.15+night*.96;
    paint.emissive.copy(parkedGlow).lerp(nightGlow,night);
  }
  const nightGlow = new THREE.Color(0x1a2335);
  return {
    car,
    get scene() { return city?.scene; },
    get length() { return city?.length ?? 0; },
    get circuit() { return city?.circuit; },
    get motor() { return motor; },
    start(camera) {
      if (!city) {
        city=cities.get(camera) ?? makeCityscape();
        cities.set(camera,city);
        city.circuit ??= Array.from({length:180},(_,i) =>
          pointAt(startingLine + i*city.length/180,new THREE.Vector3()));
      }
      city.scene.add(car);
      lenses.material = runningLenses;
      car.rotation.order='YXZ';
      motor=new DriveMotor(city.length,startingLine);
      orbit=height=zoom=hold=0;
      traffic.forEach((npc,i)=>{
        npc.original.copy(npc.mesh.position);npc.rotation.copy(npc.mesh.rotation);
        npc.distance=(i+.4)*city.length/traffic.length;
        city.scene.add(npc.mesh);npc.mesh.rotation.order='YXZ';
      });
      positionCarAndCamera(camera,0,false);
    },
    update(dt, controls, camera) {
      city.tick(dt);
      const s=motor.distance;
      motor.update(dt,controls.ahead,controls.right,traffic,city.speedLimit(s));
      const travelled=(motor.distance-s+city.length)%city.length;
      for(const wheel of wheels) {
        wheel.rotation.x=(wheel.rotation.x+travelled/wheel.userData.tyreRadius)%(Math.PI*2);
        if(wheel.userData.frontAxle) wheel.rotation.y-= (wheel.rotation.y+controls.right*.24)*(1-Math.exp(-dt*8));
      }
      brakeLamps.visible=controls.ahead<0;
      zoom=clamp(zoom+(controls.zoom||0),-2.5,5);
      if (controls.lookX || controls.lookY) {
        orbit=clamp(orbit-controls.lookX*.006,-Math.PI,Math.PI);
        height=clamp(height+controls.lookY*.012,-1.4,3.0); hold=1.3;
      } else if (hold>0) hold-=dt;
      else { orbit*=Math.exp(-3*dt); height*=Math.exp(-3*dt); }
      positionCarAndCamera(camera,dt,controls.lookBack);
    },
    park() {
      motor=null; brakeLamps.visible=false;
      lenses.material = parkedLenses;
      runningLenses.dispose();
      paint.emissive.copy(parkedGlow);
      for(const wheel of wheels) wheel.rotation.set(0,0,0);
      world.scene.add(car); car.position.copy(parking); car.rotation.copy(parkedRotation);
      for (const npc of traffic) { world.scene.add(npc.mesh); npc.mesh.position.copy(npc.original); npc.mesh.rotation.copy(npc.rotation); }
    },
  };
}
