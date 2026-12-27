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
  // Metal flange rim framing the PSU cutout
  g.add(
    box(0.078, 0.04, 0.94, materials.steel, -3.03, 0.75, 2.05),
    box(0.078, 0.77, 0.04, materials.steel, -3.03, 0.375, 1.6),
    box(0.078, 0.77, 0.04, materials.steel, -3.03, 0.375, 2.5)
  );
  // 4 steel corner mounting ears with hollow screw holes aligned to SCREW_TARGETS.psu
  const holeMat = new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.95, metalness: 0.1 });
  [
    [0.1, 1.68], [0.62, 1.68], [0.1, 2.42], [0.62, 2.42],
  ].forEach(([sy, sz]) => {
    g.add(box(0.074, 0.13, 0.13, materials.steel, -3.03, sy, sz, 0.015));
    const hole = cyl(0.026, 0.082, holeMat, -3.032, sy, sz, 'x', 16);
    g.add(hole);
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
  g.add(box(0.075, 1.5, 4.9, materials.vent, 3.04, 0.85, 0));

  // Tempered glass bottom-edge wall (front side when standing)
  const glassWall = box(6.1, 1.7, 0.03, materials.glass, 0, 0.85, 2.765);
  glassWall.castShadow = false;
  g.add(glassWall);

  // Brushed aluminum perimeter frame rails (front rail split around real I/O cutout z: 1.36..2.68)
  [
    [0, 1.7, -2.78, 6.1, 0.055, 0.085],
    [0, 1.7, 2.78, 6.1, 0.055, 0.085],
    [-3.03, 1.7, 0, 0.085, 0.055, 5.5],
    [3.03, 1.7, -0.695, 0.085, 0.055, 4.11], // z: -2.75 .. 1.36
    [3.03, 1.7, 2.715, 0.085, 0.055, 0.07],  // z:  2.68 .. 2.75
  ].forEach(([x, y, z, w, h, d]) => g.add(box(w, h, d, materials.alu, x, y, z)));

  // Three front intake RGB fans
  [-1.35, 0, 1.35].forEach((z, i) => {
    const f = makeFan({ size: 1.1, offset: i * 0.12, materials, createRGBMat, createRGBHalo, rotors });
    f.rotation.y = -Math.PI / 2;
    f.position.set(2.9, 0.85, z);
    g.add(f);
  });

  // Recessed front-panel I/O bezel seated FLUSH inside the front rail cutout (zero brick-on-top look!)
  const ioBezel = new THREE.Group();
  ioBezel.position.set(2.96, 1.692, 2.02);
  ioBezel.add(box(0.24, 0.055, 1.32, materials.gun, 0, 0, 0, 0.01));
  // Inner recessed wiring housing behind the panel where F_PANEL cable plugs in
  ioBezel.add(box(0.16, 0.12, 0.42, materials.black, -0.04, -0.085, 0, 0.008));
  g.add(ioBezel);

  // Power button neatly seated flush on the recessed I/O bezel
  const powerBtn = new THREE.Group();
  powerBtn.position.set(2.96, 1.725, 2.38);
  powerBtn.add(cyl(0.1, 0.032, materials.black, 0, 0, 0, 'y', 32));
  const pbRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.072, 0.011, 10, 48),
    new THREE.MeshStandardMaterial({
      color: 0x111111,
      emissive: 0x00e5ff,
      emissiveIntensity: 0.35,
    })
  );
  pbRing.rotation.x = -Math.PI / 2;
  pbRing.position.y = 0.017;
  powerBtn.add(pbRing);
  g.add(powerBtn);

  // Front I/O USB 3.0 & USB-C ports flush on the recessed bezel
  [
    [1.96, 0.058, 0.15, 0x2563eb],
    [1.72, 0.058, 0.15, 0x2563eb],
    [1.52, 0.042, 0.085, 0x111318],
  ].forEach(([z, w, d, color]) => {
    g.add(box(w, 0.012, d, new THREE.MeshStandardMaterial({ color, roughness: 0.4 }), 2.96, 1.72, z));
  });

  // Headphone/mic 3.5mm jack
  g.add(cyl(0.025, 0.012, materials.alu, 2.96, 1.72, 2.16, 'y', 16));
  g.add(cyl(0.016, 0.014, materials.matte, 2.96, 1.721, 2.16, 'y', 16));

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
