/**
 * High-resolution procedural Canvas PBR textures for the MSI B550 GAMING WIFI6E
 * (ATX, AMD AM4, DDR4, B550) inspired directly by reference photos.
 */

function seeded(seed = 1) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function toTex(canvas, { isColor = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (isColor) t.encoding = THREE.sRGBEncoding;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

/**
 * Matte charcoal-black ATX PCB with diagonal gloss racing bands, copper/silver traces,
 * SMD resistors/capacitors, AM4 mounting rings, isolated audio line, and silkscreen text.
 */
export function createMsiB550PcbTextures() {
  const W = 1024;
  const H = 1280;
  const [c, g] = makeCanvas(W, H);
  const [b, bg] = makeCanvas(W, H);
  const [r, rg] = makeCanvas(W, H);
  const rand = seeded(550);

  // Base matte black soldermask
  g.fillStyle = '#15171b';
  g.fillRect(0, 0, W, H);
  bg.fillStyle = '#707070';
  bg.fillRect(0, 0, W, H);
  rg.fillStyle = '#b4b4b4';
  rg.fillRect(0, 0, W, H);

  // Diagonal subtle gloss racing bands (signature MSI B550 GAMING aesthetic)
  g.save();
  g.fillStyle = '#1f2329';
  rg.fillStyle = '#7d7d7d';
  const stripes = [
    [-120, 420, 95],
    [-40, 680, 120],
    [180, 860, 85],
    [410, 1020, 110],
    [600, 180, 90],
  ];
  stripes.forEach(([sx, sy, sw]) => {
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(sx + 560, sy + 560);
    g.lineTo(sx + 560 + sw, sy + 560);
    g.lineTo(sx + sw, sy);
    g.closePath();
    g.fill();

    rg.beginPath();
    rg.moveTo(sx, sy);
    rg.lineTo(sx + 560, sy + 560);
    rg.lineTo(sx + 560 + sw, sy + 560);
    rg.lineTo(sx + sw, sy);
    rg.closePath();
    rg.fill();
  });
  g.restore();

  // Subtle woven fiberglass PCB texture
  g.strokeStyle = 'rgba(255,255,255,0.014)';
  g.lineWidth = 1;
  for (let i = 0; i < W; i += 8) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, H); g.stroke();
  }
  for (let j = 0; j < H; j += 8) {
    g.beginPath(); g.moveTo(0, j); g.lineTo(W, j); g.stroke();
  }

  // Dense parallel DDR4 & PCIe signal trace buses
  const drawBus = (x0, y0, x1, y1, count, spacing, color = '#2a303a') => {
    g.strokeStyle = color;
    bg.strokeStyle = '#929292';
    g.lineWidth = 1.6;
    bg.lineWidth = 1.6;
    for (let i = 0; i < count; i++) {
      const off = (i - count / 2) * spacing;
      g.beginPath();
      g.moveTo(x0, y0 + off);
      const midX = (x0 + x1) * 0.5 + off * 0.35;
      g.lineTo(midX, y0 + off);
      g.lineTo(midX + Math.abs(y1 - y0) * 0.25, y1 + off);
      g.lineTo(x1, y1 + off);
      g.stroke();

      bg.beginPath();
      bg.moveTo(x0, y0 + off);
      bg.lineTo(midX, y0 + off);
      bg.lineTo(midX + Math.abs(y1 - y0) * 0.25, y1 + off);
      bg.lineTo(x1, y1 + off);
      bg.stroke();
    }
  };

  // CPU <-> DIMM buses
  drawBus(585, 340, 710, 320, 14, 5.2, '#282d36');
  drawBus(585, 420, 710, 440, 12, 5.0, '#2a303b');
  // CPU <-> PCIe x16 buses
  drawBus(240, 620, 520, 680, 10, 4.8, '#2b313c');
  // Chipset <-> lower PCIe / SATA traces
  drawBus(610, 960, 880, 990, 10, 4.5, '#252a33');
  drawBus(300, 940, 620, 975, 8, 5.2, '#242932');

  // Subtle scattered routing lines & vias
  for (let i = 0; i < 160; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const len = 30 + rand() * 110;
    const dir = rand() > 0.5 ? 1 : -1;
    g.strokeStyle = rand() > 0.3 ? 'rgba(58,64,74,0.55)' : 'rgba(92,98,110,0.4)';
    g.lineWidth = 1.2 + rand() * 1.1;
    g.beginPath();
    g.moveTo(x, y);
    if (rand() > 0.45) {
      g.lineTo(x + len * dir, y);
      g.lineTo(x + len * dir + 18, y + 18 * dir);
    } else {
      g.lineTo(x, y + len * dir);
    }
    g.stroke();

    // Copper/silver micro vias
    if (rand() > 0.35) {
      g.fillStyle = '#8d96a3';
      g.beginPath(); g.arc(x, y, 1.8, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#090a0d';
      g.beginPath(); g.arc(x, y, 0.85, 0, Math.PI * 2); g.fill();
    }
  }

  // Audio Boost isolation trace line (subtle amber/gold glow on bottom-left)
  g.strokeStyle = '#9a7a3e';
  g.lineWidth = 2.6;
  g.beginPath();
  g.moveTo(30, 845);
  g.lineTo(155, 845);
  g.lineTo(190, 880);
  g.lineTo(190, 1245);
  g.stroke();

  // Dense SMD resistors, tiny MLCC capacitors, and solder pads
  for (let i = 0; i < 520; i++) {
    const x = 40 + rand() * (W - 80);
    const y = 40 + rand() * (H - 80);
    const horiz = rand() > 0.5;
    const sw = horiz ? 9 + rand() * 6 : 4 + rand() * 3;
    const sh = horiz ? 4 + rand() * 3 : 9 + rand() * 6;
    const pick = rand();
    // Silver solder end-caps
    g.fillStyle = '#b7c0cc';
    g.fillRect(x, y, sw, sh);
    // Component center (dark resistor or tan ceramic cap)
    g.fillStyle = pick > 0.55 ? '#1b1d22' : pick > 0.25 ? '#7c6548' : '#333a44';
    if (horiz) g.fillRect(x + 2, y, sw - 4, sh);
    else g.fillRect(x, y + 2, sw, sh - 4);
    bg.fillStyle = '#d4d4d4';
    bg.fillRect(x, y, sw, sh);
    rg.fillStyle = '#626262';
    rg.fillRect(x, y, sw, sh);
  }

  // ATX Silkscreen markings matching MSI B550 GAMING WIFI6E
  g.fillStyle = '#d8dee8';
  g.textAlign = 'left';
  g.font = 'bold 20px sans-serif';
  g.fillText('B550 GAMING WIFI6E', 310, 835);

  g.font = 'bold 14px monospace';
  g.fillStyle = '#c5ccd6';
  g.fillText('MS-7C56 VER: 8.2', 410, 745);
  g.fillText('HDMI', 295, 588);
  g.fillText('PCI_E1', 155, 692);
  g.fillText('PCI_E3', 155, 1020);
  g.fillText('M2_1', 642, 646);
  g.fillText('M2_2', 642, 1055);
  g.fillText('USB', 562, 1212);
  g.fillText('USB', 636, 1212);
  g.fillText('JFP1', 862, 1236);
  g.fillText('JAUDIO', 48, 1236);
  g.fillText('JARGB_V2', 810, 42);
  g.fillText('CPU_FAN1', 645, 42);
  g.fillText('SYS_FAN2', 918, 225);

  // Vertical silkscreens on right side
  g.save();
  g.translate(932, 468);
  g.rotate(-Math.PI / 2);
  g.font = 'bold 13px monospace';
  g.fillStyle = '#dce2ea';
  g.fillText('EZ Debug LED', 0, 0);
  g.restore();

  g.save();
  g.translate(712, 225);
  g.rotate(-Math.PI / 2);
  g.font = 'bold 12px sans-serif';
  g.fillStyle = '#6c7480';
  g.fillText('DDR4 BOOST', 0, 0);
  g.restore();

  // CMOS battery warning triangle icon
  g.strokeStyle = '#d1d5db';
  g.lineWidth = 2.4;
  g.beginPath();
  g.moveTo(318, 912);
  g.lineTo(340, 950);
  g.lineTo(296, 950);
  g.closePath();
  g.stroke();
  g.fillStyle = '#d1d5db';
  g.font = 'bold 20px sans-serif';
  g.fillText('!', 315, 945);

  return {
    map: toTex(c, { isColor: true }),
    bumpMap: toTex(b, { isColor: false }),
    roughnessMap: toTex(r, { isColor: false }),
  };
}

/**
 * Stylized left VRM heatsink plate: brushed dark aluminum, diagonal grey/silver bands,
 * and crisp white MSI-inspired dragon crest emblem matching Photo 1.
 */
export function createMsiLeftVrmTexture() {
  const W = 512;
  const H = 896;
  const [c, g] = makeCanvas(W, H);

  // Brushed charcoal aluminum base
  g.fillStyle = '#202329';
  g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 2) {
    const v = 28 + Math.floor(Math.random() * 14);
    g.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    g.fillRect(0, y, W, 1);
  }

  // Diagonal geometric grey/silver stripes at top and bottom (matches Photo 1!)
  const drawDiag = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w, y + w * 0.72);
    g.lineTo(x + w, y + w * 0.72 + h);
    g.lineTo(x, y + h);
    g.closePath();
    g.fill();
  };
  drawDiag(0, 35, 360, 42, '#9ca3af');
  drawDiag(40, 110, 260, 24, '#6b7280');
  drawDiag(150, 30, 180, 16, '#cbd5e1');

  drawDiag(0, 680, 300, 34, '#9ca3af');
  drawDiag(80, 745, 290, 48, '#6b7280');
  drawDiag(10, 815, 210, 22, '#cbd5e1');

  // Stylized curled white dragon emblem silhouette in center
  g.save();
  g.translate(256, 445);
  g.fillStyle = '#dce2ea';
  g.strokeStyle = '#dce2ea';
  g.lineCap = 'round';
  g.lineJoin = 'round';

  // Outer curled body arc
  g.beginPath();
  g.arc(0, 12, 118, -Math.PI * 0.65, Math.PI * 1.18, false);
  g.arc(8, 18, 86, Math.PI * 1.15, -Math.PI * 0.55, true);
  g.closePath();
  g.fill();

  // Dragon head silhouette extending upper-right
  g.beginPath();
  g.moveTo(15, -96);
  g.lineTo(92, -134);
  g.lineTo(116, -112);
  g.lineTo(86, -88);
  g.lineTo(112, -74);
  g.lineTo(74, -56);
  g.lineTo(44, -68);
  g.lineTo(28, -50);
  g.closePath();
  g.fill();

  // Inner dragon wing & spines
  g.beginPath();
  g.moveTo(-25, -40);
  g.lineTo(52, -14);
  g.lineTo(18, 22);
  g.lineTo(68, 42);
  g.lineTo(4, 72);
  g.lineTo(-42, 40);
  g.lineTo(-76, 12);
  g.closePath();
  g.fill();

  // Decorative spine spikes around arc
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.55 + i * 0.52;
    const rx = Math.cos(a) * 116;
    const ry = 12 + Math.sin(a) * 116;
    const tx = Math.cos(a - 0.14) * 144;
    const ty = 12 + Math.sin(a - 0.14) * 144;
    const bx = Math.cos(a + 0.14) * 112;
    const by = 12 + Math.sin(a + 0.14) * 112;
    g.beginPath();
    g.moveTo(rx, ry);
    g.lineTo(tx, ty);
    g.lineTo(bx, by);
    g.closePath();
    g.fill();
  }

  // Sharp tail flourish
  g.beginPath();
  g.moveTo(-98, -32);
  g.lineTo(-142, -78);
  g.lineTo(-104, -58);
  g.lineTo(-82, -96);
  g.lineTo(-76, -42);
  g.closePath();
  g.fill();

  // Cutout eye
  g.fillStyle = '#202329';
  g.beginPath();
  g.ellipse(76, -104, 7, 4, -0.35, 0, Math.PI * 2);
  g.fill();
  g.restore();

  return toTex(c, { isColor: true });
}

