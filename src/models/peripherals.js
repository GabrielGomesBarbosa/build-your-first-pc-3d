import { buildKeyboard } from './keyboard.js';
import { box, shadowify } from './primitives.js';

/**
 * Dynamic monitor canvas renderer supporting OFF -> BIOS POST -> OS Loading -> Desktop.
 */
function createMonitorScreenController() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 576;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.anisotropy = 8;

  function drawOff() {
    ctx.fillStyle = '#090c12';
    ctx.fillRect(0, 0, 1024, 576);
    tex.needsUpdate = true;
  }

  function drawBios(progress = 0) {
    ctx.fillStyle = '#05070c';
    ctx.fillRect(0, 0, 1024, 576);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 30px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ARCADE B760 PRO — UEFI BIOS v1.04', 52, 82);

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(52, 104);
    ctx.lineTo(972, 104);
    ctx.stroke();

    const lines = [
      ['CPU  : Core i7 8C/16T @ 4.8 GHz', '[ OK ]'],
      ['RAM  : 32768 MB DDR5-6000 Dual Channel', '[ OK ]'],
      ['NVMe : M.2 Gen4 2000 GB SSD', '[ OK ]'],
      ['GPU  : ARCADE RTX PCIe 4.0 x16', '[ OK ]'],
      ['PSU  : 750W 80+ GOLD Rails Stable', '[ OK ]'],
      ['FAN  : All Intake & Cooler Fans Spinning', '[ OK ]'],
    ];

    const visibleCount = Math.min(lines.length, Math.floor(progress * (lines.length + 1)));
    ctx.font = '600 22px monospace';
    lines.forEach(([label, status], i) => {
      if (i >= visibleCount) return;
      const y = 166 + i * 48;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(label, 52, y);
      ctx.fillStyle = '#4ade80';
      ctx.fillText(status, 840, y);
    });

    if (progress > 0.8) {
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 20px monospace';
      ctx.fillText('Booting operating system from NVMe SSD...', 52, 496);
    }

    tex.needsUpdate = true;
  }

  function drawLoading(progress = 0) {
    const grad = ctx.createLinearGradient(0, 0, 1024, 576);
    grad.addColorStop(0, '#090d16');
    grad.addColorStop(0.55, '#111d38');
    grad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 576);

    // Subtle glowing radial aura behind logo
    const aura = ctx.createRadialGradient(512, 224, 10, 512, 224, 180);
    aura.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(312, 24, 400, 400);

    // OS logo (4 sleek squares)
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(466, 178, 40, 40);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(516, 178, 40, 40);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(466, 228, 40, 40);
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(516, 228, 40, 40);

    // Brand title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 32px system-ui, sans-serif';
    ctx.fillText('Build Your First PC OS', 512, 326);

    // Animated spinner dots / arc
    const cx = 512;
    const cy = 382;
    const r = 18;
    const angle = progress * Math.PI * 6;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r, angle, angle + Math.PI * 0.75);
    ctx.stroke();

    // Progress bar
    const bw = 420;
    const bx = 512 - bw / 2;
    const by = 434;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(bx, by, bw, 12);
    const barGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    barGrad.addColorStop(0, '#00e5ff');
    barGrad.addColorStop(1, '#a855f7');
    ctx.fillStyle = barGrad;
    ctx.fillRect(bx, by, Math.max(8, bw * Math.min(1, progress)), 12);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 18px system-ui, sans-serif';
    const pct = Math.round(Math.min(1, progress) * 100);
    const label =
      progress < 0.35
        ? 'Loading kernel & hardware drivers...'
        : progress < 0.75
          ? 'Initializing GPU & display output...'
          : 'Starting desktop workspace...';
    ctx.fillText(`${label} ${pct}%`, 512, 476);

    ctx.textAlign = 'left';
    tex.needsUpdate = true;
  }

  function drawDesktop() {
    const grad = ctx.createLinearGradient(0, 0, 1024, 576);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.5, '#1e3a8a');
    grad.addColorStop(1, '#581c87');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 576);

    ctx.fillStyle = 'rgba(0, 229, 255, 0.16)';
    ctx.beginPath();
    ctx.moveTo(0, 420);
    ctx.bezierCurveTo(280, 260, 620, 520, 1024, 300);
    ctx.lineTo(1024, 576);
    ctx.lineTo(0, 576);
    ctx.closePath();
    ctx.fill();

    // Hardware monitor window
    ctx.fillStyle = 'rgba(15, 18, 26, 0.9)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.fillRect(210, 88, 604, 344);
    ctx.strokeRect(210, 88, 604, 344);

    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(210, 88, 604, 46);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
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

    ctx.fillStyle = 'rgba(10, 12, 18, 0.92)';
    ctx.fillRect(0, 530, 1024, 46);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(20, 540, 26, 26);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText('Build Your First PC OS', 62, 559);
    ctx.textAlign = 'right';
    ctx.fillText('POST OK · READY', 1002, 559);
    ctx.textAlign = 'left';
    tex.needsUpdate = true;
  }

  function drawError(title = 'NO SIGNAL', detail = 'Check hardware connections') {
    ctx.fillStyle = '#07090e';
    ctx.fillRect(0, 0, 1024, 576);

    // Subtle warning border card
    ctx.fillStyle = 'rgba(20, 24, 34, 0.96)';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.fillRect(212, 178, 600, 220);
    ctx.strokeRect(212, 178, 600, 220);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 52px monospace';
    ctx.fillText(title, 512, 268);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 24px system-ui, sans-serif';
    ctx.fillText(detail, 512, 330);

    ctx.fillStyle = '#64748b';
    ctx.font = '500 18px monospace';
    ctx.fillText('SYSTEM HALTED · REINSTALL MISSING PART', 512, 372);
    ctx.textAlign = 'left';
    tex.needsUpdate = true;
  }

  drawOff();
  return { texture: tex, drawOff, drawBios, drawLoading, drawDesktop, drawError };
}

