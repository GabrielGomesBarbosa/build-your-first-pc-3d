/**
 * Procedural PBR texture generators (Albedo, Bump, Roughness) using HTML5 Canvas.
 * Keeps the app zero-dependency while achieving realistic hardware surfaces.
 */

function mulberry32(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

function toTexture(canvas, { srgb = true, repeat = [1, 1], anisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = anisotropy;
  if (srgb) tex.encoding = THREE.sRGBEncoding;
  if (repeat[0] !== 1 || repeat[1] !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  return tex;
}

/**
 * Generates realistic motherboard / GPU PCB textures with routed traces,
 * solder pads, SMD components, and silkscreen markings.
 */
export function createPCBTextures({
  w = 1024,
  h = 1280,
  baseColor = '#11161f',
  traceColor = '#1f2b3d',
  copperColor = '#3f526e',
  silkColor = '#cbd5e1',
  seed = 11,
  variant = 'mb',
} = {}) {
  const rand = mulberry32(seed);
  const col = makeCanvas(w, h);
  const bmp = makeCanvas(w, h);
  const rgh = makeCanvas(w, h);

  // Base fill
  col.ctx.fillStyle = baseColor;
  col.ctx.fillRect(0, 0, w, h);
  bmp.ctx.fillStyle = '#404040';
  bmp.ctx.fillRect(0, 0, w, h);
  rgh.ctx.fillStyle = '#b8b8b8'; // Matte solder mask base
  rgh.ctx.fillRect(0, 0, w, h);

  // Subtle fiberglass weave pattern
  col.ctx.strokeStyle = 'rgba(255,255,255,0.018)';
  col.ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 8) {
    col.ctx.beginPath();
    col.ctx.moveTo(x, 0);
    col.ctx.lineTo(x, h);
    col.ctx.stroke();
  }
  for (let y = 0; y < h; y += 8) {
    col.ctx.beginPath();
    col.ctx.moveTo(0, y);
    col.ctx.lineTo(w, y);
    col.ctx.stroke();
  }

  // Routed bus traces (45-degree PCB style)
  const drawTraceBundle = (x0, y0, count, gap, len, vertical = true, color = traceColor) => {
    for (let i = 0; i < count; i++) {
      const ox = vertical ? x0 + i * gap : x0;
      const oy = vertical ? y0 : y0 + i * gap;
      const bend = (i - count / 2) * (gap * 0.65);

      const drawPath = (ctx, stroke, lw) => {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        if (vertical) {
          ctx.lineTo(ox, oy + len * 0.45);
          ctx.lineTo(ox + bend, oy + len * 0.62);
          ctx.lineTo(ox + bend, oy + len);
        } else {
          ctx.lineTo(ox + len * 0.45, oy);
          ctx.lineTo(ox + len * 0.62, oy + bend);
          ctx.lineTo(ox + len, oy + bend);
        }
        ctx.stroke();
      };

      drawPath(col.ctx, color, 2.2);
      drawPath(bmp.ctx, '#7a7a7a', 2.6);
      drawPath(rgh.ctx, '#7c7c7c', 2.6);
    }
  };

  if (variant === 'mb') {
    drawTraceBundle(w * 0.34, h * 0.34, 14, 6, h * 0.24, true, '#25354c');
    drawTraceBundle(w * 0.56, h * 0.14, 12, 5, h * 0.34, true, '#24344b');
    drawTraceBundle(w * 0.18, h * 0.56, 16, 6, w * 0.42, false, '#233248');
    drawTraceBundle(w * 0.22, h * 0.72, 10, 6, w * 0.35, false, '#2a3c54');
    // Accent diagonal graphic stripe on motherboard
    col.ctx.strokeStyle = 'rgba(0, 229, 255, 0.10)';
    col.ctx.lineWidth = 3;
    col.ctx.beginPath();
    col.ctx.moveTo(w * 0.05, h * 0.9);
    col.ctx.lineTo(w * 0.42, h * 0.55);
    col.ctx.lineTo(w * 0.92, h * 0.55);
    col.ctx.stroke();
  }

  // Random secondary copper traces
  for (let i = 0; i < 180; i++) {
    const horiz = rand() < 0.5;
    const x = rand() * w;
    const y = rand() * h;
    const len = 30 + rand() * 140;
    const dx = horiz ? len : (rand() < 0.5 ? 18 : -18);
    const dy = horiz ? (rand() < 0.5 ? 18 : -18) : len;

    const c = rand() < 0.25 ? copperColor : traceColor;
    [
      [col.ctx, c, 1.5],
      [bmp.ctx, '#686868', 1.8],
      [rgh.ctx, '#888888', 1.8],
    ].forEach(([ctx, stroke, lw]) => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dx * 0.6, y + dy * 0.6);
      ctx.lineTo(x + dx, y + dy);
      ctx.stroke();
    });
  }

  // Tiny vias (gold/copper rings)
  for (let i = 0; i < 420; i++) {
    const x = 16 + rand() * (w - 32);
    const y = 16 + rand() * (h - 32);
    col.ctx.fillStyle = '#9b834d';
    col.ctx.beginPath();
    col.ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    col.ctx.fill();
    col.ctx.fillStyle = '#0a0c10';
    col.ctx.beginPath();
    col.ctx.arc(x, y, 1.0, 0, Math.PI * 2);
    col.ctx.fill();

    rgh.ctx.fillStyle = '#383838';
    rgh.ctx.beginPath();
    rgh.ctx.arc(x, y, 2.4, 0, Math.PI * 2);
    rgh.ctx.fill();
  }

  // SMD resistors & capacitors (tiny two-pad chips)
  for (let i = 0; i < 520; i++) {
    const x = 24 + rand() * (w - 48);
    const y = 24 + rand() * (h - 48);
    const horiz = rand() < 0.5;
    const rw = horiz ? 9 : 4;
    const rh = horiz ? 4 : 9;
    const isCap = rand() < 0.45;

    // Solder pads
    col.ctx.fillStyle = '#c4cbd4';
    col.ctx.fillRect(x - 1, y - 1, rw + 2, rh + 2);
    col.ctx.fillStyle = isCap ? '#8a6842' : '#1b1f26';
    col.ctx.fillRect(
      horiz ? x + 2 : x,
      horiz ? y : y + 2,
      horiz ? rw - 4 : rw,
      horiz ? rh : rh - 4
    );

    bmp.ctx.fillStyle = '#d4d4d4';
    bmp.ctx.fillRect(x - 1, y - 1, rw + 2, rh + 2);
    rgh.ctx.fillStyle = '#2d2d2d';
    rgh.ctx.fillRect(x - 1, y - 1, rw + 2, rh + 2);
  }

  // Silkscreen markings for motherboard realism
  if (variant === 'mb') {
    col.ctx.fillStyle = silkColor;
    col.ctx.globalAlpha = 0.85;
    const labels = [
      ['ARCADE B760 PRO', w * 0.44, h * 0.61, 24, true],
      ['PCIEX16_G5', w * 0.14, h * 0.51, 13, true],
      ['M.2_1 NVMe GEN4', w * 0.36, h * 0.665, 12, true],
      ['DIMM_A1  A2  B1  B2', w * 0.69, h * 0.085, 12, true],
      ['DDR5 BOOST · 6400+ OC', w * 0.69, h * 0.46, 11, false],
      ['ATX_PWR 24PIN', w * 0.84, h * 0.34, 11, false],
      ['CPU_FAN  AIO_PUMP', w * 0.44, h * 0.04, 11, false],
      ['SATA 6Gb/s', w * 0.83, h * 0.69, 11, false],
      ['HD_AUDIO   SYS_FAN   USB3', w * 0.15, h * 0.96, 11, false],
      ['CE  FC  RoHS  REV 1.04', w * 0.64, h * 0.955, 11, false],
    ];
    labels.forEach(([text, x, y, size, bold]) => {
      col.ctx.font = `${bold ? '700' : '500'} ${size}px monospace`;
      col.ctx.fillText(text, x, y);
    });
    col.ctx.globalAlpha = 1;

    // Standoff ground pads
    [
      [0.05, 0.04], [0.5, 0.04], [0.95, 0.04],
      [0.05, 0.53], [0.64, 0.47], [0.95, 0.53],
      [0.05, 0.96], [0.5, 0.96], [0.95, 0.96],
    ].forEach(([px, py]) => {
      const cx = px * w;
      const cy = py * h;
      col.ctx.strokeStyle = '#d4b46a';
      col.ctx.lineWidth = 6;
      col.ctx.beginPath();
      col.ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      col.ctx.stroke();
      col.ctx.fillStyle = '#07090d';
      col.ctx.beginPath();
      col.ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      col.ctx.fill();
      rgh.ctx.fillStyle = '#252525';
      rgh.ctx.beginPath();
      rgh.ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      rgh.ctx.fill();
    });
  }

  return {
    map: toTexture(col.canvas, { srgb: true }),
    bumpMap: toTexture(bmp.canvas, { srgb: false }),
    roughnessMap: toTexture(rgh.canvas, { srgb: false }),
  };
}

