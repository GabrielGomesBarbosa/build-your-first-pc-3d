import { box, cyl, instBoxes, shadowify } from './primitives.js';

/**
 * Generates the crisp desktop OS screen texture shown once the PC boots.
 */
function createDesktopScreenTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 576;
  const ctx = c.getContext('2d');

  // Modern gradient wallpaper
  const grad = ctx.createLinearGradient(0, 0, 1024, 576);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.5, '#1e3a8a');
  grad.addColorStop(1, '#581c87');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 576);

  // Subtle glowing wave
  ctx.fillStyle = 'rgba(0, 229, 255, 0.16)';
  ctx.beginPath();
  ctx.moveTo(0, 420);
  ctx.bezierCurveTo(280, 260, 620, 520, 1024, 300);
  ctx.lineTo(1024, 576);
  ctx.lineTo(0, 576);
  ctx.closePath();
  ctx.fill();

  // Hardware monitor window (inspired by PC Building Simulator 2)
  ctx.fillStyle = 'rgba(15, 18, 26, 0.9)';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.fillRect(210, 88, 604, 344);
  ctx.strokeRect(210, 88, 604, 344);

  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(210, 88, 604, 46);
  ctx.fillStyle = '#fff';
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText('⚡ SYSTEM POST OK — HARDWARE MONITOR', 236, 120);

  const rows = [
    ['CPU', 'CORE i7 · 8C/16T', '38 °C', '4.8 GHz', '#38bdf8'],
    ['GPU', 'ARCADE RTX', '41 °C', '100% OK', '#a855f7'],
    ['RAM', '32 GB DDR5 (Dual)', '6000 MT/s', 'PASS', '#22c55e'],
    ['SSD', '2 TB NVMe Gen4', '34 °C', 'HEALTHY', '#f59e0b'],
    ['PSU', '750W 80+ GOLD', '12.02 V', 'STABLE', '#22c55e'],
  ];
  rows.forEach(([part, spec, val, status, color], i) => {
    const y = 182 + i * 48;
    ctx.fillStyle = color;
    ctx.font = '700 20px monospace';
    ctx.fillText(part, 238, y);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 18px monospace';
    ctx.fillText(spec, 310, y);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(val, 560, y);
    ctx.fillStyle = '#4ade80';
    ctx.font = '700 18px monospace';
    ctx.fillText(status, 695, y);
  });

  // Taskbar
  ctx.fillStyle = 'rgba(10, 12, 18, 0.92)';
  ctx.fillRect(0, 530, 1024, 46);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(20, 540, 26, 26);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('Build Your First PC OS', 62, 559);
  ctx.textAlign = 'right';
  ctx.fillText('POST OK · 10:00 AM', 1002, 559);

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Workshop desk peripherals: 27" monitor (live boot screen), mechanical keyboard,
 * mouse + mousepad, and realistic external AC/DisplayPort cables.
 */
