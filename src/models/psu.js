import { box, labelPlane, makeFan } from './primitives.js';
import { createPSULabelTexture } from '../materials/textures.js';

/**
 * 750W 80+ Gold fully modular power supply with realistic voltage rail sticker.
 */
export function buildPSU({ materials, createRGBMat, createRGBHalo, rotors }) {
  const g = new THREE.Group();

  // Main chassis body
  g.add(box(1.5, 0.73, 0.9, materials.matte, 0, 0.365, 0, 0.03));

  // Top grille frame around fan
  g.add(
    box(0.48, 0.12, 0.9, materials.matte, -0.51, 0.79, 0),
    box(0.28, 0.12, 0.9, materials.matte, 0.61, 0.79, 0),
    box(0.74, 0.12, 0.08, materials.matte, 0.1, 0.79, 0.41),
    box(0.74, 0.12, 0.08, materials.matte, 0.1, 0.79, -0.41)
  );

  const fan = makeFan({ size: 0.72, offset: 0.9, materials, createRGBMat, createRGBHalo, rotors });
  fan.rotation.x = -Math.PI / 2;
  fan.position.set(0.1, 0.79, 0);
  g.add(fan);

  // Concentric wire fan guard
  [0.12, 0.22, 0.32].forEach((r) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 6, 48), materials.gun);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0.1, 0.855, 0);
    g.add(ring);
  });
  g.add(
    box(0.7, 0.008, 0.012, materials.gun, 0.1, 0.855, 0),
    box(0.012, 0.008, 0.7, materials.gun, 0.1, 0.855, 0)
  );

  // High-resolution voltage-rail rating sticker
  const label = labelPlane(1.22, 0.54, createPSULabelTexture(), { roughness: 0.35, metalness: 0.1 });
  label.position.set(0, 0.38, 0.453);
  g.add(label);

  // Modular cable sockets
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      g.add(box(0.014, 0.09, 0.16, new THREE.MeshStandardMaterial({ color: 0x262a33, roughness: 0.6 }), 0.756, 0.25 + r * 0.2, -0.3 + c * 0.2));
    }
  }

  // Rear AC socket + red switch
  g.add(
    box(0.014, 0.12, 0.07, new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45 }), -0.756, 0.6, 0.25),
    box(0.014, 0.14, 0.2, materials.black, -0.756, 0.35, 0.25)
  );

  return g;
}