/**
 * Generates realistic motherboard BACKSIDE PCB textures:
 * dense pin-header solder dot rows, rear copper routing, CPU socket keep-out area, and markings.
 */
export function createMotherboardBackTextures({
  w = 1024,
  h = 1280,
  baseColor = '#0f141c',
  traceColor = '#1e2c40',
  seed = 77,
} = {}) {
  const rand = mulberry32(seed);
  const col = makeCanvas(w, h);
  const bmp = makeCanvas(w, h);
  const rgh = makeCanvas(w, h);

  col.ctx.fillStyle = baseColor;
  col.ctx.fillRect(0, 0, w, h);
  bmp.ctx.fillStyle = '#404040';
  bmp.ctx.fillRect(0, 0, w, h);
  rgh.ctx.fillStyle = '#b4b4b4';
  rgh.ctx.fillRect(0, 0, w, h);

  // Subtle fiberglass cross-hatch
  col.ctx.strokeStyle = 'rgba(255,255,255,0.015)';
  col.ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 10) {
    col.ctx.beginPath();
    col.ctx.moveTo(x, 0);
    col.ctx.lineTo(x, h);
    col.ctx.stroke();
  }

  // Sweeping rear differential routing traces
  for (let i = 0; i < 190; i++) {
    const horiz = rand() < 0.45;
    const x = rand() * w;
    const y = rand() * h;
    const len = 60 + rand() * 200;
    const dx = horiz ? len : (rand() < 0.5 ? 24 : -24);
    const dy = horiz ? (rand() < 0.5 ? 24 : -24) : len;
    col.ctx.strokeStyle = traceColor;
    col.ctx.lineWidth = 1.8;
    col.ctx.beginPath();
    col.ctx.moveTo(x, y);
    col.ctx.lineTo(x + dx * 0.65, y + dy * 0.65);
    col.ctx.lineTo(x + dx, y + dy);
    col.ctx.stroke();

    bmp.ctx.strokeStyle = '#6c6c6c';
    bmp.ctx.lineWidth = 2;
    bmp.ctx.beginPath();
    bmp.ctx.moveTo(x, y);
    bmp.ctx.lineTo(x + dx, y + dy);
    bmp.ctx.stroke();
  }

  // Solder pin rows behind RAM DIMM slots
  [0.71, 0.76, 0.81, 0.86].forEach((px) => {
    for (let i = 0; i < 42; i++) {
      const py = 0.08 + i * 0.0095;
      [px - 0.008, px + 0.008].forEach((sx) => {
        col.ctx.fillStyle = '#c8d0dc';
        col.ctx.beginPath();
        col.ctx.arc(sx * w, py * h, 2.4, 0, Math.PI * 2);
        col.ctx.fill();
        bmp.ctx.fillStyle = '#dcdcdc';
        bmp.ctx.beginPath();
        bmp.ctx.arc(sx * w, py * h, 2.8, 0, Math.PI * 2);
        bmp.ctx.fill();
        rgh.ctx.fillStyle = '#262626';
        rgh.ctx.beginPath();
        rgh.ctx.arc(sx * w, py * h, 2.8, 0, Math.PI * 2);
        rgh.ctx.fill();
      });
    }
  });

  // Solder pin rows behind PCIe x16 and secondary slots
  [0.515, 0.71, 0.81].forEach((py, idx) => {
    const startX = idx === 0 ? 0.14 : 0.16;
    const endX = idx === 0 ? 0.72 : 0.58;
    for (let x = startX; x <= endX; x += 0.012) {
      [py - 0.006, py + 0.006].forEach((sy) => {
        col.ctx.fillStyle = '#cbd5e1';
        col.ctx.beginPath();
        col.ctx.arc(x * w, sy * h, 2.5, 0, Math.PI * 2);
        col.ctx.fill();
        rgh.ctx.fillStyle = '#242424';
        rgh.ctx.beginPath();
        rgh.ctx.arc(x * w, sy * h, 3, 0, Math.PI * 2);
        rgh.ctx.fill();
      });
    }
  });

  // Solder joints behind rear I/O ports & 24-pin ATX header
  for (let i = 0; i < 12; i++) {
    [0.93, 0.96].forEach((sx) => {
      const sy = 0.24 + i * 0.014;
      col.ctx.fillStyle = '#cbd5e1';
      col.ctx.beginPath();
      col.ctx.arc(sx * w, sy * h, 4.2, 0, Math.PI * 2);
      col.ctx.fill();
    });
  }

  // Tiny rear SMD decoupling capacitors & vias
  for (let i = 0; i < 340; i++) {
    const x = 28 + rand() * (w - 56);
    const y = 28 + rand() * (h - 56);
    col.ctx.fillStyle = rand() < 0.5 ? '#b49456' : '#cbd5e1';
    col.ctx.fillRect(x, y, 4, 4);
    rgh.ctx.fillStyle = '#303030';
    rgh.ctx.fillRect(x, y, 4, 4);
  }

  // CPU backplate silkscreen keep-out box
  col.ctx.strokeStyle = 'rgba(203,213,225,0.45)';
  col.ctx.setLineDash([12, 8]);
  col.ctx.lineWidth = 3;
  col.ctx.strokeRect(w * 0.38, h * 0.14, w * 0.28, h * 0.22);
  col.ctx.setLineDash([]);

  // Rear stencil text & certifications
  col.ctx.fillStyle = 'rgba(203,213,225,0.72)';
  col.ctx.font = '700 22px monospace';
  col.ctx.fillText('ARCADE B760 SERIES · PCB REV 1.04', w * 0.18, h * 0.61);
  col.ctx.font = '500 16px monospace';
  col.ctx.fillText('CAUTION: STANDOFF KEEP-OUT ZONE  ·  CE  FC  RoHS', w * 0.18, h * 0.92);

  // Standoff ground rings mirrored on backside
  [
    [0.05, 0.04], [0.5, 0.04], [0.95, 0.04],
    [0.05, 0.53], [0.64, 0.47], [0.95, 0.53],
    [0.05, 0.96], [0.5, 0.96], [0.95, 0.96],
  ].forEach(([px, py]) => {
    col.ctx.strokeStyle = '#d4b46a';
    col.ctx.lineWidth = 6;
    col.ctx.beginPath();
    col.ctx.arc(px * w, py * h, 18, 0, Math.PI * 2);
    col.ctx.stroke();
    col.ctx.fillStyle = '#07090d';
    col.ctx.beginPath();
    col.ctx.arc(px * w, py * h, 10, 0, Math.PI * 2);
    col.ctx.fill();
  });

  return {
    map: toTexture(col.canvas, { srgb: true }),
    bumpMap: toTexture(bmp.canvas, { srgb: false }),
    roughnessMap: toTexture(rgh.canvas, { srgb: false }),
  };
}

