import { box, cyl } from './primitives.js';

/**
 * Generates a crisp top-face keycap texture with optional sub-legend or icon.
 */
function createKeycapTexture(
  label,
  { bg = '#1e222b', fg = '#eef2f7', border = '#2f3644', accent = false, aspect = 1 } = {}
) {
  const ch = 128;
  const cw = Math.max(128, Math.round(ch * aspect));
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const ctx = c.getContext('2d');

  // Outer slight bevel shadow
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cw, ch);

  // Subtle inner dish highlight mimicking concave PBT keycap
  const grad = ctx.createRadialGradient(cw / 2, ch * 0.47, 8, cw / 2, ch / 2, Math.max(cw, ch) * 0.55);
  grad.addColorStop(0, accent ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.06)');
  grad.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cw, ch);

  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, cw - 8, ch - 8);

  if (label) {
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = label.length === 1 ? 54 : label.length <= 3 ? 34 : 28;
    ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(label, cw / 2, ch / 2 + 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Authentic 65% mechanical keyboard layout (widths in standard keycap units `u`).
 */
const ROWS = [
  [
    { l: 'ESC', w: 1, tone: 'accent' },
    { l: '1', w: 1 }, { l: '2', w: 1 }, { l: '3', w: 1 }, { l: '4', w: 1 },
    { l: '5', w: 1 }, { l: '6', w: 1 }, { l: '7', w: 1 }, { l: '8', w: 1 },
    { l: '9', w: 1 }, { l: '0', w: 1 }, { l: '-', w: 1 }, { l: '=', w: 1 },
    { l: '⌫', w: 2, tone: 'mod' },
  ],
  [
    { l: 'TAB', w: 1.5, tone: 'mod' },
    { l: 'Q', w: 1 }, { l: 'W', w: 1 }, { l: 'E', w: 1 }, { l: 'R', w: 1 },
    { l: 'T', w: 1 }, { l: 'Y', w: 1 }, { l: 'U', w: 1 }, { l: 'I', w: 1 },
    { l: 'O', w: 1 }, { l: 'P', w: 1 }, { l: '[', w: 1 }, { l: ']', w: 1 },
    { l: '\\', w: 1.5, tone: 'mod' },
  ],
  [
    { l: 'CAPS', w: 1.75, tone: 'mod' },
    { l: 'A', w: 1 }, { l: 'S', w: 1 }, { l: 'D', w: 1 }, { l: 'F', w: 1 },
    { l: 'G', w: 1 }, { l: 'H', w: 1 }, { l: 'J', w: 1 }, { l: 'K', w: 1 },
    { l: 'L', w: 1 }, { l: ';', w: 1 }, { l: "'", w: 1 },
    { l: 'ENTER', w: 2.25, tone: 'accent' },
  ],
  [
    { l: 'SHIFT', w: 2.25, tone: 'mod' },
    { l: 'Z', w: 1 }, { l: 'X', w: 1 }, { l: 'C', w: 1 }, { l: 'V', w: 1 },
    { l: 'B', w: 1 }, { l: 'N', w: 1 }, { l: 'M', w: 1 }, { l: ',', w: 1 },
    { l: '.', w: 1 }, { l: '/', w: 1 },
    { l: 'SHIFT', w: 1.75, tone: 'mod' },
    { l: '↑', w: 1, tone: 'mod' },
  ],
  [
    { l: 'CTRL', w: 1.25, tone: 'mod' },
    { l: 'WIN', w: 1.25, tone: 'mod' },
    { l: 'ALT', w: 1.25, tone: 'mod' },
    { l: '', w: 6.25, tone: 'space' },
    { l: 'ALT', w: 1, tone: 'mod' },
    { l: 'FN', w: 1, tone: 'mod' },
    { l: '←', w: 1, tone: 'mod' },
    { l: '↓', w: 1, tone: 'mod' },
    { l: '→', w: 1, tone: 'mod' },
  ],
];

/**
 * Builds a realistic angled 65% mechanical keyboard with labeled sculpted keycaps,
 * brushed aluminum bezel, rear flip-out elevation feet, RGB backlight plate, and status LEDs.
 */
export function buildKeyboard({ materials, createRGBMat }) {
  const root = new THREE.Group();

  // Dimensions based on 15u total row width
  const unit = 0.165;
  const gap = 0.016;
  const totalU = 15;
  const innerW = totalU * unit;
  const innerD = ROWS.length * unit;
  const caseW = innerW + 0.18;
  const caseD = innerD + 0.18;
  const caseH = 0.095;
  const tilt = 0.115; // Realistic ~6.6° ergonomic typing angle

  // Rear rubber elevation feet resting flat on the desk surface
  const rearLift = Math.sin(tilt) * caseD;
  [-caseW * 0.4, caseW * 0.4].forEach((fx) => {
    root.add(box(0.24, Math.max(0.05, rearLift + 0.01), 0.1, materials.rubberFoot, fx, (rearLift + 0.01) / 2, -caseD * 0.4, 0.01));
    root.add(box(0.24, 0.025, 0.09, materials.rubberFoot, fx, 0.012, caseD * 0.42, 0.008));
  });

  // Tilted keyboard deck
  const deck = new THREE.Group();
  deck.position.set(0, rearLift * 0.5 + 0.045, 0);
  deck.rotation.x = tilt;
  root.add(deck);

  // Anodized dark aluminum outer frame
  deck.add(box(caseW, caseH, caseD, materials.gun, 0, 0, 0, 0.022));

  // Recessed dark matte switch plate
  deck.add(box(innerW + 0.04, 0.02, innerD + 0.04, materials.matte, 0, caseH / 2 - 0.002, 0));

  // Subtle RGB backlight diffuser strip peeking under the keycaps + front edge bar
  const rgbMat = createRGBMat(0.25);
  deck.add(box(innerW + 0.02, 0.008, innerD + 0.02, rgbMat, 0, caseH / 2 + 0.004, 0));
  deck.add(box(caseW - 0.12, 0.018, 0.025, rgbMat, 0, -0.012, caseD / 2 + 0.004, 0.006));

  // Tiny USB-C connector port on rear edge
  deck.add(box(0.14, 0.042, 0.06, materials.black, -0.35, 0, -caseD / 2 - 0.02, 0.008));

  // Sculpted rows with real OEM-inspired height profile (back rows taller)
  const rowHeights = [0.092, 0.082, 0.072, 0.076, 0.074];
  const matCache = {
    alphaSide: new THREE.MeshStandardMaterial({ color: 0x1e222b, roughness: 0.55 }),
    modSide: new THREE.MeshStandardMaterial({ color: 0x2a3140, roughness: 0.52 }),
    accentSide: new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.42 }),
  };

  ROWS.forEach((row, rIdx) => {
    const kh = rowHeights[rIdx];
    const zCenter = -innerD / 2 + (rIdx + 0.5) * unit;
    let cursorX = -innerW / 2;

    row.forEach((key) => {
      const kw = key.w * unit - gap;
      const kd = unit - gap;
      const xCenter = cursorX + (key.w * unit) / 2;
      cursorX += key.w * unit;

      const isMod = key.tone === 'mod';
      const isAccent = key.tone === 'accent';
      const sideMat = isAccent ? matCache.accentSide : isMod ? matCache.modSide : matCache.alphaSide;
      const bg = isAccent ? '#0e7490' : isMod ? '#2a3140' : '#1e222b';
      const border = isAccent ? '#22d3ee' : isMod ? '#3c465c' : '#323a4a';
      const fg = isAccent ? '#f0fdfa' : '#eef2f7';

      // Rounded keycap body (no harsh Minecraft boxes!)
      const bodyGeo = new THREE.RoundedBoxGeometry(kw, kh, kd, 2, 0.012);
      const body = new THREE.Mesh(bodyGeo, sideMat);
      body.position.set(xCenter, caseH / 2 + kh / 2 + 0.002, zCenter);
      body.castShadow = true;
      body.receiveShadow = true;
      deck.add(body);

      // Labeled top face decal sitting flush on the sculpted keycap
      if (key.l) {
        const tw = kw - 0.016;
        const td = kd - 0.016;
        const tex = createKeycapTexture(key.l, { bg, fg, border, accent: isAccent, aspect: tw / td });
        const top = new THREE.Mesh(
          new THREE.PlaneGeometry(tw, td),
          new THREE.MeshStandardMaterial({ map: tex, roughness: 0.48, metalness: 0.05 })
        );
        top.rotation.x = -Math.PI / 2;
        top.position.set(xCenter, caseH / 2 + kh + 0.0035, zCenter);
        deck.add(top);
      } else {
        // Subtle tactile bar on spacebar
        deck.add(box(kw * 0.28, 0.006, 0.01, materials.alu, xCenter, caseH / 2 + kh + 0.004, zCenter));
      }
    });
  });

  // Subtle metallic status LEDs along top-right bezel
  [0x22c55e, 0x38bdf8].forEach((col, i) => {
    deck.add(
      cyl(
        0.01,
        0.008,
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.8 }),
        caseW / 2 - 0.06,
        caseH / 2 + 0.003,
        -caseD / 2 + 0.14 + i * 0.06,
        'y',
        10
      )
    );
  });

  return root;
}
