// The office travels as a few indexed batches with the room lighting baked
// into the vertices. See assets/office/export.py for the Blender conversion.
import * as THREE from 'three';
import { atlasTexture, hash, pixelTex } from '../engine/look.js';

function oakFloor(light) {
  // Preserve the soft shadows under each chair independently of the grain.
  const map = pixelTex(1792, 832, (x, y) => {
    const i = 2 * ((y >> 2) * 448 + (x >> 2));
    const row = Math.floor(y / 20), along = x + Math.floor(hash(row, 0, 1) * 248);
    const board = Math.floor(along / 248);
    const grain = Math.sin(y*2 + Math.sin(x*.016 + y*.13)*2.8);
    const tone = (.89 + hash(row, board, 2)*.2 + grain*.025 + .05*hash(x, y, 3))
      * (y%20 === 0 || along%248 === 0 ? .79 : 1);
    const shade = tone * light[i] / 220, sun = light[i+1] / 255;
    return [157*shade + 192*sun, 122*shade + 144*sun, 94*shade + 94*sun];
  });
  map.anisotropy = 4;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(17.92, 8.32), new THREE.MeshBasicMaterial({ map }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(8.96, .012, -4.16);
  return floor;
}

export async function furnishOffice(scene, door) {
  // Only fetch and unpack the model when the player enters the office.
  const { geometry, batches, logo, hinge } = await import('./office-asset.js');
  door.position.fromArray(hinge);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.48, .56),
    new THREE.MeshBasicMaterial({ map: atlasTexture(logo), transparent: true }));
  sign.position.set(13.66, 2.56, -3.56);
  sign.rotation.y = -Math.PI / 2;
  scene.add(sign);

  const bytes = Uint8Array.from(atob(geometry), c => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const buffer = await new Response(stream).arrayBuffer();
  const data = new DataView(buffer);
  let offset = 0;
  for (const [name, [count, length]] of Object.entries(batches)) {
    const positions = new Float32Array(count*3), colors = new Uint8Array(count*3);
    for (let i = 0; i < count*3; i += 3, offset += 10) {
      const scale = data.getUint8(offset+9) ? 128 : 2048;
      positions[i] = 8 + data.getInt16(offset, true) / scale;
      positions[i+1] = data.getInt16(offset+2, true) / scale;
      positions[i+2] = data.getInt16(offset+4, true) / scale;
      colors[i] = data.getUint8(offset+6);
      colors[i+1] = data.getUint8(offset+7);
      colors[i+2] = data.getUint8(offset+8);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3, true));
    // The ten-byte records can leave the next index buffer unaligned.
    geo.setIndex(new THREE.BufferAttribute(new Uint32Array(buffer.slice(offset, offset+length*4)), 1));
    offset += length*4;
    const opacity = name.endsWith('Glass') ? .14 : name === 'chairs' ? .58 : 1;
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      vertexColors: true, side: THREE.DoubleSide, transparent: opacity < 1, opacity, depthWrite: opacity === 1,
    }));
    mesh.name = name;
    (name.startsWith('door') ? door : scene).add(mesh);
  }
  scene.add(oakFloor(new Uint8Array(buffer, offset)));
}