/**
 * Generates realistic LGA1700 CPU underside PBR textures:
 * dense flat golden contact pads (Land Grid Array), central SMD decoupling capacitor array,
 * and mirrored orientation triangle.
 */
export function createCPUUndersideTextures({ size = 512, substrateHex = '#2a6640', seed = 55 } = {}) {
  const rand = mulberry32(seed);
  const col = makeCanvas(size, size);
  const bmp = makeCanvas(size, size);
  const rgh = makeCanvas(size, size);

  // Substrate border base
  col.ctx.fillStyle = substrateHex;
  col.ctx.fillRect(0, 0, size, size);
  bmp.ctx.fillStyle = '#404040';
  bmp.ctx.fillRect(0, 0, size, size);
  rgh.ctx.fillStyle = '#c8c8c8'; // Matte PCB substrate
  rgh.ctx.fillRect(0, 0, size, size);

  // Subtle inner gold-tinted solder mask keep-out border
  const margin = 34;
  col.ctx.strokeStyle = 'rgba(218, 178, 76, 0.55)';
  col.ctx.lineWidth = 4;
  col.ctx.strokeRect(margin - 8, margin - 8, size - (margin - 8) * 2, size - (margin - 8) * 2);

  // Dense LGA golden contact pad grid leaving a central rectangular cutout for SMD caps
  const step = 13;
  const cx = size / 2;
  const cy = size / 2;
  const cutW = 112;
  const cutH = 148;

  for (let y = margin; y < size - margin; y += step) {
    for (let x = margin; x < size - margin; x += step) {
      // Skip central capacitor cavity
      if (Math.abs(x - cx) < cutW / 2 && Math.abs(y - cy) < cutH / 2) continue;

      // Slight chamfered gold pad
      const shade = Math.round((rand() - 0.5) * 18);
      col.ctx.fillStyle = `rgb(${222 + shade}, ${178 + shade}, ${68 + Math.round(shade * 0.5)})`;
      col.ctx.beginPath();
      col.ctx.arc(x, y, 4.1, 0, Math.PI * 2);
      col.ctx.fill();

      bmp.ctx.fillStyle = '#c8c8c8';
      bmp.ctx.beginPath();
      bmp.ctx.arc(x, y, 4.3, 0, Math.PI * 2);
      bmp.ctx.fill();

      rgh.ctx.fillStyle = '#282828'; // Shiny gold contact pad
      rgh.ctx.beginPath();
      rgh.ctx.arc(x, y, 4.3, 0, Math.PI * 2);
      rgh.ctx.fill();
    }
  }

  // Central cavity with SMD decoupling capacitors (authentic Core i7/i9 look)
  col.ctx.fillStyle = 'rgba(10, 14, 18, 0.35)';
  col.ctx.fillRect(cx - cutW / 2 + 4, cy - cutH / 2 + 4, cutW - 8, cutH - 8);

  for (let y = cy - cutH / 2 + 16; y < cy + cutH / 2 - 12; y += 18) {
    for (let x = cx - cutW / 2 + 16; x < cx + cutW / 2 - 12; x += 24) {
      // Silver solder ends
      col.ctx.fillStyle = '#cbd5e1';
      col.ctx.fillRect(x - 1, y, 16, 8);
      // Warm ceramic capacitor body
      col.ctx.fillStyle = '#9f7546';
      col.ctx.fillRect(x + 3, y + 1, 8, 6);

      bmp.ctx.fillStyle = '#e8e8e8';
      bmp.ctx.fillRect(x - 1, y, 16, 8);
      rgh.ctx.fillStyle = '#383838';
      rgh.ctx.fillRect(x - 1, y, 16, 8);
    }
  }

  // Mirrored gold orientation triangle (pin 1 indicator)
  col.ctx.fillStyle = '#e5bc4f';
  col.ctx.beginPath();
  col.ctx.moveTo(14, 14);
  col.ctx.lineTo(44, 14);
  col.ctx.lineTo(14, 44);
  col.ctx.closePath();
  col.ctx.fill();

  return {
    map: toTexture(col.canvas, { srgb: true }),
    bumpMap: toTexture(bmp.canvas, { srgb: false }),
    roughnessMap: toTexture(rgh.canvas, { srgb: false }),
  };
}