/**
 * Top VRM heatsink plate: dark brushed aluminum, diagonal stripes, italic "msi" logo.
 */
export function createMsiTopVrmTexture() {
  const W = 768;
  const H = 256;
  const [c, g] = makeCanvas(W, H);

  g.fillStyle = '#22262c';
  g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 2) {
    const v = 30 + Math.floor(Math.random() * 14);
    g.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    g.fillRect(x, 0, 1, H);
  }

  // Diagonal geometric grey/silver stripes
  g.fillStyle = '#6b7280';
  g.beginPath(); g.moveTo(0, 0); g.lineTo(250, 0); g.lineTo(390, H); g.lineTo(140, H); g.closePath(); g.fill();
  g.fillStyle = '#20242a';
  g.beginPath(); g.moveTo(100, 0); g.lineTo(170, 0); g.lineTo(310, H); g.lineTo(240, H); g.closePath(); g.fill();
  g.fillStyle = '#9ca3af';
  g.beginPath(); g.moveTo(260, 0); g.lineTo(300, 0); g.lineTo(440, H); g.lineTo(400, H); g.closePath(); g.fill();

  // Crisp italic "msi" emblem
  g.fillStyle = '#e5e7eb';
  g.font = 'italic 900 108px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('msi', 575, H / 2 + 4);

  return toTex(c, { isColor: true });
}

