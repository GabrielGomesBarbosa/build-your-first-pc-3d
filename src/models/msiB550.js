import { box, cyl, labelPlane } from './primitives.js';
import {
  createMsiAm4SocketTexture,
  createMsiB550BackTexture,
  createMsiB550PcbTextures,
  createMsiChipsetTexture,
  createMsiCmosTexture,
  createMsiLeftVrmTexture,
  createMsiTopVrmTexture,
} from '../materials/msiB550Textures.js';

/**
 * Faithful procedural 3D model of the MSI B550 GAMING WIFI6E
 * (ATX 2.44 × 0.06 × 3.05, AMD AM4 PGA socket, DDR4, B550 chipset).
 * Includes full rear I/O elevation matching reference photo 5 and
 * toggleable articulated Wi-Fi 6E antennas.
 */
export function buildMsiB550({ materials }) {
  const g = new THREE.Group();

  const pcbTex = createMsiB550PcbTextures();
  const backTex = createMsiB550BackTexture();

  const pcbTopMat = new THREE.MeshStandardMaterial({
    map: pcbTex.map,
    bumpMap: pcbTex.bumpMap,
    bumpScale: 0.009,
    roughnessMap: pcbTex.roughnessMap,
    roughness: 0.82,
    metalness: 0.08,
  });
  const pcbBackMat = new THREE.MeshStandardMaterial({
    map: backTex.map,
    roughness: 0.82,
    metalness: 0.1,
  });
  const sideMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.78, metalness: 0.08 });
  const hsDark = new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.48, metalness: 0.56 });
  const hsFin = new THREE.MeshStandardMaterial({ color: 0x252931, roughness: 0.42, metalness: 0.65 });
  const plasticBlack = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.56, metalness: 0.08 });
  const steelArmor = new THREE.MeshStandardMaterial({ color: 0xd0d7e2, roughness: 0.22, metalness: 0.94 });
  const holeDark = new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.96, metalness: 0.1 });
  const goldCapMat = new THREE.MeshStandardMaterial({ color: 0xd9a438, roughness: 0.24, metalness: 0.96 });
  const nickelMat = new THREE.MeshStandardMaterial({ color: 0xc2c9d4, roughness: 0.24, metalness: 0.92 });
  const usbBlue = new THREE.MeshStandardMaterial({ color: 0x1d6fe8, roughness: 0.38 });
  const usbRed = new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.38 });
  const audioBlue = new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.42 });
  const audioGreen = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.42 });
  const audioPink = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.42 });

  // --- Main ATX PCB slab ---
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(2.44, 0.06, 3.05),
    [sideMat, sideMat, pcbTopMat, pcbBackMat, sideMat, sideMat]
  );
  board.castShadow = true;
  board.receiveShadow = true;
  g.add(board);

  // --- 9 Hollow ATX mounting holes (silver solder pad rings + dark through-holes) ---
  [
    [-1.12, -1.42], [0.0, -1.42], [1.12, -1.42],
    [-1.12, -0.15], [0.32, -0.15], [1.12, -0.15],
    [-1.12, 1.42], [0.0, 1.42], [1.12, 1.42],
  ].forEach(([x, z]) => {
    const pad = new THREE.Mesh(new THREE.RingGeometry(0.026, 0.052, 20), nickelMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(x, 0.0315, z);
    g.add(pad);
    g.add(cyl(0.025, 0.064, holeDark, x, 0.0, z, 'y', 16));
  });

  // --- Underside AM4 steel retention backplate with 4 threaded posts ---
  const backplate = new THREE.Group();
  backplate.position.set(0.04, -0.042, -0.78);
  backplate.add(box(0.56, 0.018, 0.78, steelArmor, 0, 0, 0, 0.012));
  backplate.add(box(0.28, 0.022, 0.42, plasticBlack, 0, -0.004, 0, 0.008));
  [[-0.22, -0.32], [0.22, -0.32], [-0.22, 0.32], [0.22, 0.32]].forEach(([sx, sz]) => {
    backplate.add(cyl(0.028, 0.024, nickelMat, sx, -0.008, sz, 'y', 12));
  });
  g.add(backplate);

  // --- AMD AM4 PGA Socket with micro-hole grid texture + curved black retention brackets ---
  const S = { x: 0.04, z: -0.78 };
  const sockMat = new THREE.MeshStandardMaterial({ color: 0x2f333a, roughness: 0.62, metalness: 0.18 });
  const sockTopMat = new THREE.MeshStandardMaterial({
    map: createMsiAm4SocketTexture(),
    roughness: 0.68,
    metalness: 0.15,
  });
  const sockBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.038, 0.48),
    [sockMat, sockMat, sockTopMat, sockMat, sockMat, sockMat]
  );
  sockBody.position.set(S.x, 0.048, S.z);
  sockBody.castShadow = true;
  sockBody.receiveShadow = true;
  g.add(sockBody);
  // AM4 small side retention arm
  g.add(cyl(0.01, 0.48, nickelMat, S.x + 0.255, 0.056, S.z, 'z', 8));
  g.add(box(0.035, 0.014, 0.02, nickelMat, S.x + 0.24, 0.056, S.z + 0.24));

  // Top & bottom curved black plastic AM4 cooler retention brackets with 4 silver screws
  [-0.36, 0.36].forEach((dz) => {
    const br = new THREE.Group();
    br.position.set(S.x, 0.03, S.z + dz);
    br.add(box(0.56, 0.065, 0.095, plasticBlack, 0, 0.033, 0, 0.015));
    // Raised center hook tab
    br.add(box(0.14, 0.055, 0.055, plasticBlack, 0, 0.075, dz > 0 ? 0.02 : -0.02, 0.01));
    // Two silver mounting screws per bracket
    [-0.22, 0.22].forEach((sx) => {
      br.add(cyl(0.032, 0.024, steelArmor, sx, 0.072, 0, 'y', 14));
      br.add(box(0.036, 0.006, 0.009, holeDark, sx, 0.085, 0));
      br.add(box(0.009, 0.006, 0.036, holeDark, sx, 0.085, 0));
    });
    g.add(br);
  });

  // --- Sculpted Stepped Left VRM Extended Heatsink with crisp dragon plate ---
  const leftVrm = new THREE.Group();
  leftVrm.position.set(-0.84, 0.03, -0.78);
  // Lower dark core heatsink block under the dragon shroud
  leftVrm.add(box(0.48, 0.28, 1.02, hsDark, -0.02, 0.14, 0, 0.016));
  // Beveled upper dragon shroud cap overhanging cleanly over rear I/O side
  leftVrm.add(box(0.5, 0.085, 1.08, hsDark, -0.03, 0.322, 0, 0.018));
  const leftTopPlate = labelPlane(0.48, 1.05, createMsiLeftVrmTexture(), { roughness: 0.44, metalness: 0.46 });
  leftTopPlate.rotation.x = -Math.PI / 2;
  leftTopPlate.position.set(-0.03, 0.367, 0);
  leftVrm.add(leftTopPlate);
  // 3 REAL stepped vertical aluminum fin blades descending toward the CPU VRM capacitors
  [
    { x: 0.25, h: 0.32 },
    { x: 0.305, h: 0.24 },
    { x: 0.358, h: 0.165 },
  ].forEach((fin) => {
    leftVrm.add(box(0.028, fin.h, 1.02, hsFin, fin.x, fin.h / 2, 0, 0.006));
  });
  // Horizontal slot notch lines across the stepped fin wall
  [0.14, 0.22].forEach((fy) => {
    leftVrm.add(box(0.11, 0.014, 0.98, holeDark, 0.28, fy, 0));
  });
  g.add(leftVrm);

  // --- Sculpted Top VRM Heatsink with diagonal outlined stripes & "msi" logo ---
  const topVrm = new THREE.Group();
  topVrm.position.set(0.0, 0.03, -1.36);
  // Rear tall ridge + stepped front face toward CPU
  topVrm.add(box(0.92, 0.26, 0.26, hsDark, 0, 0.13, -0.01, 0.018));
  topVrm.add(box(0.9, 0.12, 0.06, hsFin, 0, 0.06, 0.135, 0.008));
  // Horizontal stepped cooling grooves along the front face
  for (let i = 0; i < 4; i++) {
    topVrm.add(box(0.88, 0.016, 0.022, hsFin, 0, 0.12 + i * 0.036, 0.126));
  }
  const topPlate = labelPlane(0.9, 0.24, createMsiTopVrmTexture(), { roughness: 0.44, metalness: 0.48 });
  topPlate.rotation.x = -Math.PI / 2;
  topPlate.position.set(0, 0.263, -0.01);
  topVrm.add(topPlate);
  g.add(topVrm);

  // --- VRM Ferrite Chokes & Silver Solid Capacitors ---
  for (let i = 0; i < 6; i++) {
    g.add(box(0.072, 0.056, 0.072, hsDark, -0.35, 0.058, -1.04 + i * 0.105, 0.006));
    g.add(cyl(0.024, 0.08, nickelMat, -0.44, 0.07, -1.04 + i * 0.105, 'y', 14));
  }
  [-0.22, -0.06, 0.1, 0.26].forEach((cx) => {
    g.add(box(0.072, 0.056, 0.072, hsDark, cx, 0.058, -1.16, 0.006));
    g.add(cyl(0.022, 0.075, nickelMat, cx, 0.068, -1.06, 'y', 12));
  });
  for (let i = 0; i < 4; i++) {
    g.add(cyl(0.022, 0.075, nickelMat, 1.05, 0.068, -1.12 + i * 0.095, 'y', 12));
  }

  // --- 8-pin CPU EPS header (with real 2×4 recessed pin cavities) ---
  const cpuPwr = new THREE.Group();
  cpuPwr.position.set(-0.66, 0.095, -1.44);
  cpuPwr.add(box(0.24, 0.13, 0.12, plasticBlack, 0, 0, 0, 0.008));
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < 4; col++) {
      cpuPwr.add(box(0.036, 0.012, 0.034, holeDark, -0.075 + col * 0.05, 0.064, -0.024 + r * 0.048));
    }
  }
  g.add(cpuPwr);

  // --- 24-pin ATX header (with real 2×12 recessed pin cavities) ---
  const atxPwr = new THREE.Group();
  atxPwr.position.set(1.12, 0.097, -0.48);
  atxPwr.add(box(0.12, 0.135, 0.56, plasticBlack, 0, 0, 0, 0.008));
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < 12; col++) {
      atxPwr.add(box(0.032, 0.012, 0.03, holeDark, -0.024 + r * 0.048, 0.066, -0.23 + col * 0.042));
    }
  }
  g.add(atxPwr);

  // EZ Debug LED (4 tiny white indicator LEDs beside 24-pin ATX)
  const ledOffMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x334155, emissiveIntensity: 0.25 });
  for (let i = 0; i < 4; i++) {
    g.add(box(0.018, 0.012, 0.028, ledOffMat, 1.04, 0.036, -0.78 + i * 0.055));
  }

  // --- 4× All-Black DDR4 DIMM Slots ---
  [0.54, 0.65, 0.76, 0.87].forEach((x) => {
    g.add(box(0.064, 0.095, 1.32, plasticBlack, x, 0.078, -0.68));
    g.add(box(0.018, 0.02, 1.24, holeDark, x, 0.126, -0.68));
    // Latches on top & bottom
    g.add(box(0.072, 0.12, 0.055, hsDark, x, 0.09, -1.36, 0.005));
    g.add(box(0.072, 0.12, 0.055, hsDark, x, 0.09, 0.0, 0.005));
  });

  // --- M.2 Shield Frozr (ribbed black aluminum bar between CPU & PCIe x16) ---
  const m2Shield = new THREE.Group();
  m2Shield.position.set(-0.18, 0.03, -0.14);
  m2Shield.add(box(1.18, 0.078, 0.24, hsDark, 0, 0.039, 0, 0.012));
  // Vertical machined cooling grooves
  for (let i = 0; i < 12; i++) {
    m2Shield.add(box(0.032, 0.016, 0.23, hsFin, -0.49 + i * 0.088, 0.08, 0));
  }
  // 2 shiny silver retention screws at left & right ends
  [-0.55, 0.55].forEach((sx) => {
    m2Shield.add(cyl(0.024, 0.022, steelArmor, sx, 0.082, 0, 'y', 12));
    m2Shield.add(box(0.026, 0.006, 0.007, holeDark, sx, 0.094, 0));
    m2Shield.add(box(0.007, 0.006, 0.026, holeDark, sx, 0.094, 0));
  });
  g.add(m2Shield);

  // --- Primary PCIe x16 Slot with STEEL ARMOR reinforced silver shell ---
  g.add(box(1.18, 0.092, 0.088, steelArmor, -0.22, 0.076, 0.12, 0.006));
  g.add(box(1.08, 0.02, 0.028, holeDark, -0.22, 0.122, 0.12));
  g.add(box(0.065, 0.105, 0.1, plasticBlack, 0.4, 0.082, 0.12, 0.005));

  // --- Silver CR2032 CMOS Lithium Battery ---
  g.add(cyl(0.098, 0.024, plasticBlack, -0.24, 0.042, 0.55, 'y', 28));
  const batTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.082, 0.02, 28),
    new THREE.MeshStandardMaterial({ map: createMsiCmosTexture(), roughness: 0.2, metalness: 0.9 })
  );
  batTop.position.set(-0.24, 0.056, 0.55);
  g.add(batTop);

  // --- Secondary PCIe x16 Slot (black) + PCIe x1 Slot ---
  g.add(box(1.12, 0.086, 0.08, plasticBlack, -0.24, 0.073, 0.96));
  g.add(box(1.02, 0.014, 0.022, holeDark, -0.24, 0.116, 0.96));
  g.add(box(0.32, 0.082, 0.075, plasticBlack, -0.78, 0.071, 1.24));

  // --- Open M.2_2 NVMe Slot + 2 silver standoffs ---
  g.add(box(0.055, 0.058, 0.24, plasticBlack, 0.46, 0.059, 1.18));
  [0.02, -0.26].forEach((mx) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.016, 0.032, 16), nickelMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(mx, 0.036, 1.18);
    g.add(ring);
    g.add(cyl(0.015, 0.012, holeDark, mx, 0.032, 1.18, 'y', 12));
  });

  // --- B550 Chipset Heatsink with "GAMING +" badge ---
  const chipHs = new THREE.Group();
  chipHs.position.set(0.7, 0.03, 0.66);
  chipHs.add(box(0.56, 0.115, 0.52, hsDark, 0, 0.058, 0, 0.016));
  const chipTop = labelPlane(0.54, 0.5, createMsiChipsetTexture(), { roughness: 0.34, metalness: 0.68 });
  chipTop.rotation.x = -Math.PI / 2;
  chipTop.position.set(0, 0.118, 0);
  chipHs.add(chipTop);
  // Two diagonal black push-pin retainers
  [[-0.22, 0.2], [0.22, -0.2]].forEach(([px, pz]) => {
    chipHs.add(cyl(0.032, 0.026, plasticBlack, px, 0.125, pz, 'y', 12));
  });
  g.add(chipHs);

  // --- 6× Right-angle Black SATA Ports (3 dual-stacks on right edge) ---
  for (let i = 0; i < 3; i++) {
    g.add(box(0.14, 0.13, 0.22, plasticBlack, 1.15, 0.095, 0.48 + i * 0.26, 0.008));
  }

  // --- Audio Boost Section (bottom-left): 4 gold Nichicon capacitors + Realtek IC ---
  [[-1.02, 1.14], [-0.94, 1.14], [-1.02, 1.24], [-0.94, 1.24]].forEach(([ax, az]) => {
    g.add(cyl(0.028, 0.072, goldCapMat, ax, 0.066, az, 'y', 16));
  });
  g.add(box(0.16, 0.02, 0.16, plasticBlack, -0.82, 0.04, 0.72));

  // --- Bottom Edge Pin Headers (JAUDIO, SYS_FAN, USB, JUSB3, JFP1, JARGB) ---
  [-1.0, -0.62, -0.18, 0.14, 0.36, 0.72, 1.0].forEach((hx, i) => {
    const w = i === 5 ? 0.26 : 0.16;
    g.add(box(w, 0.055, 0.07, plasticBlack, hx, 0.058, 1.44));
    for (let p = -1; p <= 1; p++) {
      g.add(cyl(0.006, 0.028, goldCapMat, hx + p * 0.03, 0.088, 1.44, 'y', 6));
    }
  });

  // --- EXACT REAR I/O PANEL (matching Photo 5 item-for-item along x = -1.22!) ---
  const ioX = -1.16;
  const ioZ = (offset) => -1.36 + offset;

  // 1. BIOS Flashback tiny button
  g.add(box(0.11, 0.075, 0.075, nickelMat, ioX - 0.04, 0.068, ioZ(0.05), 0.006));
  g.add(cyl(0.02, 0.025, plasticBlack, ioX - 0.1, 0.068, ioZ(0.05), 'x', 12));

  // 2. 2× USB 2.0 (black)
  g.add(box(0.16, 0.18, 0.16, nickelMat, ioX, 0.12, ioZ(0.24), 0.008));
  [0.08, 0.16].forEach((uy) => g.add(box(0.02, 0.048, 0.12, holeDark, ioX - 0.078, uy, ioZ(0.24))));

  // 3. Stacked DisplayPort + HDMI
  g.add(box(0.16, 0.22, 0.17, nickelMat, ioX, 0.14, ioZ(0.46), 0.008));
  g.add(box(0.02, 0.045, 0.13, holeDark, ioX - 0.078, 0.19, ioZ(0.46)));
  g.add(box(0.02, 0.04, 0.12, holeDark, ioX - 0.078, 0.085, ioZ(0.46)));

  // 4. 2× USB 2.0 (black)
  g.add(box(0.16, 0.18, 0.16, nickelMat, ioX, 0.12, ioZ(0.68), 0.008));
  [0.08, 0.16].forEach((uy) => g.add(box(0.02, 0.048, 0.12, holeDark, ioX - 0.078, uy, ioZ(0.68))));

  // 5. RJ-45 LAN + 2× USB 3.2 Gen 1 (blue tongues)
  g.add(box(0.2, 0.34, 0.18, nickelMat, ioX - 0.01, 0.2, ioZ(0.92), 0.01));
  g.add(box(0.02, 0.11, 0.12, holeDark, ioX - 0.105, 0.29, ioZ(0.92)));
  [0.09, 0.17].forEach((uy) => g.add(box(0.02, 0.044, 0.12, usbBlue, ioX - 0.105, uy, ioZ(0.92))));

  // 6. USB 3.2 Gen 2 Type-A (red) + USB-C
  g.add(box(0.18, 0.18, 0.15, nickelMat, ioX, 0.12, ioZ(1.16), 0.008));
  g.add(box(0.02, 0.052, 0.11, usbRed, ioX - 0.085, 0.16, ioZ(1.16)));
  g.add(box(0.02, 0.036, 0.09, holeDark, ioX - 0.085, 0.078, ioZ(1.16)));

  // 7. Silver Wi-Fi 6E bracket + 2× Gold SMA antenna connectors
  const wifiZ = ioZ(1.36);
  g.add(box(0.12, 0.38, 0.11, nickelMat, ioX, 0.22, wifiZ, 0.008));
  [0.11, 0.28].forEach((wy) => {
    g.add(cyl(0.034, 0.08, goldCapMat, ioX - 0.08, wy, wifiZ, 'x', 12));
    g.add(cyl(0.016, 0.09, holeDark, ioX - 0.085, wy, wifiZ, 'x', 10));
  });

  // 8. 3× 3.5mm Audio Jacks (blue, green, pink)
  const audZ = ioZ(1.54);
  g.add(box(0.15, 0.38, 0.12, nickelMat, ioX, 0.22, audZ, 0.008));
  [
    [0.31, audioBlue],
    [0.2, audioGreen],
    [0.09, audioPink],
  ].forEach(([ay, aMat]) => {
    g.add(cyl(0.032, 0.02, aMat, ioX - 0.078, ay, audZ, 'x', 14));
    g.add(cyl(0.016, 0.026, holeDark, ioX - 0.082, ay, audZ, 'x', 12));
  });

  // --- Removable Articulated Dual Wi-Fi 6E Antennas (tapered blades + brass SMA hex nuts) ---
  const antennas = new THREE.Group();
  [
    [0.11, -0.055],
    [0.28, 0.055],
  ].forEach(([wy, dz]) => {
    const ant = new THREE.Group();
    ant.position.set(ioX - 0.12, wy, wifiZ);
    // Gold hexagonal SMA nut
    ant.add(cyl(0.03, 0.055, goldCapMat, 0.01, 0, 0, 'x', 6));
    // Ribbed articulated hinge collar
    ant.add(cyl(0.025, 0.095, plasticBlack, -0.055, 0, dz * 0.45, 'x', 12));
    ant.add(cyl(0.029, 0.018, hsFin, -0.085, 0, dz * 0.7, 'x', 12));
    // Tapered cylindrical-flat antenna blade with rounded cap
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.02, 0.24, 10), plasticBlack);
    lower.position.set(-0.1, 0.12, dz);
    ant.add(lower);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 0.76, 8), plasticBlack);
    upper.scale.set(0.65, 1, 1.35);
    upper.position.set(-0.1, 0.6, dz);
    ant.add(upper);
    const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), plasticBlack);
    tipCap.scale.set(0.65, 0.7, 1.3);
    tipCap.position.set(-0.1, 0.98, dz);
    ant.add(tipCap);
    antennas.add(ant);
  });
  antennas.visible = true;
  g.add(antennas);
  g.userData.antennas = antennas;

  return g;
}