/**
 * Generates brushed metal textures (albedo, bump, roughness).
 */
export function createBrushedMetalTextures({
  w = 512,
  h = 512,
  baseHex = '#a8b0bc',
  contrast = 18,
  seed = 3,
} = {}) {
  const rand = mulberry32(seed);
  const col = makeCanvas(w, h);
  const bmp = makeCanvas(w, h);
  const rgh = makeCanvas(w, h);

  const base = new THREE.Color(baseHex);
  const br = Math.round(base.r * 255);
  const bg = Math.round(base.g * 255);
  const bb = Math.round(base.b * 255);

  col.ctx.fillStyle = `rgb(${br},${bg},${bb})`;
  col.ctx.fillRect(0, 0, w, h);
  bmp.ctx.fillStyle = '#808080';
  bmp.ctx.fillRect(0, 0, w, h);
  rgh.ctx.fillStyle = '#585858';
  rgh.ctx.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y++) {
    const delta = (rand() - 0.5) * contrast;
    const r = Math.max(0, Math.min(255, Math.round(br + delta)));
    const g = Math.max(0, Math.min(255, Math.round(bg + delta)));
    const b = Math.max(0, Math.min(255, Math.round(bb + delta)));
    col.ctx.fillStyle = `rgba(${r},${g},${b},0.65)`;
    col.ctx.fillRect(0, y, w, 1);

    const bv = Math.max(0, Math.min(255, Math.round(128 + delta * 2.5)));
    bmp.ctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bmp.ctx.fillRect(0, y, w, 1);

    const rv = Math.max(25, Math.min(180, Math.round(90 - delta * 2)));
    rgh.ctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rgh.ctx.fillRect(0, y, w, 1);
  }

  return {
    map: toTexture(col.canvas, { srgb: true }),
    bumpMap: toTexture(bmp.canvas, { srgb: false }),
    roughnessMap: toTexture(rgh.canvas, { srgb: false }),
  };
}

