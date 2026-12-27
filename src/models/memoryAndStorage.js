import { box, cyl, labelPlane } from './primitives.js';
import { createLabelTexture } from '../materials/textures.js';

function buildRAMStick({ materials, createRGBMat, offset }) {
  const g = new THREE.Group();
  g.add(box(0.018, 0.32, 1.24, materials.green, 0, 0.16, 0));
  g.add(box(0.02, 0.03, 1.18, materials.gold, 0, 0.015, 0));
  [-1, 1].forEach((side) => {
    g.add(box(0.014, 0.36, 1.27, materials.gun, side * 0.016, 0.2, 0, 0.005));
  });
  g.add(box(0.052, 0.062, 1.25, createRGBMat(offset), 0, 0.41, 0, 0.01));

  const label = labelPlane(
    0.84,
    0.17,
    createLabelTexture(['DDR5 · 16 GB', '6000 MT/s · CL30'], { bg: '#161b22', fg: '#e5e7eb', w: 512, h: 128, size: 54, accent: '#00e5ff' })
  );
  label.name = 'ramLabel';
  label.rotation.y = Math.PI / 2;
  label.position.set(0.0235, 0.22, 0);
  g.add(label);
  return g;
}

export function buildRAM({ materials, createRGBMat }) {
  const g = new THREE.Group();
  const a = buildRAMStick({ materials, createRGBMat, offset: 0.0 });
  const b = buildRAMStick({ materials, createRGBMat, offset: 0.15 });
  a.position.x = -0.13;
  b.position.x = 0.13;
  g.add(a, b);
  g.userData.sticks = [a, b];
  return g;
}

export function buildSSD({ materials }) {
  const g = new THREE.Group();
  g.add(box(0.8, 0.014, 0.22, new THREE.MeshStandardMaterial({ color: 0x0e2a28, roughness: 0.52, metalness: 0.2 }), 0, 0.007, 0));
  g.add(box(0.06, 0.016, 0.2, materials.gold, -0.37, 0.007, 0));

  const nandTex = createLabelTexture(['NAND', '3D TLC'], { bg: '#101318', fg: '#94a3b8', w: 256, h: 256, size: 54 });
  [-0.18, 0.05].forEach((x) => {
    g.add(box(0.16, 0.012, 0.15, materials.chip, x, 0.02, 0));
    const l = labelPlane(0.14, 0.14, nandTex);
    l.rotation.x = -Math.PI / 2;
    l.position.set(x, 0.0268, 0);
    g.add(l);
  });

  g.add(box(0.1, 0.012, 0.1, materials.chip, 0.25, 0.02, 0));
  const ctrl = labelPlane(
    0.09,
    0.09,
    createLabelTexture(['CTRL', 'NVMe 4'], { bg: '#101318', fg: '#cbd5e1', w: 256, h: 256, size: 50 })
  );
  ctrl.rotation.x = -Math.PI / 2;
  ctrl.position.set(0.25, 0.0268, 0);
  g.add(ctrl);

  g.add(cyl(0.03, 0.014, materials.screwMetal, 0.39, 0.02, 0, 'y', 16));
  return g;
}
