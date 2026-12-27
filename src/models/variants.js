import { box, cyl, instBoxes } from './primitives.js';

/**
 * Adds / toggles real 3D geometry attachments so each catalog variant looks
 * genuinely distinct (not just a recolor!).
 */
function clearVariantExtras(group) {
  const existing = group.getObjectByName('__variantExtras');
  if (existing) group.remove(existing);
}

function makeExtras(group) {
  const g = new THREE.Group();
  g.name = '__variantExtras';
  group.add(g);
  return g;
}

export function applyRealGeometryVariant(category, group, item) {
  clearVariantExtras(group);
  if (!group || !item) return;

  // --- CASE: Glacier Panoramic White vs Airflow Black ---
  if (category === 'case') {
    const isWhite = item.id === 'case-glacier-white';
    // Build fresh solid painted materials so white NEVER multiplies against dark powder-coat texture
    const wallMat = isWhite
      ? new THREE.MeshStandardMaterial({ color: 0xeaf0f7, roughness: 0.42, metalness: 0.14 })
      : null;
    const floorMat = isWhite
      ? new THREE.MeshStandardMaterial({ color: 0xd9e1ec, roughness: 0.5, metalness: 0.12 })
      : null;
    const trimMat = isWhite
      ? new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.72 })
      : null;

    group.traverse((o) => {
      if (!o.isMesh || !o.material || o.material.transparent) return;
      if (o.userData._origMat === undefined) o.userData._origMat = o.material;
      const orig = o.userData._origMat;
      if (!isWhite) {
        o.material = orig;
        return;
      }
      // Replace dark steel/powder-coat wall & floor panels with crisp matte white
      const p = o.geometry?.parameters;
      if (p && p.height === 0.08 && p.width > 5) {
        o.material = floorMat; // Case floor
      } else if (p && p.height >= 0.95 && (p.width === 0.06 || p.depth === 0.06)) {
        o.material = wallMat; // Main walls
      } else if (p && p.height === 0.055) {
        o.material = trimMat; // Top aluminum rails
      }
    });

    if (isWhite) {
      const ex = makeExtras(group);
      // Panoramic white vertical corner pillar + glowing cyan accent strip
      const ledMat = new THREE.MeshStandardMaterial({
        color: 0x00e5ff,
        emissive: 0x00e5ff,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      });
      ex.add(box(0.16, 1.72, 0.16, trimMat, 3.01, 0.85, 2.74, 0.02));
      ex.add(box(0.03, 1.56, 0.03, ledMat, 3.08, 0.85, 2.8, 0.01));
      ex.add(box(0.03, 0.03, 5.4, ledMat, 3.08, 1.66, 0, 0.01));
      // White decorative shroud strip inside along front fans
      ex.add(box(0.08, 0.14, 5.38, wallMat, 2.94, 0.08, 0));
      // Clean silver top corner accent brackets
      [[-3.03, -2.76], [3.03, -2.76], [-3.03, 2.76]].forEach(([bx, bz]) => {
        ex.add(box(0.24, 0.075, 0.24, trimMat, bx, 1.705, bz, 0.01));
      });
    }
    return;
  }

  // --- MOTHERBOARD: B760 ARCTIC ARMOR vs B760 PRO GAMING ---
  if (category === 'mb') {
    const isArctic = item.id === 'mb-arcade-arctic';
    if (isArctic) {
      const ex = makeExtras(group);
      const armorMat = new THREE.MeshStandardMaterial({
        color: 0xd8e0ec,
        roughness: 0.28,
        metalness: 0.78,
      });
      const darkTrim = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.6 });
      const ledMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.2,
      });
      // Sculpted silver M.2 thermal armor shield covering lower board area
      ex.add(box(1.15, 0.045, 0.24, armorMat, -0.15, 0.068, 0.42, 0.012));
      ex.add(box(1.15, 0.045, 0.24, armorMat, -0.15, 0.068, 0.74, 0.012));
      ex.add(box(0.58, 0.095, 0.56, armorMat, 0.72, 0.08, 0.95, 0.02));
      // Silver VRM armor cover cap
      ex.add(box(0.32, 0.03, 0.98, armorMat, -0.62, 0.26, -0.8, 0.012));
      ex.add(box(0.88, 0.03, 0.28, armorMat, 0.0, 0.26, -1.3, 0.012));
      // White/silver I/O shroud overlay + cyan accent stripe
      ex.add(box(0.34, 0.35, 1.02, armorMat, -1.05, 0.21, -0.8, 0.025));
      ex.add(box(0.03, 0.025, 0.92, ledMat, -0.87, 0.36, -0.8));
      ex.add(box(0.65, 0.012, 0.04, darkTrim, -0.25, 0.092, 0.42));
    }
    return;
  }

  // --- COOLER: Dual-Tower White PRO vs Single-Fan Dark ---
  if (category === 'cooler') {
    const isDual = item.id === 'cooler-icetower-white';
    if (isDual) {
      const ex = makeExtras(group);
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe6ecf5, roughness: 0.35, metalness: 0.3 });
      const finMat = new THREE.MeshStandardMaterial({ color: 0xd8e0ea, roughness: 0.25, metalness: 0.9 });
      const copperMat = new THREE.MeshStandardMaterial({ color: 0xc96e3c, roughness: 0.24, metalness: 0.98 });
      // Second full parallel aluminum heatsink tower
      const fins = [];
      for (let y = 0.38; y <= 1.29; y += 0.032) fins.push([-0.54, y, 0]);
      ex.add(instBoxes(0.42, 0.01, 1.0, finMat, fins));
      // Second tower copper heat pipes
      [-0.15, -0.05, 0.05, 0.15].forEach((z) => {
        ex.add(cyl(0.022, 1.32, copperMat, -0.54, 0.71, z, 'y', 12));
        ex.add(cyl(0.026, 0.022, whiteMat, -0.54, 1.375, z, 'y', 12));
      });
      // White dual-tower top cover plates
      ex.add(box(0.46, 0.055, 1.04, whiteMat, -0.54, 1.34, 0, 0.015));
      ex.add(box(0.51, 0.055, 1.05, whiteMat, 0, 1.342, 0, 0.015));
      // Accent cyan LED bar across both towers
      const ledMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.3 });
      ex.add(box(1.06, 0.016, 0.05, ledMat, -0.27, 1.372, 0));
    }
    return;
  }

  // --- RAM: Winged White Tall Heatspreader vs Stealth Low-Profile ---
  if (category === 'ram') {
    const isWinged = item.id === 'ram-ddr5-arctic';
    if (isWinged) {
      const ex = makeExtras(group);
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe6ecf5, roughness: 0.32, metalness: 0.45 });
      [-0.13, 0.13].forEach((x) => {
        // Raised angular white heatspreader wings
        ex.add(box(0.056, 0.42, 1.29, whiteMat, x, 0.25, 0, 0.012));
        ex.add(box(0.06, 0.08, 0.92, whiteMat, x, 0.45, 0, 0.01));
      });
    }
    return;
  }

  // --- SSD: Gen5 PRO Finned Heatsink vs Bare Gen4 ---
  if (category === 'ssd') {
    if (item.finish?.heatsink) {
      const ex = makeExtras(group);
      const hsMat = new THREE.MeshStandardMaterial({ color: 0x262d3a, roughness: 0.28, metalness: 0.88 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xdca83b, roughness: 0.25, metalness: 1 });
      ex.add(box(0.64, 0.05, 0.22, hsMat, 0.02, 0.038, 0, 0.01));
      for (let i = 0; i < 4; i++) {
        ex.add(box(0.62, 0.022, 0.022, hsMat, 0.02, 0.072, -0.072 + i * 0.048, 0.005));
      }
      ex.add(box(0.58, 0.008, 0.018, goldMat, 0.02, 0.066, 0.105));
    }
    return;
  }

  // --- GPU: Arctic White Thick Shroud + Dual Flow Accent vs Stealth Black ---
  if (category === 'gpu') {
    const isArctic = item.id === 'gpu-rtx-arctic';
    if (isArctic) {
      const ex = makeExtras(group);
      const whiteTrim = new THREE.MeshStandardMaterial({ color: 0xe6ecf5, roughness: 0.3, metalness: 0.4 });
      const silverTrim = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.9 });
      const cyanLed = new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 1.4 });
      // Sculpted silver chamfer frame & expanded top armor bar
      ex.add(box(2.74, 0.075, 0.16, silverTrim, 0, 1.07, 0.35, 0.02));
      ex.add(box(0.9, 0.022, 0.05, cyanLed, -0.55, 1.11, 0.35));
      ex.add(box(0.28, 1.06, 0.18, whiteTrim, 1.36, 0.525, 0.34, 0.02));
    }
    return;
  }

  // --- PSU: 1000W Platinum Titanium Shroud vs 750W Gold Black ---
  if (category === 'psu') {
    const isPlat = item.id === 'psu-1000p';
    if (isPlat) {
      const ex = makeExtras(group);
      const titMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.3, metalness: 0.78 });
      const accent = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.9 });
      ex.add(box(1.52, 0.08, 0.92, titMat, 0, 0.72, 0, 0.02));
      ex.add(box(1.52, 0.06, 0.92, titMat, 0, 0.03, 0, 0.015));
      ex.add(box(1.24, 0.025, 0.015, accent, 0, 0.68, 0.458));
    }
  }
}