/**
 * Fine micro-grain powder-coated steel / matte plastic texture.
 */
export function createPowderCoatTextures({ w = 256, h = 256, baseHex = '#232832', seed = 21 } = {}) {
  const rand = mulberry32(seed);
  const col = makeCanvas(w, h);
  const bmp = makeCanvas(w, h);

  const c = new THREE.Color(baseHex);
  const cr = Math.round(c.r * 255);
  const cg = Math.round(c.g * 255);
  const cb = Math.round(c.b * 255);

  const ci = col.ctx.createImageData(w, h);
  const bi = bmp.ctx.createImageData(w, h);

  for (let i = 0; i < w * h * 4; i += 4) {
    const n = (rand() - 0.5) * 14;
    ci.data[i] = Math.max(0, Math.min(255, cr + n));
    ci.data[i + 1] = Math.max(0, Math.min(255, cg + n));
    ci.data[i + 2] = Math.max(0, Math.min(255, cb + n));
    ci.data[i + 3] = 255;

    const bv = Math.max(0, Math.min(255, 128 + n * 4));
    bi.data[i] = bi.data[i + 1] = bi.data[i + 2] = bv;
    bi.data[i + 3] = 255;
  }

  col.ctx.putImageData(ci, 0, 0);
  bmp.ctx.putImageData(bi, 0, 0);

  return {
    map: toTexture(col.canvas, { srgb: true, repeat: [3, 3] }),
    bumpMap: toTexture(bmp.canvas, { srgb: false, repeat: [3, 3] }),
  };
}