/**
 * Square B550 chipset heatsink plate with diagonal stripes and "GAMING +" badge.
 */
export function createMsiChipsetTexture() {
  const S = 512;
  const [c, g] = makeCanvas(S, S);

  g.fillStyle = '#1e2127';
  g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 2) {
    const v = 26 + Math.floor(Math.random() * 14);
    g.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    g.fillRect(0, y, S, 1);
  }

  // Diagonal accent bars top & bottom
  const diag = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + w, y + w); g.lineTo(x + w, y + w + h); g.lineTo(x, y + h);
    g.closePath(); g.fill();
  };
  diag(20, 0, 170, 36, '#9ca3af');
  diag(120, 0, 120, 22, '#64748b');
  diag(220, 360, 200, 36, '#9ca3af');
  diag(120, 410, 160, 22, '#64748b');

  // "GAMING" pill + bold "+" emblem matching Photo 1
  g.fillStyle = '#9ca3af';
  g.fillRect(92, 228, 224, 56);
  g.fillStyle = '#181a20';
  g.font = 'bold 38px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('GAMING', 204, 258);

  // Plus icon box
  g.fillStyle = '#9ca3af';
  g.fillRect(352, 198, 48, 116);
  g.fillRect(318, 232, 116, 48);
  g.fillStyle = '#333942';
  g.fillRect(362, 208, 28, 96);
  g.fillRect(328, 242, 96, 28);

  return toTex(c, { isColor: true });
}

