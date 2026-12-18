// Tailor the player's jacket without changing the bystander or YC outfits.
import { Figure } from './figure-blender.js';
import { smooth } from './look.js';

// Fit the jacket a little lower over the waistband and loosen the trouser
// legs. Only the player's copy changes. Keep the original sole and cuff
// vertices, skin weights, texture coordinates and animation clips.
function fitLeather(body) {
  const geo = body.geometry.clone(), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const reach = Math.abs(x);
    const waist = smooth(.84,1.07,y)*(1-smooth(1.13,1.42,y));
    const leg = smooth(.12,.28,y)*(1-smooth(.70,.89,y));
    const centre = .104*Math.sign(x);
    // In the bind pose the sleeves extend sideways, falling slightly from
    // shoulder to wrist. Widen each cross section about that centreline.
    const bulk = .34 - .17*smooth(.43,.55,reach) + .25*smooth(.55,.68,reach);
    const arm = smooth(.206,.30,reach)*(1-smooth(.6,.68,reach))*bulk;
    const along = (reach-.28)/.42;
    const sleeveY = 1.497-.037*along, sleeveZ = .032*along;
    p.setXYZ(i, x + .14*leg*(x-centre), y-.076*waist+arm*(y-sleeveY), z+.11*leg*(z-.025)+arm*(z-sleeveZ));
  }
  body.geometry = geo;
}

// Low-contrast leather grain and seams, indexed in the unposed mesh so
// the yoke follows the shoulders and the cuffs turn with the forearms.
function jacketDetails(material) {
  const shade = material.onBeforeCompile;
  material.customProgramCacheKey = () => 'ali-jacket-seams';
  material.onBeforeCompile = shader => {
    shade(shader);
    shader.vertexShader = 'varying vec3 garment;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\ngarment = position;');
    shader.fragmentShader = 'varying vec3 garment;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        float x = abs(garment.x), y = garment.y;
        if (y > 1.045 && x < .72) {
          float back = 1. - smoothstep(-.04,.025,garment.z);
          float yoke = y - 1.375 - .35*x;
          float shoulder = 1. - smoothstep(.16,.235,x);
          float seam = abs(yoke)*shoulder + abs(x-.69)*(1.-shoulder);
          float ridge = 1. - smoothstep(.001,.006,seam);
          float crease = sin(y*118. + 1.7*sin(x*38.)) * (1. - smoothstep(1.08,1.29,y));
          float sleeve = smoothstep(.23,.32,x);
          float fold = mix(crease, sin(x*88. + 35.*garment.z), sleeve);
          outgoingLight += vec3(.063,.072,.084) * (ridge*max(sleeve,back)
            + .30*back*shoulder*smoothstep(-.015,.02,yoke) + .14*fold);
        }
        #include <opaque_fragment>`);
  };
}

export class AliPlayer extends Figure {
  constructor(look = {}) {
    super({ ...look, portrait: 'ali', height: look.height || 1.8 });
    if (this.hero) {
      const body = this.meshes.find(mesh => mesh.name === 'Ali_Body');
      fitLeather(body);
      jacketDetails(body.material);
      this.rig.scale.x *= 1.029;
    }
    // Match the effective UVA head width, including the jacket rig scale.
    this.head.scale.set(this.hero ? 1.064 : 1.064 * 1.029, 1.025, 1.053);
  }
}
