import { box, shadowify } from './primitives.js';

/**
 * Exact modular socket positions on the PSU (world space).
 * PSU sits flush against the rear case cutout at (-2.25, 0, 2.05),
 * so its sockets are at x = -1.494, y in {0.25, 0.45}, z in {1.75, 1.95, 2.15, 2.35}.
 */
const PSU_SOCKETS = {
  atx24: [-1.494, 0.25, 1.95],
  cpu8: [-1.494, 0.45, 1.75],
  gpu8: [-1.494, 0.45, 2.35],
};

const CABLE_DEFS = [
  {
    name: '24-pin ATX',
    strands: 8,
    strandRadius: 0.015,
    strandSpacing: 0.032,
    spreadAxis: 'z',
    pts: [
      PSU_SOCKETS.atx24,
      [-1.25, 0.25, 1.95],
      [-0.72, 0.25, 1.85],
      [0.0, 0.25, 1.25],
      [0.12, 0.28, 0.0],
      [0.08, 0.38, -1.05],
      [-0.18, 0.56, -1.48],
      [-0.46, 0.54, -1.525],
      [-0.46, 0.33, -1.525],
    ],
    startPlug: { pos: [-1.44, 0.25, 1.95], size: [0.13, 0.1, 0.22] },
    endPlug: { pos: [-0.46, 0.34, -1.525], size: [0.16, 0.1, 0.52] },
    combPositions: [0.34, 0.62],
  },
  {
    name: 'CPU 8-pin',
    strands: 4,
    strandRadius: 0.014,
    strandSpacing: 0.031,
    spreadAxis: 'x',
    pts: [
      PSU_SOCKETS.cpu8,
      [-1.25, 0.45, 1.75],
      [-1.3, 0.62, 1.35],
      [-2.05, 0.78, 1.25],
      [-2.78, 0.72, 1.05],
      [-2.9, 0.42, 0.35],
      [-2.9, 0.38, -1.15],
      [-2.86, 0.42, -2.05],
      [-2.62, 0.56, -2.4],
      [-2.43, 0.55, -2.425],
      [-2.43, 0.33, -2.425],
    ],
    startPlug: { pos: [-1.44, 0.45, 1.75], size: [0.13, 0.1, 0.16] },
    endPlug: { pos: [-2.43, 0.34, -2.425], size: [0.27, 0.1, 0.13] },
    combPositions: [0.5],
  },
  {
    name: 'GPU power',
    strands: 4,
    strandRadius: 0.0145,
    strandSpacing: 0.033,
    spreadAxis: 'x',
    pts: [
      PSU_SOCKETS.gpu8,
      [-1.25, 0.45, 2.35],
      [-0.82, 0.72, 2.15],
      [-0.65, 1.35, 1.3],
      [-0.78, 1.66, 0.15],
      [-0.95, 1.66, -0.58],
      [-0.95, 1.6, -0.845],
      [-0.95, 1.41, -0.845],
    ],
    startPlug: { pos: [-1.44, 0.45, 2.35], size: [0.13, 0.1, 0.16] },
    endPlug: { pos: [-0.95, 1.42, -0.845], size: [0.27, 0.1, 0.13] },
    combPositions: [0.46, 0.72],
  },
  {
    name: 'F_PANEL (POWER SW)',
    strands: 2,
    strandRadius: 0.011,
    strandSpacing: 0.024,
    spreadAxis: 'x',
    pts: [
      [2.94, 0.92, 2.38],
      [2.72, 0.72, 2.28],
      [2.6, 0.14, 2.02],
      [1.8, 0.085, 1.55],
      [0.25, 0.085, 1.05],
      [-0.95, 0.085, 0.85],
      [-1.38, 0.18, 0.72],
      [-1.38, 0.29, 0.56],
      [-1.38, 0.22, 0.475],
    ],
    startPlug: { pos: [2.95, 0.92, 2.38], size: [0.08, 0.14, 0.08] },
    endPlug: { pos: [-1.38, 0.21, 0.475], size: [0.22, 0.075, 0.075] },
    combPositions: [0.56],
  },
];

