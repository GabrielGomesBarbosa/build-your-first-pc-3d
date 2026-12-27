import { box, shadowify } from './primitives.js';

const CABLE_DEFS = [
  {
    name: '24-pin',
    r: 0.07,
    pts: [
      [-1.2, 0.4, 1.9], [-0.6, 0.35, 1.95], [0.15, 0.35, 1.3], [0.2, 0.35, 0],
      [0.15, 0.35, -1.2], [-0.1, 0.34, -1.52], [-0.36, 0.34, -1.525],
    ],
    plug: [[-0.46, 0.34, -1.525], [0.16, 0.1, 0.52]],
  },
  {
    name: 'CPU 8-pin',
    r: 0.045,
    pts: [
      [-1.2, 0.55, 1.8], [-1.1, 0.8, 1.45], [-1.9, 1.0, 1.4], [-2.75, 0.9, 1.2],
      [-2.93, 0.5, 0.6], [-2.93, 0.4, -1.0], [-2.93, 0.38, -2.0], [-2.8, 0.34, -2.42], [-2.56, 0.34, -2.425],
    ],
    plug: [[-2.43, 0.34, -2.425], [0.27, 0.1, 0.13]],
  },
  {
    name: 'GPU power',
    r: 0.05,
    pts: [
      [-1.2, 0.6, 2.3], [-0.7, 0.9, 2.2], [-0.6, 1.5, 1.2],
      [-0.8, 1.65, 0], [-0.95, 1.62, -0.7], [-0.95, 1.5, -0.845],
    ],
    plug: [[-0.95, 1.42, -0.845], [0.27, 0.1, 0.13]],
  },
];

export function buildCables({ materials }) {
  const g = new THREE.Group();
  g.userData.cables = [];

  CABLE_DEFS.forEach((def) => {
    const curve = new THREE.CatmullRomCurve3(def.pts.map((p) => new THREE.Vector3(...p)));
    const geo = new THREE.TubeGeometry(curve, 160, def.r, 14, false);
    geo.setDrawRange(0, 0);
    const mesh = shadowify(new THREE.Mesh(geo, materials.cable));
    g.add(mesh);

    const plug = box(...def.plug[1], materials.black, ...def.plug[0], 0.015);
    plug.visible = false;
    g.add(plug);

    g.userData.cables.push({ geo, plug, end: new THREE.Vector3(...def.plug[0]) });
  });

  return g;
}
