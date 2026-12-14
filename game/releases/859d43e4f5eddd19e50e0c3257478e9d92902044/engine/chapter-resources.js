// Three keeps GPU buffers, textures and programs until their owners are disposed.
// Take the inventory before moving the player, radio markers or cars between scenes.
export function chapterResources(world) {
  const resources = new Set();
  function visit(node) {
    if (node.geometry) resources.add(node.geometry);
    if (node.skeleton) resources.add(node.skeleton);
    if (node.isInstancedMesh) resources.add(node);
    if (node.shadow?.dispose) resources.add(node.shadow);
    if (!node.material) return;
    for (const material of [].concat(node.material)) {
      if (!material || resources.has(material)) continue;
      resources.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) resources.add(value);
      if (material.isShaderMaterial) {
        for (const uniform of Object.values(material.uniforms)) {
          if (uniform.value?.isTexture) resources.add(uniform.value);
        }
      }
    }
  }
  world.scene.traverse(visit);
  world.drive?.scene?.traverse(visit);
  return resources;
}

export function releaseChapter(outgoing, nextWorld) {
  // The props, outfits and portraits reuse materials and geometry across chapters.
  for (const shared of chapterResources(nextWorld)) outgoing.delete(shared);
  for (const resource of outgoing) resource.dispose();
}

// Builders are synchronous. A texture may be a blank canvas until an embedded
// image loads and paints into it, so inspecting material.map.image isn't enough.
const pending = new Set();
export function loadAtlas(url, paint) {
  const image = new Image();
  const ready = new Promise(resolve => {
    image.onload = () => {
      try { paint(image); } finally { resolve(); }
    };
    // An optional detail failing to decode must not strand the player.
    image.onerror = () => resolve();
  });
  pending.add(ready);
  ready.then(() => {
    pending.delete(ready);
    image.onload = image.onerror = null;
  });
  image.src = url;
  return image;
}

export async function readyTextures() {
  while (pending.size) await Promise.all(pending);
}
