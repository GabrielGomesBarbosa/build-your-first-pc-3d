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
  label.name = 'psuLabel';
  label.position.set(0, 0.38, 0.453);
  g.add(label);

  // Modular cable sockets
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      g.add(box(0.014, 0.09, 0.16, new THREE.MeshStandardMaterial({ color: 0x262a33, roughness: 0.6 }), 0.756, 0.25 + r * 0.2, -0.3 + c * 0.2));
    }
  }

  // Rear exhaust honeycomb mesh + realistic 3-prong C14 AC inlet + red rocker switch
  g.add(box(0.012, 0.52, 0.42, materials.vent, -0.754, 0.37, -0.18));

  // Red I/O power rocker switch
  const switchBezel = box(0.022, 0.14, 0.095, materials.black, -0.756, 0.53, 0.24, 0.006);
  const switchRocker = box(0.028, 0.1, 0.068, new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }), -0.764, 0.53, 0.24, 0.006);
  switchRocker.rotation.z = 0.14;
  g.add(switchBezel, switchRocker);

  // Recessed C14 AC inlet with 3 metal prongs
  g.add(box(0.024, 0.16, 0.23, materials.black, -0.756, 0.29, 0.24, 0.008));
  g.add(box(0.018, 0.115, 0.185, materials.matte, -0.762, 0.29, 0.24));
  [
    [0.32, 0.24],
    [0.265, 0.195],
    [0.265, 0.285],
  ].forEach(([py, pz]) => {
    g.add(box(0.022, 0.026, 0.014, materials.alu, -0.768, py, pz));
  });

  return g;
}