/**
 * Warm oak wooden workbench desk texture.
 */
export function createWoodTextures({ w = 1024, h = 1024, seed = 42 } = {}) {
  const rand = mulberry32(seed);
  const col = makeCanvas(w, h);
  const bmp = makeCanvas(w, h);
  const rgh = makeCanvas(w, h);

  col.ctx.fillStyle = '#9c7853';
  col.ctx.fillRect(0, 0, w, h);
  bmp.ctx.fillStyle = '#808080';
  bmp.ctx.fillRect(0, 0, w, h);
  rgh.ctx.fillStyle = '#b4b4b4';
  rgh.ctx.fillRect(0, 0, w, h);

  // Wood plank bands
  const planks = 6;
  const ph = h / planks;
  for (let p = 0; p < planks; p++) {
    const shade = (rand() - 0.5) * 20;
    const r = Math.round(156 + shade);
    const g = Math.round(120 + shade * 0.8);
    const b = Math.round(82 + shade * 0.6);
    col.ctx.fillStyle = `rgb(${r},${g},${b})`;
    col.ctx.fillRect(0, p * ph, w, ph);

    // Organic grain fibers
    for (let i = 0; i < 65; i++) {
      const yBase = p * ph + rand() * ph;
      const amp = 1.5 + rand() * 5;
      const freq = 0.004 + rand() * 0.012;
      const phase = rand() * Math.PI * 2;
      const dark = rand() < 0.72;
      col.ctx.strokeStyle = dark ? 'rgba(65, 42, 22, 0.14)' : 'rgba(218, 186, 146, 0.11)';
      col.ctx.lineWidth = 1 + rand() * 2.2;
      col.ctx.beginPath();
      bmp.ctx.strokeStyle = dark ? 'rgba(95,95,95,0.25)' : 'rgba(160,160,160,0.2)';
      bmp.ctx.lineWidth = col.ctx.lineWidth;
      bmp.ctx.beginPath();
      for (let x = 0; x <= w; x += 24) {
        const y = yBase + Math.sin(x * freq + phase) * amp;
        if (x === 0) {
          col.ctx.moveTo(x, y);
          bmp.ctx.moveTo(x, y);
        } else {
          col.ctx.lineTo(x, y);
          bmp.ctx.lineTo(x, y);
        }
      }
      col.ctx.stroke();
      bmp.ctx.stroke();
    }

    // Plank seam
    col.ctx.fillStyle = 'rgba(42, 26, 12, 0.35)';
    col.ctx.fillRect(0, p * ph, w, 2);
    bmp.ctx.fillStyle = '#303030';
    bmp.ctx.fillRect(0, p * ph, w, 3);
  }

  return {
    map: toTexture(col.canvas, { srgb: true }),
    bumpMap: toTexture(bmp.canvas, { srgb: false }),
    roughnessMap: toTexture(rgh.canvas, { srgb: false }),
  };
}

/**
 * Green anti-static workshop cutting mat inspired by PC Building Simulator 2.
 */
export function createCuttingMatTextures({ w = 1280, h = 896 } = {}) {
  const col = makeCanvas(w, h);
  const bmp = makeCanvas(w, h);
  const ctx = col.ctx;

  // Deep teal-green anti-static rubber
  ctx.fillStyle = '#1f5e4c';
  ctx.fillRect(0, 0, w, h);

  // Subtle circuit accent graphics
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w * 0.08, h * 0.85);
  ctx.lineTo(w * 0.22, h * 0.7);
  ctx.lineTo(w * 0.22, h * 0.55);
  ctx.moveTo(w * 0.92, h * 0.16);
  ctx.lineTo(w * 0.76, h * 0.32);
  ctx.lineTo(w * 0.62, h * 0.32);
  ctx.stroke();

  // Outer border
  const pad = 42;
  ctx.strokeStyle = 'rgba(235, 250, 245, 0.78)';
  ctx.lineWidth = 4;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

  // Fine grid
  const step = 48;
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(235, 250, 245, 0.18)';
  for (let x = pad; x <= w - pad; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, pad);
    ctx.lineTo(x, h - pad);
    ctx.stroke();
  }
  for (let y = pad; y <= h - pad; y += step) {
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(w - pad, y);
    ctx.stroke();
  }

  // Ruler numbers along top/bottom
  ctx.fillStyle = 'rgba(235, 250, 245, 0.7)';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let i = 1; i * step < w - pad * 2; i += 2) {
    ctx.fillText(String(i * 2), pad + i * step, pad - 12);
    ctx.fillText(String(i * 2), pad + i * step, h - pad + 26);
  }

  // Rubber matte bump noise
  const rand = mulberry32(99);
  bmp.ctx.fillStyle = '#808080';
  bmp.ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 6000; i++) {
    const v = Math.round(110 + rand() * 36);
    bmp.ctx.fillStyle = `rgb(${v},${v},${v})`;
    bmp.ctx.fillRect(rand() * w, rand() * h, 2, 2);
  }

  return {
    map: toTexture(col.canvas, { srgb: true }),
    bumpMap: toTexture(bmp.canvas, { srgb: false }),
  };
}

