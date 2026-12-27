import { box, cyl, makeFan } from './primitives.js';

/**
 * Mid-tower PC case laid on its side for comfortable building.
 * Includes a real rear cutout for the PSU AC inlet/switch and a solid front I/O bezel.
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

  // Cable routing grommets with dark recessed centers
  [
    [-0.1, -1.6], [-0.1, -0.2], [-2.55, 1.25],
  ].forEach(([gx, gz]) => {
    g.add(box(0.28, 0.014, 0.62, materials.rubberFoot, gx, 0.007, gz, 0.015));
    g.add(box(0.14, 0.016, 0.46, materials.matte, gx, 0.009, gz, 0.008));
  });

  // --- Rear wall (x = -3.03) split around a REAL PSU cutout (z: 1.60..2.50, y: 0.00..0.75) ---
  // Main rear section before the PSU cutout (z: -2.75 .. 1.60, len = 4.35, center = -0.575)
  g.add(box(0.06, 1.7, 4.35, materials.caseM, -3.03, 0.85, -0.575));
  // Header panel directly above the PSU cutout (z: 1.60 .. 2.50, y: 0.75 .. 1.70)
  g.add(box(0.06, 0.95, 0.9, materials.caseM, -3.03, 1.225, 2.05));
  // Narrow rear corner pillar after the PSU cutout (z: 2.50 .. 2.75)
  g.add(box(0.06, 1.7, 0.25, materials.caseM, -3.03, 0.85, 2.625));
  // Sleek flush ATX rear PSU mounting flange frame (thin, clean, clear of honeycomb mesh & switch)
  const holeMat = new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.95, metalness: 0.1 });
  g.add(
    box(0.068, 0.055, 0.98, materials.steel, -3.03, 0.742, 2.05),
    box(0.068, 0.055, 0.98, materials.steel, -3.03, 0.028, 2.05),
    box(0.068, 0.77, 0.065, materials.steel, -3.03, 0.385, 1.595),
    box(0.068, 0.77, 0.065, materials.steel, -3.03, 0.385, 2.505)
  );
  // Subtle recessed dark screw holes directly inside the frame corners
  [
    [0.055, 1.615], [0.71, 1.615], [0.055, 2.485], [0.71, 2.485],
  ].forEach(([sy, sz]) => {
    g.add(cyl(0.022, 0.072, holeMat, -3.031, sy, sz, 'x', 14));
  });

  // Rear I/O cutout + PCIe bracket slots + exhaust vent
  g.add(box(0.075, 0.42, 1.02, materials.matte, -3.025, 0.34, -1.775));
  for (let i = 0; i < 6; i++) {
    g.add(box(0.075, 0.96, 0.075, materials.steel, -3.025, 0.7, -0.9 + i * 0.22));
  }
  g.add(box(0.075, 0.78, 0.78, materials.vent, -3.025, 1.15, -1.65));

  // Top-edge back wall (z = -2.78) and front intake wall (x = 3.03)
  g.add(box(6.1, 1.7, 0.06, materials.caseM, 0, 0.85, -2.78));
  g.add(box(0.06, 1.7, 5.5, materials.caseM, 3.03, 0.85, 0));
  // Intake mesh vent shortened on +Z side (z: -2.45..2.02) to leave a clean solid front I/O column
  g.add(box(0.075, 1.5, 4.47, materials.vent, 3.04, 0.85, -0.215));

  // Tempered glass bottom-edge wall (front side when standing)
  const glassWall = box(6.1, 1.7, 0.03, materials.glass, 0, 0.85, 2.765);
  glassWall.castShadow = false;
  g.add(glassWall);

  // Unbroken brushed aluminum perimeter frame rails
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

  // Recessed front-panel I/O bezel embedded flush in the solid front wall (z: 2.12..2.64) facing +X
  const ioBezel = new THREE.Group();
  ioBezel.position.set(3.048, 0.88, 2.38);
  ioBezel.add(box(0.036, 1.18, 0.36, materials.gun, 0, 0, 0, 0.01));
  // Inner wiring housing behind the front wall where F_PANEL cable plugs in
  ioBezel.add(box(0.1, 0.36, 0.24, materials.black, -0.09, 0.04, 0, 0.008));
  g.add(ioBezel);

  // Power button mounted flush on the front I/O panel facing +X
  const powerBtn = new THREE.Group();
  powerBtn.position.set(3.072, 1.24, 2.38);
  const pCap = cyl(0.095, 0.028, materials.black, 0, 0, 0, 'x', 32);
  powerBtn.add(pCap);
  const pbRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.07, 0.011, 10, 48),
    new THREE.MeshStandardMaterial({
      color: 0x111111,
      emissive: 0x00e5ff,
      emissiveIntensity: 0.35,
    })
  );
  pbRing.rotation.y = Math.PI / 2;
  pbRing.position.x = 0.015;
  powerBtn.add(pbRing);
  g.add(powerBtn);

  // Front I/O USB 3.0 & USB-C ports flush on the front wall strip facing +X
  [
    [0.84, 0.14, 0.056, 0x2563eb],
    [0.64, 0.14, 0.056, 0x2563eb],
    [0.46, 0.085, 0.04, 0x111318],
  ].forEach(([y, h, d, color]) => {
    g.add(box(0.014, h, d, new THREE.MeshStandardMaterial({ color, roughness: 0.4 }), 3.068, y, 2.38));
  });

  // Headphone/mic 3.5mm jack
  g.add(cyl(0.026, 0.012, materials.alu, 3.068, 1.04, 2.38, 'x', 16));
  g.add(cyl(0.016, 0.015, materials.matte, 3.069, 1.04, 2.38, 'x', 16));

  return { group: g, powerBtn, pbRing };
}

/**
 * Removable clear acrylic/tempered-glass top side panel with tinted frame and corner thumbscrews.
 */
export function buildSidePanel({ materials }) {
  const g = new THREE.Group();

  // Clear tinted acrylic sheet
  const sheetMat = new THREE.MeshPhysicalMaterial({
    color: 0xaad4ff,
    transparent: true,
    opacity: 0.16,
    roughness: 0.06,
    metalness: 0.05,
    reflectivity: 0.9,
    depthWrite: false,
  });
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(5.96, 0.032, 5.42), sheetMat);
  sheet.castShadow = false;
  sheet.receiveShadow = false;
  g.add(sheet);

  // Dark anodized border strips around the acrylic edge
  const bMat = materials.matte;
  g.add(
    box(6.02, 0.042, 0.18, bMat, 0, 0, -2.65, 0.008),
    box(6.02, 0.042, 0.18, bMat, 0, 0, 2.65, 0.008),
    box(0.18, 0.042, 5.48, bMat, -2.93, 0, 0, 0.008),
    box(0.18, 0.042, 5.48, bMat, 2.93, 0, 0, 0.008)
  );

  // 4 corner hollow mounting holes with thin steel washers (ready for thumbscrews!)
  const pHoleMat = new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.95, metalness: 0.1 });
  [
    [-2.82, -2.52], [2.82, -2.52], [-2.82, 2.52], [2.82, 2.52],
  ].forEach(([sx, sz]) => {
    const washer = new THREE.Mesh(new THREE.RingGeometry(0.032, 0.068, 20), materials.screwMetal);
    washer.rotation.x = -Math.PI / 2;
    washer.position.set(sx, 0.022, sz);
    g.add(washer);
    g.add(cyl(0.03, 0.044, pHoleMat, sx, 0.001, sz, 'y', 16));
  });

  return g;
}