export function buildPeripherals({ materials, createRGBMat }) {
  const g = new THREE.Group();
  const deskTopY = -0.12;

  // --- 27" Gaming Monitor ---
  const monitor = new THREE.Group();
  monitor.position.set(5.6, deskTopY, -1.85);
  monitor.rotation.y = -0.4;

  // Flat weighted base + neck resting flush on desk
  monitor.add(box(1.5, 0.05, 0.95, materials.gun, 0, 0.025, 0, 0.015));
  monitor.add(box(0.24, 1.45, 0.14, materials.gun, 0, 0.72, -0.32, 0.015));
  monitor.add(box(0.2, 0.2, 0.2, materials.black, 0, 1.38, -0.22));

  // Bezel chassis
  const screenW = 3.55;
  const screenH = 2.02;
  monitor.add(box(screenW + 0.18, screenH + 0.2, 0.1, materials.matte, 0, 1.52, -0.1, 0.025));

  // Screen plane (dark when off, lights up to OS desktop on Power ON)
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x0b0e14,
    emissive: 0xffffff,
    emissiveMap: createDesktopScreenTexture(),
    emissiveIntensity: 0.0,
    roughness: 0.18,
    metalness: 0.15,
  });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), screenMat);
  screenMesh.position.set(0, 1.54, -0.047);
  monitor.add(screenMesh);

  // Subtle power LED on bottom chin
  const monLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.022, 0.015),
    new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x22c55e, emissiveIntensity: 0.0 })
  );
  monLed.position.set(screenW / 2 - 0.16, 0.57, -0.046);
  monitor.add(monLed);
  g.add(monitor);

  // --- Mechanical Keyboard ---
  const kb = new THREE.Group();
  kb.position.set(5.15, deskTopY, 0.95);
  kb.rotation.y = -0.34;
  kb.add(box(2.55, 0.09, 0.92, materials.gun, 0, 0.045, 0, 0.02));
  // RGB underglow strip along keyboard front edge
  kb.add(box(2.45, 0.022, 0.03, createRGBMat(0.25), 0, 0.03, 0.46));

  // Instanced sculpted keycaps
  const keys = [];
  for (let row = 0; row < 5; row++) {
    const z = -0.31 + row * 0.155;
    const cols = row === 4 ? 10 : 14;
    for (let col = 0; col < cols; col++) {
      const x = -1.08 + col * (row === 4 ? 0.24 : 0.165);
      keys.push([x, 0.115, z]);
    }
  }
  kb.add(instBoxes(0.125, 0.06, 0.12, materials.black, keys));
  // Spacebar
  kb.add(box(0.85, 0.062, 0.12, materials.black, 0, 0.115, 0.31, 0.008));
  g.add(kb);

  // --- Mousepad & Gaming Mouse ---
  const pad = box(1.25, 0.018, 1.05, materials.rubberFoot, 7.15, deskTopY + 0.009, 0.65, 0.01);
  pad.castShadow = false;
  g.add(pad);

  const mouse = new THREE.Group();
  mouse.position.set(7.15, deskTopY + 0.02, 0.65);
  mouse.rotation.y = -0.3;
  mouse.add(box(0.38, 0.16, 0.62, materials.matte, 0, 0.08, 0, 0.07));
  mouse.add(box(0.06, 0.035, 0.16, createRGBMat(0.55), 0, 0.158, -0.13, 0.01));
  mouse.add(box(0.32, 0.016, 0.02, createRGBMat(0.55), 0, 0.04, 0.305));
  g.add(mouse);

  // --- External Cables (outside rear of PC case!) ---
  const extMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.78 });

  // 1. AC Power Cord plugged straight into PSU rear C14 inlet cutout (-3.02, 0.29, 2.29)
  const acPlug = box(0.24, 0.15, 0.21, materials.black, -3.11, 0.29, 2.29, 0.015);
  g.add(acPlug);
  const acCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.2, 0.29, 2.29),
    new THREE.Vector3(-3.8, 0.18, 2.25),
    new THREE.Vector3(-4.5, -0.06, 1.4),
    new THREE.Vector3(-4.9, -0.08, -1.2),
    new THREE.Vector3(-4.6, -0.08, -3.6),
  ]);
  g.add(shadowify(new THREE.Mesh(new THREE.TubeGeometry(acCurve, 48, 0.035, 10, false), extMat)));

  // 2. DisplayPort Cable from GPU rear bracket to back of Monitor
  const dpPlug = box(0.2, 0.08, 0.14, materials.black, -3.08, 0.7, -0.75, 0.01);
  g.add(dpPlug);
  const dpCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.16, 0.7, -0.75),
    new THREE.Vector3(-3.8, 0.45, -1.4),
    new THREE.Vector3(-3.5, -0.06, -3.2),
    new THREE.Vector3(0.4, -0.06, -3.45),
    new THREE.Vector3(4.2, 0.15, -3.0),
    new THREE.Vector3(5.2, 1.0, -2.2),
  ]);
  g.add(shadowify(new THREE.Mesh(new THREE.TubeGeometry(dpCurve, 64, 0.024, 8, false), extMat)));

  // 3. Keyboard USB cable routing toward the rear of the case
  const kbCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(4.85, -0.08, 0.55),
    new THREE.Vector3(4.3, -0.09, -0.8),
    new THREE.Vector3(3.75, -0.09, -2.85),
    new THREE.Vector3(-0.2, -0.09, -3.3),
    new THREE.Vector3(-3.2, -0.05, -2.75),
  ]);
  g.add(shadowify(new THREE.Mesh(new THREE.TubeGeometry(kbCurve, 48, 0.016, 8, false), extMat)));

  return { group: g, screenMat, monLed };
}