/**
 * Shiny silver CR2032 lithium coin cell battery top label.
 */
export function createMsiCmosTexture() {
  const S = 256;
  const [c, g] = makeCanvas(S, S);
  const grad = g.createRadialGradient(S * 0.38, S * 0.34, 14, S / 2, S / 2, S * 0.5);
  grad.addColorStop(0, '#f3f6fb');
  grad.addColorStop(0.7, '#c5cdd8');
  grad.addColorStop(1, '#8c96a4');
  g.fillStyle = grad;
  g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); g.fill();

  g.fillStyle = '#334155';
  g.textAlign = 'center';
  g.font = 'bold 28px sans-serif';
  g.fillText('+', S / 2, 62);
  g.font = 'bold 24px monospace';
  g.fillText('KTS', S / 2, 112);
  g.font = 'bold 22px monospace';
  g.fillText('CR2032', S / 2, 148);
  g.font = '16px sans-serif';
  g.fillText('LITHIUM 3V', S / 2, 180);

  return toTex(c, { isColor: true });
}

/**
 * Dedicated dark matte black backside PCB texture for MSI B550 GAMING WIFI6E
 * (correct silkscreen, AM4 backplate keep-out marking, solder pads, traces).
 */
export function createMsiB550BackTexture() {
  const W = 1024;
  const H = 1280;
  const [c, g] = makeCanvas(W, H);
  const rand = seeded(551);

  g.fillStyle = '#15181d';
  g.fillRect(0, 0, W, H);

  // Subtle backside routing traces
  for (let i = 0; i < 120; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const dx = (rand() - 0.5) * 260;
    const dy = (rand() - 0.5) * 260;
    g.strokeStyle = 'rgba(72,82,98,0.38)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + dx, y + dy);
    g.stroke();
  }

  // Parallel DIMM & PCIe through-hole solder pin rows
  const drawPinRow = (x0, y0, count, stepX, stepY) => {
    for (let i = 0; i < count; i++) {
      g.fillStyle = '#cbd5e1';
      g.beginPath();
      g.arc(x0 + i * stepX, y0 + i * stepY, 3.2, 0, Math.PI * 2);
      g.fill();
    }
  };
  for (let col = 0; col < 4; col++) {
    drawPinRow(720 + col * 42, 140, 44, 0, 12);
    drawPinRow(732 + col * 42, 140, 44, 0, 12);
  }
  drawPinRow(180, 680, 38, 12, 0);
  drawPinRow(180, 694, 38, 12, 0);
  drawPinRow(180, 1020, 32, 12, 0);

  // Scattered solder vias
  for (let i = 0; i < 240; i++) {
    g.fillStyle = rand() > 0.35 ? '#d4b26f' : '#cbd5e1';
    g.beginPath();
    g.arc(40 + rand() * (W - 80), 40 + rand() * (H - 80), 2 + rand() * 1.4, 0, Math.PI * 2);
    g.fill();
  }

  // Correct MSI B550 backside silkscreen
  g.fillStyle = '#cbd5e1';
  g.font = 'bold 22px monospace';
  g.textAlign = 'center';
  g.fillText('MSI B550 GAMING WIFI6E · MS-7C56 VER: 8.2', W / 2, 780);
  g.font = '16px monospace';
  g.fillStyle = '#94a3b8';
  g.fillText('AM4 ATX · CAUTION: STANDOFF KEEP-OUT ZONE · CE  FC  RoHS', W / 2, 1220);

  return { map: toTex(c, { isColor: true }) };
}
