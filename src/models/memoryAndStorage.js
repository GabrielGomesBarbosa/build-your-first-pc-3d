import { box, cyl, labelPlane } from './primitives.js';
import {
  createBareRAMStickerTexture,
  createLabelTexture,
  createRAMContactTexture,
} from '../materials/textures.js';

let _contactTex = null;
let _bareStickerTex = null;
const getContactTex = () => (_contactTex ||= createRAMContactTexture());
const getBareStickerTex = () => (_bareStickerTex ||= createBareRAMStickerTexture());

/**
 * Builds a single realistic RAM module (zero Z-fighting, real segmented gold fingers).
 * Variants:
 * - 'ram-ddr5-stealth' (default): low-profile matte graphite heatspreader + RGB bar
 * - 'ram-ddr5-arctic': tall sculpted white winged heatspreader + RGB bar
 * - 'ram-infinity-bare': bare matte black PCB, 8 DRAM chips, white barcode/QR/CE sticker
 */
export function buildRAMStick({ materials, createRGBMat, offset = 0, variantId = 'ram-ddr5-stealth' }) {
  const g = new THREE.Group();
  const isBare = variantId === 'ram-infinity-bare';
  const isWhite = variantId === 'ram-ddr5-arctic';

  const pcbMat = new THREE.MeshStandardMaterial({
    color: isBare ? 0x15181e : 0x193125,
    roughness: 0.62,
    metalness: 0.14,
  });

  // Main PCB body (sits above gold contact fingers so there is ZERO Z-fighting)
  g.add(box(0.016, 0.25, 1.24, pcbMat, 0, 0.195, 0));

  // Real segmented gold edge-connector strip with keying notch & SMD capacitor row
  const contactMat = new THREE.MeshStandardMaterial({
    map: getContactTex(),
    roughness: 0.34,
    metalness: 0.72,
    side: THREE.DoubleSide,
  });
  const edgeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.0165, 0.088, 1.236), [
    pcbMat, pcbMat, pcbMat, pcbMat, pcbMat, pcbMat,
  ]);
  edgeStrip.position.set(0, 0.044, 0);
  g.add(edgeStrip);
  [-1, 1].forEach((side) => {
    const contacts = new THREE.Mesh(new THREE.PlaneGeometry(1.232, 0.086), contactMat);
    contacts.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    contacts.position.set(side * 0.0092, 0.044, 0);
    g.add(contacts);
  });

  if (isBare) {
    // --- INFINITY MEMORY bare black PCB (inspired directly by Photo 5) ---
    const chipMat = new THREE.MeshStandardMaterial({ color: 0x0e1014, roughness: 0.42, metalness: 0.18 });
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 8; i++) {
        g.add(box(0.009, 0.125, 0.095, chipMat, side * 0.0125, 0.195, -0.49 + i * 0.14, 0.002));
      }
      // White spec sticker covering the left 4 DRAM chips on the visible side
      const sticker = labelPlane(0.54, 0.155, getBareStickerTex(), { roughness: 0.55, metalness: 0.04 });
      sticker.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      sticker.position.set(side * 0.0182, 0.195, -0.25);
      g.add(sticker);
    });
    return g;
  }

  // --- Heatspreader-equipped DDR5 modules (Stealth Graphite or Winged White) ---
  const spreaderMat = isWhite
    ? new THREE.MeshStandardMaterial({ color: 0xd9e1ec, roughness: 0.36, metalness: 0.42 })
    : new THREE.MeshStandardMaterial({ color: 0x353c48, roughness: 0.38, metalness: 0.65 });

  // Spaced cleanly OUTSIDE the PCB (x = ±0.019) to eliminate all edge flicker!
  [-1, 1].forEach((side) => {
    g.add(box(0.016, 0.285, 1.255, spreaderMat, side * 0.019, 0.238, 0, 0.006));
    if (isWhite) {
      // Sculpted raised white wings
      g.add(box(0.02, 0.075, 0.92, spreaderMat, side * 0.021, 0.39, 0, 0.006));
    }
  });

  // Top RGB diffuser light bar
  g.add(box(0.056, 0.058, 1.24, createRGBMat(offset), 0, isWhite ? 0.43 : 0.405, 0, 0.01));

  // Crisp side branding sticker
  const labelTex = createLabelTexture(
    isWhite ? ['DDR5 · 16 GB', '6400 MT/s · CL32'] : ['DDR5 · 16 GB', '6000 MT/s · CL30'],
    {
      bg: isWhite ? '#e2e8f0' : '#161b22',
      fg: isWhite ? '#0f172a' : '#e5e7eb',
      w: 512,
      h: 128,
      size: 54,
      accent: isWhite ? '#0284c7' : '#00e5ff',
    }
  );
  const label = labelPlane(0.84, 0.165, labelTex);
  label.name = 'ramLabel';
  label.rotation.y = Math.PI / 2;
  label.position.set(0.0282, 0.245, 0);
  g.add(label);

  const labelBack = labelPlane(0.84, 0.165, labelTex);
  labelBack.rotation.y = -Math.PI / 2;
  labelBack.position.set(-0.0282, 0.245, 0);
  g.add(labelBack);

  return g;
}

/**
 * Single-stick preview wrapper for the Showroom & default RAM registry group.
 */
export function buildRAM({ materials, createRGBMat }) {
  const g = new THREE.Group();
  const stick = buildRAMStick({ materials, createRGBMat, offset: 0.0, variantId: 'ram-ddr5-stealth' });
  g.add(stick);
  g.userData.sticks = [stick];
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