/**
 * Workshop desk peripherals: 27" monitor (animated BIOS -> OS loading -> Desktop),
 * realistic angled 65% mechanical keyboard, mouse + mousepad, and external rear cables.
 */
export function buildPeripherals({ materials, createRGBMat }) {
  const g = new THREE.Group();
  const deskTopY = -0.12;

  // --- 27" Gaming Monitor ---
  const monitor = new THREE.Group();
  monitor.position.set(5.6, deskTopY, -1.85);
  monitor.rotation.y = -0.4;

  monitor.add(box(1.5, 0.05, 0.95, materials.gun, 0, 0.025, 0, 0.015));
  monitor.add(box(0.24, 1.45, 0.14, materials.gun, 0, 0.72, -0.32, 0.015));
  monitor.add(box(0.2, 0.2, 0.2, materials.black, 0, 1.38, -0.22));

  const screenW = 3.55;
  const screenH = 2.02;
  monitor.add(box(screenW + 0.18, screenH + 0.2, 0.1, materials.matte, 0, 1.52, -0.1, 0.025));

  const screenCtrl = createMonitorScreenController();
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x0b0e14,
    emissive: 0xffffff,
    emissiveMap: screenCtrl.texture,
    emissiveIntensity: 0.0,
    roughness: 0.18,
    metalness: 0.15,
  });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), screenMat);
  screenMesh.position.set(0, 1.54, -0.047);
  monitor.add(screenMesh);

  const monLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.022, 0.015),
    new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x22c55e, emissiveIntensity: 0.0 })
  );
  monLed.position.set(screenW / 2 - 0.16, 0.57, -0.046);
  monitor.add(monLed);
  g.add(monitor);

  // --- Realistic angled 65% Mechanical Keyboard ---
  const kb = buildKeyboard({ materials, createRGBMat });
  kb.position.set(5.15, deskTopY, 0.95);
  kb.rotation.y = -0.34;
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

  // --- External Rear Cables (hidden until PC is fully built and powered ON!) ---
  const externalCables = new THREE.Group();
  externalCables.visible = false;
  const extMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.78 });

  // 1. AC Power Cord -> PSU rear C14 inlet cutout (-3.02, 0.29, 2.29)
  externalCables.add(box(0.24, 0.15, 0.21, materials.black, -3.11, 0.29, 2.29, 0.015));
  const acCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.2, 0.29, 2.29),
    new THREE.Vector3(-3.8, 0.18, 2.25),
    new THREE.Vector3(-4.5, -0.06, 1.4),
    new THREE.Vector3(-4.9, -0.08, -1.2),
    new THREE.Vector3(-4.6, -0.08, -3.6),
  ]);
  externalCables.add(shadowify(new THREE.Mesh(new THREE.TubeGeometry(acCurve, 48, 0.035, 10, false), extMat)));

  // 2. DisplayPort Cable -> exact gap between PCIe bars 0 & 1 (-0.90 & -0.68 => center z=-0.79)
  externalCables.add(box(0.2, 0.08, 0.12, materials.black, -3.08, 0.7, -0.79, 0.01));
  const dpCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.16, 0.7, -0.79),
    new THREE.Vector3(-3.8, 0.45, -1.4),
    new THREE.Vector3(-3.5, -0.06, -3.2),
    new THREE.Vector3(0.4, -0.06, -3.45),
    new THREE.Vector3(4.2, 0.15, -3.0),
    new THREE.Vector3(5.2, 1.0, -2.2),
  ]);
  externalCables.add(shadowify(new THREE.Mesh(new THREE.TubeGeometry(dpCurve, 64, 0.024, 8, false), extMat)));

  // 3. Keyboard USB Cable -> motherboard rear I/O cutout (-3.03, 0.34, -1.78)
  externalCables.add(box(0.18, 0.06, 0.1, materials.black, -3.08, 0.34, -1.78, 0.008));
  const kbCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(4.65, -0.04, 0.48),
    new THREE.Vector3(4.2, -0.09, -0.8),
    new THREE.Vector3(3.75, -0.09, -2.85),
    new THREE.Vector3(-0.2, -0.09, -3.35),
    new THREE.Vector3(-3.65, -0.06, -2.85),
    new THREE.Vector3(-3.45, 0.25, -1.95),
    new THREE.Vector3(-3.14, 0.34, -1.78),
  ]);
  externalCables.add(shadowify(new THREE.Mesh(new THREE.TubeGeometry(kbCurve, 56, 0.016, 8, false), extMat)));

  g.add(externalCables);

  return { group: g, screenMat, monLed, screenCtrl, externalCables };
}