/**
 * Perforated honeycomb / mesh vent texture with alpha channel.
 */
export function createVentMeshTexture({ size = 256, repeat = [6, 3] } = {}) {
  const { canvas, ctx } = makeCanvas(size, size);
  ctx.fillStyle = '#1b1f26';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#07090d';
  const step = 32;
  for (let y = 0; y < size + step; y += step) {
    for (let x = 0; x < size + step; x += step) {
      const ox = (Math.floor(y / step) % 2) * (step / 2);
      ctx.beginPath();
      ctx.arc(x + ox, y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return toTexture(canvas, { srgb: true, repeat });
}

/**
 * Crisp 2D label/sticker texture helper.
 */
export function createLabelTexture(lines, options = {}) {
  const {
    bg = '#111419',
    fg = '#f1f5f9',
    w = 512,
    h = 256,
    size = 72,
    accent = null,
    border = null,
  } = options;
  const { canvas, ctx } = makeCanvas(w, h);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = Math.max(4, h * 0.03);
    ctx.strokeRect(4, 4, w - 8, h - 8);
  }
  if (accent) {
    ctx.fillStyle = accent;
    ctx.fillRect(0, h - h * 0.09, w, h * 0.09);
  }

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const list = Array.isArray(lines) ? lines : [lines];
  const sizes = list.map((_, i) => (i === 0 ? size : size * 0.44));
  const total = sizes.reduce((a, b) => a + b * 1.18, 0);
  let y = h / 2 - total / 2;

  list.forEach((text, i) => {
    ctx.font = `${i === 0 ? '700 ' : '500 '}${sizes[i]}px system-ui, sans-serif`;
    y += sizes[i] * 0.59;
    ctx.fillText(text, w / 2, y);
    y += sizes[i] * 0.59;
  });

  return toTexture(canvas, { srgb: true });
}

/**
 * Realistic multi-column PSU specification sticker texture.
 */
export function createPSULabelTexture({
  watts = '750W',
  model = 'SUPERNOVA 750G',
  badge = 'GOLD',
  accent = '#d9a93a',
  textAccent = '#f5d27a',
  amps12v = '62.5A',
  certText = 'CE   FC   RoHS   80 PLUS GOLD CERTIFIED   FULLY MODULAR',
} = {}) {
  const { canvas, ctx } = makeCanvas(1024, 460);
  ctx.fillStyle = '#12151a';
  ctx.fillRect(0, 0, 1024, 460);

  // Accent border
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 996, 432);

  // Left brand header
  ctx.fillStyle = textAccent;
  ctx.font = '800 92px system-ui, sans-serif';
  ctx.fillText(watts, 46, 130);

  ctx.fillStyle = '#e5e7eb';
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText(model, 48, 178);

  // 80+ rating badge
  ctx.fillStyle = accent;
  ctx.fillRect(800, 44, 180, 128);
  ctx.fillStyle = '#111';
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('80+', 890, 100);
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(badge, 890, 146);

  // Voltage rail table
  ctx.textAlign = 'left';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.strokeRect(46, 224, 934, 146);

  const cols = ['DC OUTPUT', '+3.3V', '+5V', '+12V', '-12V', '+5VSB'];
  const amps = ['MAX CURRENT', '20A', '20A', amps12v, '0.3A', '3.0A'];
  const powers = ['MAX POWER', '120W', '120W', watts, '3.6W', '15W'];
  const xs = [64, 290, 420, 560, 720, 845];

  ctx.font = '700 22px monospace';
  ctx.fillStyle = textAccent;
  cols.forEach((t, i) => ctx.fillText(t, xs[i], 266));

  ctx.font = '500 22px monospace';
  ctx.fillStyle = '#cbd5e1';
  amps.forEach((t, i) => ctx.fillText(t, xs[i], 312));
  powers.forEach((t, i) => ctx.fillText(t, xs[i], 352));

  // Certification footer
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText(certText, 48, 416);

  return toTexture(canvas, { srgb: true });
}

/**
 * Soft radial glow sprite texture for realistic RGB fan halos.
 */
export function createGlowSpriteTexture() {
  const { canvas, ctx } = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return toTexture(canvas, { srgb: true });
}

/**
 * Realistic segmented gold edge-connector fingers + keying notch + SMD capacitor row
 * for the bottom strip of RAM modules (matches real DDR4/DDR5 reference photos).
 */
export function createRAMContactTexture() {
  const w = 1024;
  const h = 128;
  const { canvas, ctx } = makeCanvas(w, h);

  // Dark matte black PCB edge
  ctx.fillStyle = '#0e1318';
  ctx.fillRect(0, 0, w, h);

  // Asymmetric keying notch position (around 54% width like DDR4/DDR5)
  const notchX = Math.floor(w * 0.54);
  const notchW = 28;

  // Individual segmented gold contact fingers
  const fingerW = 5.4;
  const gap = 3.2;
  for (let x = 22; x < w - 22; x += fingerW + gap) {
    if (x > notchX - 6 && x < notchX + notchW + 2) continue;
    const grad = ctx.createLinearGradient(0, h * 0.42, 0, h - 4);
    grad.addColorStop(0, '#a37c2a');
    grad.addColorStop(0.28, '#e8c468');
    grad.addColorStop(0.75, '#cfa03c');
    grad.addColorStop(1, '#8c6920');
    ctx.fillStyle = grad;
    ctx.fillRect(x, h * 0.42, fingerW, h * 0.54);
  }

  // Hollow dark notch cutout silhouette
  ctx.fillStyle = '#030406';
  ctx.fillRect(notchX, h * 0.36, notchW, h * 0.64);

  // Tiny row of silver/ceramic SMD capacitors directly above the gold fingers
  for (let x = 36; x < w - 36; x += 26) {
    if (x > notchX - 18 && x < notchX + notchW + 18) continue;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x, h * 0.14, 12, 10);
    ctx.fillStyle = '#7c6548';
    ctx.fillRect(x + 3, h * 0.14, 6, 10);
  }

  // Side alignment mounting holes
  ctx.fillStyle = '#05070a';
  ctx.beginPath();
  ctx.arc(12, h * 0.68, 6, 0, Math.PI * 2);
  ctx.arc(w - 12, h * 0.68, 6, 0, Math.PI * 2);
  ctx.fill();

  return toTexture(canvas, { srgb: true });
}

