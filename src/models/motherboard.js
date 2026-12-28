import { box, cyl, labelPlane } from './primitives.js';
import { createLabelTexture } from '../materials/textures.js';

/**
 * ATX Motherboard with high-detail procedural PBR PCB texture,
 * brushed VRM heatsinks, I/O shroud, CPU socket, DIMM/PCIe/M.2 slots.
 */
export function buildMotherboard({ materials, createRGBMat }) {
  const g = new THREE.Group();

  // Main PCB slab with PBR textures on BOTH top and backside faces
  const sideMat = materials.slot;
  const boardMats = [sideMat, sideMat, materials.pcb, materials.pcbBack, sideMat, sideMat];
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.06, 3.05), boardMats);
  board.castShadow = true;
  board.receiveShadow = true;
  g.add(board);

  // Underside CPU socket steel retention backplate with 4 mounting screws
  const backplate = new THREE.Group();
  backplate.position.set(0.05, -0.036, -0.75);
  backplate.add(box(0.68, 0.014, 0.72, materials.steel, 0, 0, 0, 0.01));
  backplate.add(box(0.32, 0.018, 0.36, materials.matte, 0, -0.003, 0, 0.008));
  [
    [-0.27, -0.29], [0.27, -0.29], [-0.27, 0.29], [0.27, 0.29],
  ].forEach(([sx, sz]) => {
    backplate.add(cyl(0.032, 0.022, materials.screwMetal, sx, -0.008, sz, 'y', 12));
  });
  g.add(backplate);

  // Hollow metallic mounting holes (copper/tin ring + dark through-hole) ready for screws
  const holeDarkMat = new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.95, metalness: 0.1 });
  [
    [-1.1, -1.4], [1.1, -1.4], [-1.1, 0.1], [1.1, 0.1],
    [-1.1, 1.4], [1.1, 1.4], [0, -1.4], [0, 1.4], [0.35, -0.1],
  ].forEach(([x, z]) => {
    const pad = new THREE.Mesh(new THREE.RingGeometry(0.028, 0.056, 20), materials.screwMetal);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(x, 0.0315, z);
    g.add(pad);
    const hole = cyl(0.027, 0.062, holeDarkMat, x, 0.001, z, 'y', 16);
    g.add(hole);
  });

  // CPU Socket (LGA style)
  const S = { x: 0.05, z: -0.75 };
  g.add(box(0.6, 0.03, 0.6, materials.slot, S.x, 0.045, S.z));
  g.add(box(0.46, 0.005, 0.46, new THREE.MeshStandardMaterial({ color: 0x99792e, metalness: 1, roughness: 0.42 }), S.x, 0.061, S.z));
  g.add(
    box(0.62, 0.022, 0.05, materials.steel, S.x, 0.072, S.z - 0.28),
    box(0.62, 0.022, 0.05, materials.steel, S.x, 0.072, S.z + 0.28),
    box(0.05, 0.022, 0.5, materials.steel, S.x - 0.29, 0.072, S.z)
  );
  // Pivoted hollow steel ILM retention frame (clamps down over outer CPU substrate edges!)
  const framePivot = new THREE.Group();
  framePivot.position.set(S.x - 0.28, 0.088, S.z);
  const fMat = materials.steel;
  framePivot.add(
    box(0.56, 0.014, 0.048, fMat, 0.28, 0, -0.23, 0.004),
    box(0.56, 0.014, 0.048, fMat, 0.28, 0, 0.23, 0.004),
    box(0.055, 0.014, 0.508, fMat, 0.028, 0, 0, 0.004),
    box(0.055, 0.014, 0.508, fMat, 0.532, 0, 0, 0.004),
    // Side clamping wings that hug the CPU shoulders when locked
    box(0.11, 0.014, 0.075, fMat, 0.28, -0.002, -0.195, 0.003),
    box(0.11, 0.014, 0.075, fMat, 0.28, -0.002, 0.195, 0.003)
  );
  g.add(framePivot);
  g.userData.socketFrame = framePivot;

  // Pivoted CPU socket retention lever (swings open/shut during CPU install)
  const leverPivot = new THREE.Group();
  leverPivot.position.set(S.x + 0.34, 0.072, S.z - 0.31);
  leverPivot.add(cyl(0.015, 0.62, materials.steel, 0, 0, 0.31, 'z', 10));
  leverPivot.add(box(0.075, 0.018, 0.018, materials.steel, -0.032, 0, 0.62));
  g.add(leverPivot);
  g.userData.socketLever = leverPivot;
  const tri = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.005, 3), materials.gold);
  tri.position.set(S.x - 0.25, 0.063, S.z + 0.25);
  g.add(tri);

  // VRM heatsinks (left & top) with brushed gunmetal fins
  const vrmLeft = new THREE.Group();
  vrmLeft.position.set(-0.62, 0.03, -0.8);
  vrmLeft.add(box(0.26, 0.18, 0.95, materials.gun, 0, 0.09, 0, 0.02));
  for (let i = 0; i < 9; i++) {
    vrmLeft.add(box(0.27, 0.05, 0.035, materials.gun, 0, 0.2, -0.42 + i * 0.105));
  }
  vrmLeft.add(box(0.008, 0.022, 0.85, createRGBMat(0.1), 0.133, 0.12, 0));
  g.add(vrmLeft);

  const vrmTop = new THREE.Group();
  vrmTop.position.set(0, 0.03, -1.3);
  vrmTop.add(box(0.85, 0.18, 0.24, materials.gun, 0, 0.09, 0, 0.02));
  for (let i = 0; i < 8; i++) {
    vrmTop.add(box(0.035, 0.05, 0.25, materials.gun, -0.37 + i * 0.105, 0.2, 0));
  }
  g.add(vrmTop);

  // VRM power chokes + solid capacitors
  for (let i = 0; i < 8; i++) {
    g.add(box(0.075, 0.055, 0.075, materials.gun, -0.32, 0.058, -1.15 + i * 0.1, 0.006));
    g.add(cyl(0.026, 0.078, materials.alu, -0.43, 0.068, -1.15 + i * 0.1, 'y', 16));
  }

  // Rear I/O shroud & color-coded ports
  g.add(box(0.32, 0.34, 1.0, materials.matte, -1.05, 0.2, -0.8, 0.03));
  g.add(box(0.022, 0.022, 0.9, createRGBMat(0.3), -0.885, 0.33, -0.8));
  const ioLabel = labelPlane(
    0.9,
    0.26,
    createLabelTexture(['ARCADE', 'B760 PRO GAMING'], { bg: '#0f1218', fg: '#dbe3f0', size: 78, accent: '#00e5ff' })
  );
  ioLabel.name = 'mbIoLabel';
  ioLabel.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  ioLabel.position.set(-1.05, 0.372, -0.8);
  g.add(ioLabel);

  [
    [0.09, 0.1, -1.15, 0x2563eb], [0.09, 0.1, -1.0, 0x2563eb],
    [0.09, 0.25, -1.15, 0x111111], [0.09, 0.25, -1.0, 0x111111],
    [0.09, 0.1, -0.7, 0xdc2626], [0.09, 0.25, -0.7, 0x111111],
    [0.09, 0.1, -0.45, 0xf59e0b], [0.09, 0.25, -0.45, 0x22c55e],
  ].forEach(([w, y, z, color]) => {
    g.add(box(0.04, w * 0.5, w, new THREE.MeshStandardMaterial({ color, roughness: 0.4 }), -1.225, y, z));
  });

  // 4 Realistic Hollow DDR5 DIMM slots (recessed dark channel, keying notch bridge, sleek narrow latches)
  const ramClips = [];
  const slotHoleMat = new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.96, metalness: 0.1 });
  const dimmXs = [0.52, 0.65, 0.78, 0.91];
  dimmXs.forEach((x) => {
    // Sleek narrow slot outer walls framing a real recessed dark channel
    g.add(box(0.016, 0.095, 1.32, materials.slot, x - 0.025, 0.078, -0.7));
    g.add(box(0.016, 0.095, 1.32, materials.slot, x + 0.025, 0.078, -0.7));
    g.add(box(0.066, 0.028, 1.32, materials.slot, x, 0.044, -0.7));
    // Dark hollow recessed slot floor
    g.add(box(0.034, 0.018, 1.26, slotHoleMat, x, 0.064, -0.7));
    // Asymmetric keying divider bridge matching the RAM stick notch
    g.add(box(0.036, 0.065, 0.028, materials.slot, x, 0.088, -0.65));

    // Narrow chamfered pivoted retention latches on both ends
    const clipBack = new THREE.Group();
    clipBack.position.set(x, 0.055, -1.365);
    clipBack.add(box(0.052, 0.11, 0.036, materials.slotLight, 0, 0.048, -0.008, 0.006));
    clipBack.add(box(0.052, 0.02, 0.052, materials.slotLight, 0, 0.1, -0.016, 0.005));
    g.add(clipBack);

    const clipFront = new THREE.Group();
    clipFront.position.set(x, 0.055, -0.035);
    clipFront.add(box(0.052, 0.11, 0.036, materials.slotLight, 0, 0.048, 0.008, 0.006));
    clipFront.add(box(0.052, 0.02, 0.052, materials.slotLight, 0, 0.1, 0.016, 0.005));
    g.add(clipFront);

    ramClips.push({ mesh: clipBack, openRot: -0.58 }, { mesh: clipFront, openRot: 0.58 });
  });
  g.userData.ramClips = ramClips;
  g.userData.dimmSlotXs = dimmXs;

  // Power & SATA connectors
  g.add(box(0.12, 0.13, 0.5, materials.black, 1.12, 0.095, -0.55));
  g.add(box(0.26, 0.13, 0.11, materials.black, -0.85, 0.095, -1.45));
  for (let i = 0; i < 4; i++) {
    g.add(box(0.1, 0.08, 0.09, materials.black, 1.15, 0.07, 0.3 + i * 0.13));
  }
  [-0.6, -0.2, 0.2].forEach((x) => g.add(box(0.25, 0.06, 0.05, materials.black, x, 0.06, 1.45)));

  // Reinforced PCIe x16 + secondary slots
  g.add(box(1.6, 0.09, 0.08, materials.steel, -0.2, 0.075, 0.05));
  g.add(box(1.5, 0.008, 0.022, materials.matte, -0.2, 0.121, 0.05));
  g.add(box(0.06, 0.1, 0.09, materials.slotLight, 0.63, 0.08, 0.05));
  g.add(box(1.3, 0.08, 0.07, materials.slot, -0.35, 0.07, 0.95));
  g.add(box(0.35, 0.08, 0.07, materials.slot, -0.85, 0.07, 0.6));

  // M.2 NVMe slot + standoff
  g.add(box(0.05, 0.05, 0.24, materials.black, -0.6, 0.055, 0.42));
  g.add(cyl(0.025, 0.04, materials.gold, 0.26, 0.05, 0.42, 'y', 12));

  // Chipset heatsink with glowing ring
  g.add(box(0.56, 0.075, 0.52, materials.gun, 0.72, 0.068, 0.95, 0.02));
  const logo = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.014, 10, 40), createRGBMat(0.6));
  logo.rotation.x = -Math.PI / 2;
  logo.position.set(0.72, 0.108, 0.95);
  g.add(logo);

  // CMOS coin battery
  g.add(cyl(0.075, 0.022, materials.alu, 0.35, 0.042, 1.25, 'y', 32));
  [
    [0.3, 0.5], [-0.95, 1.2], [0.95, -1.4],
  ].forEach(([x, z]) => g.add(box(0.14, 0.02, 0.14, materials.chip, x, 0.04, z)));

  return g;
}
