import {
  createBrushedMetalTextures,
  createCPUUndersideTextures,
  createLabelTexture,
  createPowderCoatTextures,
  createPSULabelTexture,
} from '../materials/textures.js';
import { box, cyl, instBoxes, labelPlane } from './primitives.js';

/**
 * Adds / toggles real 3D geometry attachments and swaps printed labels so every
 * catalog variant looks genuinely accurate (never showing the wrong model's text!).
 */
const texCache = new Map();
function getCachedTex(key, factory) {
  if (!texCache.has(key)) texCache.set(key, factory());
  return texCache.get(key);
}

function swapNamedLabel(group, name, cacheKey, factory) {
  group.traverse((o) => {
    if (o.isMesh && o.name === name && o.material) {
      o.material.map = getCachedTex(cacheKey, factory);
      o.material.needsUpdate = true;
    }
  });
}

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
    // Real procedural powder-coat & brushed anodized aluminum PBR textures (never blown-out flat white!)
    const whiteWallTex = isWhite
      ? getCachedTex('case-white-wall-pbr', () => createPowderCoatTextures({ baseHex: '#c8d1de', seed: 31 }))
      : null;
    const whiteFloorTex = isWhite
      ? getCachedTex('case-white-floor-pbr', () => createPowderCoatTextures({ baseHex: '#aeb8c7', seed: 32 }))
      : null;
    const whiteRailTex = isWhite
      ? getCachedTex('case-white-rail-pbr', () => createBrushedMetalTextures({ baseHex: '#8d98ab', contrast: 24, seed: 33 }))
      : null;

    const wallMat = isWhite
      ? new THREE.MeshStandardMaterial({
          map: whiteWallTex.map,
          bumpMap: whiteWallTex.bumpMap,
          bumpScale: 0.012,
          roughness: 0.62,
          metalness: 0.16,
        })
      : null;
    const floorMat = isWhite
      ? new THREE.MeshStandardMaterial({
          map: whiteFloorTex.map,
          bumpMap: whiteFloorTex.bumpMap,
          bumpScale: 0.014,
          roughness: 0.72,
          metalness: 0.18,
        })
      : null;
    const trimMat = isWhite
      ? new THREE.MeshStandardMaterial({
          map: whiteRailTex.map,
          bumpMap: whiteRailTex.bumpMap,
          bumpScale: 0.008,
          roughness: 0.34,
          metalness: 0.72,
        })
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

  // --- CPU: Core i7 vs Core i9 printed IHS label + matching LGA1700 underside ---
  if (category === 'cpu') {
    const isI9 = item.id === 'cpu-core-i9';
    swapNamedLabel(
      group,
      'cpuLabel',
      isI9 ? 'cpu-i9' : 'cpu-i7',
      () =>
        createLabelTexture(
          isI9 ? ['CORE i9', '16C / 24T · 5.6 GHz'] : ['CORE i7', '8C / 16T · 4.8 GHz'],
          {
            bg: isI9 ? '#dce3ee' : '#c6ccd5',
            fg: isI9 ? '#0f172a' : '#2b313a',
            size: 84,
            accent: isI9 ? '#2563eb' : null,
          }
        )
    );
    group.traverse((o) => {
      if (o.isMesh && o.name === 'cpuUnderside' && o.material) {
        const under = getCachedTex(isI9 ? 'cpu-under-i9' : 'cpu-under-i7', () =>
          createCPUUndersideTextures({ substrateHex: isI9 ? '#1e40af' : '#2a6640' })
        );
        o.material.map = under.map;
        o.material.bumpMap = under.bumpMap;
        o.material.roughnessMap = under.roughnessMap;
        o.material.needsUpdate = true;
      }
    });
    return;
  }

  // --- MOTHERBOARD: B760 ARCTIC ARMOR vs B760 PRO GAMING ---
  if (category === 'mb') {
    const isArctic = item.id === 'mb-arcade-arctic';
    swapNamedLabel(
      group,
      'mbIoLabel',
      isArctic ? 'mb-arctic' : 'mb-pro',
      () =>
        createLabelTexture(
          isArctic ? ['ARCADE', 'B760 ARCTIC ARMOR'] : ['ARCADE', 'B760 PRO GAMING'],
          {
            bg: isArctic ? '#cbd5e1' : '#0f1218',
            fg: isArctic ? '#0f172a' : '#dbe3f0',
            size: 74,
            accent: isArctic ? '#0284c7' : '#00e5ff',
          }
        )
    );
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
      // White/silver I/O shroud overlay + cyan accent stripe + visible label on top
      ex.add(box(0.34, 0.35, 1.02, armorMat, -1.05, 0.21, -0.8, 0.025));
      const arcticLabel = labelPlane(
        0.9,
        0.26,
        getCachedTex('mb-arctic', () =>
          createLabelTexture(['ARCADE', 'B760 ARCTIC ARMOR'], {
            bg: '#cbd5e1',
            fg: '#0f172a',
            size: 74,
            accent: '#0284c7',
          })
        )
      );
      arcticLabel.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
      arcticLabel.position.set(-1.05, 0.388, -0.8);
      ex.add(arcticLabel);
      ex.add(box(0.03, 0.025, 0.92, ledMat, -0.87, 0.36, -0.8));
      ex.add(box(0.65, 0.012, 0.04, darkTrim, -0.25, 0.092, 0.42));
    }
    return;
  }

  // --- COOLER: Dual-Tower White PRO vs Single-Fan Dark ---
  if (category === 'cooler') {
    const isDual = item.id === 'cooler-icetower-white';
    swapNamedLabel(
      group,
      'coolerTopLabel',
      isDual ? 'cooler-dual' : 'cooler-single',
      () =>
        createLabelTexture(
          isDual ? ['ICE·TOWER', 'DUAL PRO'] : ['ICE·TOWER', 'SINGLE FAN'],
          {
            bg: isDual ? '#e2e8f0' : '#0f1217',
            fg: isDual ? '#0f172a' : '#b5c3d6',
            w: 256,
            h: 512,
            size: 42,
          }
        )
    );
    if (isDual) {
      const ex = makeExtras(group);
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe6ecf5, roughness: 0.35, metalness: 0.3 });
      const finMat = new THREE.MeshStandardMaterial({ color: 0xd8e0ea, roughness: 0.25, metalness: 0.9 });
      const copperMat = new THREE.MeshStandardMaterial({ color: 0xc96e3c, roughness: 0.24, metalness: 0.98 });
      // Second full parallel aluminum heatsink tower
      const fins = [];
      for (let y = 0.38; y <= 1.29; y += 0.032) fins.push([-0.54, y, 0]);
      ex.add(instBoxes(0.42, 0.01, 1.0, finMat, fins));
      // Second tower copper heat pipes routed from the CPU base cleanly around the mounting bar and OVER the VRM heatsink
      [-0.16, -0.095, 0.095, 0.16].forEach((zBase, i) => {
        const zTower = [-0.15, -0.05, 0.05, 0.15][i];
        const pipeCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.05, 0.085, zBase),
          new THREE.Vector3(-0.14, 0.155, zBase),
          new THREE.Vector3(-0.42, 0.30, zTower),
          new THREE.Vector3(-0.54, 0.44, zTower),
          new THREE.Vector3(-0.54, 1.37, zTower),
        ]);
        const pipe = new THREE.Mesh(
          new THREE.TubeGeometry(pipeCurve, 32, 0.021, 12, false),
          copperMat
        );
        pipe.castShadow = true;
        pipe.receiveShadow = true;
        ex.add(pipe);
        ex.add(cyl(0.026, 0.022, whiteMat, -0.54, 1.375, zTower, 'y', 12));
      });
      // White dual-tower top cover plates
      ex.add(box(0.46, 0.055, 1.04, whiteMat, -0.54, 1.34, 0, 0.015));
      ex.add(box(0.51, 0.055, 1.05, whiteMat, 0, 1.342, 0, 0.015));
      // Accent cyan LED bar across both towers
      const ledMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.3 });
      ex.add(box(1.06, 0.016, 0.05, ledMat, -0.27, 1.372, 0));
      const dualCapLabel = labelPlane(
        0.38,
        0.84,
        getCachedTex('cooler-dual', () =>
          createLabelTexture(['ICE·TOWER', 'DUAL PRO'], {
            bg: '#e2e8f0',
            fg: '#0f172a',
            w: 256,
            h: 512,
            size: 42,
          })
        )
      );
      dualCapLabel.rotation.x = -Math.PI / 2;
      dualCapLabel.position.set(0, 1.372, 0);
      ex.add(dualCapLabel);
    }
    return;
  }

  // --- RAM: Winged White Tall Heatspreader vs Stealth Low-Profile ---
  if (category === 'ram') {
    const isWinged = item.id === 'ram-ddr5-arctic';
    swapNamedLabel(
      group,
      'ramLabel',
      isWinged ? 'ram-6400' : 'ram-6000',
      () =>
        createLabelTexture(
          isWinged ? ['DDR5 · 16 GB', '6400 MT/s · CL32'] : ['DDR5 · 16 GB', '6000 MT/s · CL30'],
          {
            bg: isWinged ? '#e2e8f0' : '#161b22',
            fg: isWinged ? '#0f172a' : '#e5e7eb',
            w: 512,
            h: 128,
            size: 54,
            accent: isWinged ? '#0284c7' : '#00e5ff',
          }
        )
    );
    if (isWinged) {
      const ex = makeExtras(group);
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe6ecf5, roughness: 0.32, metalness: 0.45 });
      const labelTex = getCachedTex('ram-6400', () =>
        createLabelTexture(['DDR5 · 16 GB', '6400 MT/s · CL32'], {
          bg: '#e2e8f0',
          fg: '#0f172a',
          w: 512,
          h: 128,
          size: 54,
          accent: '#0284c7',
        })
      );
      [-0.13, 0.13].forEach((x) => {
        // Raised angular white heatspreader wings
        ex.add(box(0.056, 0.42, 1.29, whiteMat, x, 0.25, 0, 0.012));
        ex.add(box(0.06, 0.08, 0.92, whiteMat, x, 0.45, 0, 0.01));
        const stickLabel = labelPlane(0.88, 0.19, labelTex);
        stickLabel.rotation.y = Math.PI / 2;
        stickLabel.position.set(x + 0.03, 0.24, 0);
        ex.add(stickLabel);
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
      const ssdBadge = labelPlane(
        0.54,
        0.13,
        getCachedTex('ssd-gen5', () =>
          createLabelTexture(['NVMe GEN5', '4 TB PRO'], {
            bg: '#1c2330',
            fg: '#f5d27a',
            w: 512,
            h: 128,
            size: 54,
            accent: '#dca83b',
          })
        )
      );
      ssdBadge.rotation.x = -Math.PI / 2;
      ssdBadge.position.set(0.02, 0.085, 0);
      ex.add(ssdBadge);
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
      // Sculpted silver chamfer frame & expanded top armor bar (offset cleanly outside base shroud to avoid Z-fighting)
      ex.add(box(2.63, 0.07, 0.165, silverTrim, -0.055, 1.085, 0.36, 0.02));
      ex.add(box(0.9, 0.022, 0.05, cyanLed, -0.55, 1.131, 0.36));
      ex.add(box(0.24, 1.13, 0.2, whiteTrim, 1.38, 0.555, 0.355, 0.02));
    }
    return;
  }

  // --- PSU: 1000W Platinum Titanium Shroud vs 750W Gold Black ---
  if (category === 'psu') {
    const isPlat = item.id === 'psu-1000p';
    swapNamedLabel(
      group,
      'psuLabel',
      isPlat ? 'psu-1000p' : 'psu-750g',
      () =>
        isPlat
          ? createPSULabelTexture({
              watts: '1000W',
              model: 'SUPERNOVA 1000P',
              badge: 'PLATINUM',
              accent: '#94a3b8',
              textAccent: '#e2e8f0',
              amps12v: '83.3A',
              certText: 'CE   FC   RoHS   80 PLUS PLATINUM CERTIFIED   FULLY MODULAR',
            })
          : createPSULabelTexture()
    );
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
