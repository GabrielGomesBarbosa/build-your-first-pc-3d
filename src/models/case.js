import { box, cyl, makeFan } from './primitives.js';

/**
 * Mid-tower PC case laid on its side for comfortable building.
 */
export function buildCase({ materials, createRGBMat, createRGBHalo, rotors }) {
  const g = new THREE.Group();
  g.userData.partId = 'case';

  // Rubber feet underneath the laid-down case
  [
    [-2.7, -2.4], [2.7, -2.4], [-2.7, 2.4], [2.7, 2.4],
  ].forEach(([fx, fz]) => {
    g.add(box(0.42, 0.04, 0.42, materials.rubberFoot, fx, -0.08, fz, 0.01));
  });

  // Case floor (motherboard tray)
  g.add(box(6.1, 0.08, 5.5, materials.caseFloor, 0, -0.04, 0));

  // Cable routing grommets in the motherboard tray
  [
    [-0.1, -1.6], [-0.1, -0.2], [-2.6, 1.3],
  ].forEach(([gx, gz]) => {
    g.add(box(0.24, 0.015, 0.56, materials.rubberFoot, gx, 0.008, gz, 0.01));
  });

  // Walls: rear (left), top-edge (back), front (right)
  g.add(box(0.06, 1.7, 5.5, materials.caseM, -3.03, 0.85, 0));
  // Rear I/O cutout + PCIe bracket slots
  g.add(box(0.075, 0.42, 1.02, materials.matte, -3.025, 0.34, -1.775));
  for (let i = 0; i < 6; i++) {
    g.add(box(0.075, 0.96, 0.075, materials.steel, -3.025, 0.7, -0.9 + i * 0.22));
  }
  // Rear perforated exhaust vent
  g.add(box(0.075, 0.78, 0.78, materials.vent, -3.025, 1.15, -1.65));

  g.add(box(6.1, 1.7, 0.06, materials.caseM, 0, 0.85, -2.78));
  g.add(box(0.06, 1.7, 5.5, materials.caseM, 3.03, 0.85, 0));
  // Front mesh intake strip
  g.add(box(0.075, 1.5, 4.9, materials.vent, 3.04, 0.85, 0));

  // Tempered glass front panel
  const glassWall = box(6.1, 1.7, 0.03, materials.glass, 0, 0.85, 2.765);
  glassWall.castShadow = false;
  g.add(glassWall);

  // Brushed aluminum perimeter frame rails
  [
    [0, 1.7, -2.78, 6.1, 0.055, 0.085],
    [0, 1.7, 2.78, 6.1, 0.055, 0.085],
    [-3.03, 1.7, 0, 0.085, 0.055, 5.5],
    [3.03, 1.7, 0, 0.085, 0.055, 5.5],
  ].forEach(([x, y, z, w, h, d]) => g.add(box(w, h, d, materials.alu, x, y, z)));

  // Three front intake RGB fans
  [-1.35, 0, 1.35].forEach((z, i) => {
    const f = makeFan({ size: 1.1, offset: i * 0.12, materials, createRGBMat, createRGBHalo, rotors });
    f.rotation.y = -Math.PI / 2;
    f.position.set(2.9, 0.85, z);
    g.add(f);
  });

  // Front-panel power button
  const powerBtn = new THREE.Group();
  powerBtn.position.set(2.75, 1.73, 2.3);
  powerBtn.add(cyl(0.125, 0.04, materials.gun, 0, 0, 0, 'y', 32));
  const pbRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.088, 0.013, 10, 48),
    new THREE.MeshStandardMaterial({
      color: 0x111111,
      emissive: 0x00e5ff,
      emissiveIntensity: 0.35,
    })
  );
  pbRing.rotation.x = -Math.PI / 2;
  pbRing.position.y = 0.022;
  powerBtn.add(pbRing);
  g.add(powerBtn);

  // Subtle front I/O USB ports beside power button
  [1.92, 1.72].forEach((z) => {
    g.add(box(0.08, 0.012, 0.14, materials.matte, 2.75, 1.73, z));
  });

  return { group: g, powerBtn, pbRing };
}