function createMoldedPlug(spec, materials, isPsuEnd = false) {
  const g = new THREE.Group();
  const [w, h, d] = spec.size;
  g.position.set(...spec.pos);
  g.add(box(w, h, d, materials.black, 0, 0, 0, 0.012));

  // Retention clip latch tab for authentic connector silhouette
  if (isPsuEnd) {
    g.add(box(w * 0.6, 0.02, d * 0.28, materials.gun, 0.01, h / 2 + 0.008, 0, 0.004));
  } else {
    g.add(box(Math.min(w, d) * 0.42, h * 0.45, 0.02, materials.gun, 0, 0.01, d / 2 + 0.008, 0.004));
  }
  return g;
}

export function buildCables({ materials }) {
  const g = new THREE.Group();
  g.userData.cables = [];

  const strandMatA = new THREE.MeshStandardMaterial({ color: 0x171a21, roughness: 0.78, metalness: 0.08 });
  const strandMatB = new THREE.MeshStandardMaterial({ color: 0x222732, roughness: 0.74, metalness: 0.1 });
  const combMat = new THREE.MeshStandardMaterial({ color: 0x3a414f, roughness: 0.48, metalness: 0.35 });

  CABLE_DEFS.forEach((def) => {
    const basePts = def.pts.map((p) => new THREE.Vector3(...p));
    const baseCurve = new THREE.CatmullRomCurve3(basePts);
    const geos = [];
    const meshes = [];

    // Build parallel multi-strand sleeved wire bundle
    for (let i = 0; i < def.strands; i++) {
      const offset = (i - (def.strands - 1) / 2) * def.strandSpacing;
      const strandPts = basePts.map((p, idx) => {
        const clone = p.clone();
        // Keep strands fanned tightly at plugs and smoothly parallel along the route
        const t = idx / (basePts.length - 1);
        const edgePinch = t === 0 || t === 1 ? 0.78 : 1.0;
        if (def.spreadAxis === 'z') {
          if (idx <= 1) clone.z += offset * 0.55;
          else if (idx >= basePts.length - 2) clone.z += offset * 1.45;
          else clone.z += offset * edgePinch;
        } else {
          // Spread neatly along Z at the PSU socket face, then twist to X at destination plug
          if (idx <= 1) clone.z += offset * 0.85;
          else clone.x += offset * (idx >= basePts.length - 2 ? 1.15 : edgePinch);
        }
        return clone;
      });

      const curve = new THREE.CatmullRomCurve3(strandPts);
      const geo = new THREE.TubeGeometry(curve, 128, def.strandRadius, 8, false);
      geo.setDrawRange(0, 0);
      const mesh = shadowify(new THREE.Mesh(geo, i % 2 === 0 ? strandMatA : strandMatB));
      g.add(mesh);
      geos.push(geo);
      meshes.push(mesh);
    }

    // Molded connector plugs on BOTH ends (PSU + destination)
    const startPlug = createMoldedPlug(def.startPlug, materials, true);
    startPlug.visible = false;
    g.add(startPlug);

    const endPlug = createMoldedPlug(def.endPlug, materials, false);
    endPlug.visible = false;
    g.add(endPlug);

    // Cable combs keeping the sleeved bundle neat
    const combs = [];
    const span = def.strandSpacing * def.strands + 0.03;
    def.combPositions.forEach((u) => {
      const pos = baseCurve.getPointAt(u);
      const tan = baseCurve.getTangentAt(u).normalize();
      const comb = box(
        def.spreadAxis === 'x' ? span : 0.032,
        0.052,
        def.spreadAxis === 'z' ? span : 0.032,
        combMat,
        pos.x,
        pos.y,
        pos.z,
        0.006
      );
      comb.lookAt(pos.clone().add(tan));
      comb.visible = false;
      g.add(comb);
      combs.push({ mesh: comb, u });
    });

    g.userData.cables.push({
      name: def.name,
      geos,
      meshes,
      startPlug,
      endPlug,
      combs,
      start: new THREE.Vector3(...def.startPlug.pos),
      end: new THREE.Vector3(...def.endPlug.pos),
    });
  });

  g.userData.setTheme = ({ colorA, colorB, comb }) => {
    strandMatA.color.setHex(colorA);
    strandMatB.color.setHex(colorB);
    combMat.color.setHex(comb);
  };

  return g;
}