/**
 * Clean white RAM spec sticker inspired by classic bare black DIMM modules
 * (infinity emblem, spec text, QR code, barcode, CE & recycling marks).
 */
export function createBareRAMStickerTexture() {
  const w = 512;
  const h = 148;
  const { canvas, ctx } = makeCanvas(w, h);

  // White rounded label paper
  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(0, 0, w, h);

  // Left infinity emblem + brand
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.ellipse(54, 52, 16, 11, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(82, 52, 16, 11, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('INFINITY MEMORY', 68, 86);

  // Center specs & serial number
  ctx.textAlign = 'left';
  ctx.font = '700 16px monospace';
  ctx.fillText('DDR4-3200 8GB 1Rx8', 142, 46);
  ctx.font = '600 15px monospace';
  ctx.fillText('Z471C4P33816-1022', 142, 70);

  // Barcode stripes
  let bx = 142;
  const pattern = [3, 2, 1, 3, 2, 4, 1, 2, 3, 1, 2, 3, 4, 1, 2, 2, 3, 1, 2, 3, 1, 4, 2, 1, 3, 2, 1, 2, 3, 2];
  pattern.forEach((pw, i) => {
    ctx.fillStyle = i % 2 === 0 ? '#0f172a' : '#eef2f6';
    ctx.fillRect(bx, 82, pw * 2.1, 44);
    bx += pw * 2.1;
  });

  // Mini QR matrix
  const qx = 342;
  const qy = 26;
  ctx.fillStyle = '#0f172a';
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if ((r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3) || ((r * 7 + c * 13) % 3 === 0)) {
        ctx.fillRect(qx + c * 5, qy + r * 5, 4, 4);
      }
    }
  }

  // CE mark
  ctx.font = '700 38px sans-serif';
  ctx.fillText('CE', 402, 78);
  // Small crossed recycling box icon
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(462, 44, 28, 36);
  ctx.beginPath();
  ctx.moveTo(458, 40); ctx.lineTo(494, 84);
  ctx.moveTo(494, 40); ctx.lineTo(458, 84);
  ctx.stroke();

  return toTexture(canvas, { srgb: true });
}
