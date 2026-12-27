import { box, cyl, instBoxes, labelPlane, makeFan } from './primitives.js';
import { createLabelTexture } from '../materials/textures.js';

/**
 * Triple-fan graphics card with PBR PCB slab, brushed gunmetal backplate,
 * visible copper heat pipes, dense aluminum fin stack, and glowing RGB bar.
 */
export function buildGPU({ materials, createRGBMat, createRGBHalo, rotors }) {
  const g = new THREE.Group();
  const L = 2.7;
  const H = 1.05;

  // Dedicated clonable materials so GPU finish can be customized live
  const shroudMat = materials.shroud.clone();
  const backplateMat = materials.gun.clone();

  // Inner GPU PCB with high-detail PBR trace texture
  const sideMat = materials.slot;
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(L - 0.05, H, 0.03), [
    sideMat, sideMat, sideMat, sideMat, materials.gpuPcb, materials.gpuPcb,
  ]);
  pcb.position.set(0, H / 2, 0);
  pcb.castShadow = true;
  pcb.receiveShadow = true;
  g.add(pcb);

  // PCIe gold edge connector
  g.add(box(1.25, 0.1, 0.028, materials.gold, -0.33, -0.03, 0));

  // Brushed gunmetal backplate with ventilation slits
  g.add(box(L, H, 0.025, backplateMat, 0, H / 2, -0.035, 0.01));
  const slits = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 6; c++) slits.push([0.35 + c * 0.14, 0.3 + r * 0.15, -0.049]);
  }
  g.add(instBoxes(0.1, 0.03, 0.004, materials.matte, slits));
  g.add(box(L * 0.62, 0.018, 0.008, createRGBMat(0.5), 0.2, H - 0.08, -0.05));

  // Dense aluminum heatsink fin stack
  const fins = [];
  for (let x = -L / 2 + 0.12; x < L / 2 - 0.08; x += 0.035) {
    fins.push([x, H / 2, 0.15]);
  }
  g.add(instBoxes(0.012, H * 0.82, 0.24, materials.alu, fins));

  // Visible thermal pads peeking near the PCB edge
  [-0.5, -0.2, 0.1].forEach((x) => {
    g.add(box(0.12, 0.08, 0.018, materials.thermalPad, x, 0.14, 0.022));
  });

  // 3 copper heat pipes
  [0.3, 0.5, 0.7].forEach((f) => {
    g.add(cyl(0.023, L - 0.3, materials.copper, 0, H * f, 0.1, 'x', 14));
  });

  // Shroud frame with powder-coated finish
  g.add(
    box(L, 0.1, 0.14, shroudMat, 0, H - 0.05, 0.36, 0.02),
    box(L, 0.1, 0.14, shroudMat, 0, 0.05, 0.36, 0.02),
    box(0.12, H, 0.14, shroudMat, L / 2 - 0.06, H / 2, 0.36, 0.02),
    box(0.12, H, 0.14, shroudMat, -L / 2 + 0.06, H / 2, 0.36, 0.02)
  );
  [-0.425, 0.425].forEach((x) => g.add(box(0.05, H, 0.12, shroudMat, x, H / 2, 0.36)));
  g.add(
    box(L * 0.92, 0.014, 0.012, materials.alu, 0, H - 0.12, 0.435),
    box(L * 0.92, 0.014, 0.012, materials.alu, 0, 0.12, 0.435)
  );

  // Triple RGB fans
  [-0.85, 0, 0.85].forEach((x, i) => {
    const f = makeFan({ size: 0.8, offset: 0.5 + i * 0.1, materials, createRGBMat, createRGBHalo, rotors });
    f.position.set(x, H / 2, 0.36);
    g.add(f);
  });

  // Top edge branding & glowing RGB bar with soft halo
  const topLabel = labelPlane(
    1.1,
    0.12,
    createLabelTexture(['GEFORCE · ARCADE RTX'], { bg: '#1b2028', fg: '#f1f5f9', w: 1024, h: 112, size: 64 })
  );
  topLabel.rotation.x = -Math.PI / 2;
  topLabel.position.set(-0.5, H + 0.002, 0.36);
  g.add(topLabel);

  g.add(box(0.92, 0.016, 0.044, createRGBMat(0.7), 0.6, H + 0.008, 0.36));
  const barHalo = createRGBHalo(0.85, 0.7);
  barHalo.position.set(0.6, H + 0.08, 0.36);
  g.add(barHalo);

  // Power connector + rear display bracket
  g.add(box(0.26, 0.07, 0.12, materials.black, 0.5, H + 0.035, 0.08));
  g.add(box(0.03, H + 0.2, 0.5, materials.steel, -L / 2 - 0.02, H / 2, 0.18));
  [0.25, 0.45, 0.65, 0.85].forEach((y) => {
    g.add(box(0.02, 0.08, 0.14, materials.matte, -L / 2 - 0.04, y, 0.18));
  });

  g.userData.setFinish = ({ shroudColor, backplateColor }) => {
    shroudMat.color.setHex(shroudColor);
    backplateMat.color.setHex(backplateColor);
  };

  return g;
}
