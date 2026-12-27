import { box, cyl, instBoxes, labelPlane, makeFan } from './primitives.js';
import { createCPUUndersideTextures, createLabelTexture } from '../materials/textures.js';

export function buildCPU({ materials }) {
  const g = new THREE.Group();
  g.add(box(0.42, 0.02, 0.42, materials.green, 0, 0.01, 0));
  g.add(box(0.34, 0.04, 0.3, materials.alu, 0, 0.04, 0, 0.012));

  // Detailed LGA1700 underside (flat golden contact pads + central SMD capacitors)
  const underTex = createCPUUndersideTextures({ substrateHex: '#2a6640' });
  const underside = new THREE.Mesh(
    new THREE.PlaneGeometry(0.416, 0.416),
    new THREE.MeshStandardMaterial({
      map: underTex.map,
      bumpMap: underTex.bumpMap,
      bumpScale: 0.004,
      roughnessMap: underTex.roughnessMap,
      roughness: 0.55,
      metalness: 0.82,
      envMapIntensity: 0.95,
    })
  );
  underside.name = 'cpuUnderside';
  underside.rotation.x = Math.PI / 2;
  underside.position.y = -0.0006;
  g.add(underside);

  const label = labelPlane(
    0.26,
    0.15,
    createLabelTexture(['CORE i7', '8C / 16T · 4.8 GHz'], { bg: '#c6ccd5', fg: '#2b313a', size: 84 }),
    { metalness: 0.7, roughness: 0.28 }
  );
  label.name = 'cpuLabel';
  label.rotation.x = -Math.PI / 2;
  label.position.y = 0.0608;
  g.add(label);

  // Corner orientation triangle
  const tri = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.005, 3), materials.gold);
  tri.position.set(-0.18, 0.021, 0.18);
  g.add(tri);
  for (let i = 0; i < 6; i++) {
    g.add(box(0.02, 0.006, 0.01, materials.gold, -0.12 + i * 0.05, 0.022, -0.19));
  }
  return g;
}

export function buildPaste({ materials }) {
  const g = new THREE.Group();

  // Pattern 1: Pea / center drop
  const peaGroup = new THREE.Group();
  const peaGeo = new THREE.SphereGeometry(0.072, 24, 16);
  peaGeo.scale(1, 0.36, 1);
  const blob = new THREE.Mesh(peaGeo, materials.paste);
  blob.position.y = 0.012;
  blob.castShadow = true;
  peaGroup.add(blob);

  // Pattern 2: X-pattern (two crossed tapered beads)
  const crossGroup = new THREE.Group();
  [-Math.PI / 4, Math.PI / 4].forEach((rot) => {
    const lineGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.25, 14);
    lineGeo.rotateZ(Math.PI / 2);
    lineGeo.scale(1, 0.55, 1);
    const bar = new THREE.Mesh(lineGeo, materials.paste);
    bar.rotation.y = rot;
    bar.position.y = 0.01;
    bar.castShadow = true;
    crossGroup.add(bar);
  });
  const centerJoin = new THREE.Mesh(new THREE.SphereGeometry(0.025, 14, 10), materials.paste);
  centerJoin.scale.set(1, 0.5, 1);
  centerJoin.position.y = 0.012;
  crossGroup.add(centerJoin);

  // Pattern 3: Uniform spatula spread film covering IHS
  const spreadGroup = new THREE.Group();
  const film = box(0.28, 0.012, 0.25, materials.paste, 0, 0.008, 0, 0.005);
  film.castShadow = true;
  spreadGroup.add(film);

  const patterns = { pea: peaGroup, cross: crossGroup, spread: spreadGroup };
  Object.values(patterns).forEach((p) => g.add(p));

  function setPattern(name) {
    Object.entries(patterns).forEach(([k, p]) => {
      p.visible = k === name;
    });
  }
  setPattern('pea');

  g.userData.patterns = patterns;
  g.userData.setPattern = setPattern;
  return g;
}

export function buildSyringe({ materials }) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.38, 24),
    new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.1 })
  );
  body.position.y = 0.27;
  g.add(body);
  g.add(cyl(0.04, 0.28, materials.paste, 0, 0.24, 0, 'y', 20));
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.008, 0.09, 16), new THREE.MeshStandardMaterial({ color: 0xe5e7eb }));
  tip.position.y = 0.045;
  g.add(tip);

  const white = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.45 });
  const plunger = new THREE.Group();
  plunger.position.y = 0.3;
  plunger.add(
    cyl(0.012, 0.4, white, 0, 0.2, 0, 'y', 8),
    cyl(0.055, 0.015, white, 0, 0.4, 0, 'y', 24),
    cyl(0.042, 0.02, materials.black, 0, -0.02, 0, 'y', 20)
  );
  g.add(plunger);
  g.userData.plunger = plunger;
  g.add(box(0.14, 0.015, 0.03, white, 0, 0.46, 0));
  return g;
}

export function buildCooler({ materials, createRGBMat, createRGBHalo, rotors }) {
  const g = new THREE.Group();
  g.add(box(0.38, 0.05, 0.34, materials.copper, 0, 0.025, 0, 0.01));
  g.add(box(0.44, 0.04, 0.38, materials.alu, 0, 0.07, 0, 0.01));
  g.add(box(0.95, 0.025, 0.08, materials.steel, 0, 0.1, 0));
  g.add(
    cyl(0.025, 0.05, materials.screwMetal, 0.45, 0.1, 0, 'y', 12),
    cyl(0.025, 0.05, materials.screwMetal, -0.45, 0.1, 0, 'y', 12)
  );

  // Dual rows of copper heat pipes with brushed aluminum caps
  [-0.15, -0.05, 0.05, 0.15].forEach((z) =>
    [-0.12, 0.12].forEach((x) => {
      g.add(cyl(0.024, 1.32, materials.copper, x, 0.71, z, 'y', 16));
      g.add(cyl(0.026, 0.02, materials.alu, x, 1.375, z, 'y', 16));
    })
  );

  // Dense aluminum fin stack
  const fins = [];
  for (let y = 0.38; y <= 1.29; y += 0.03) fins.push([0, y, 0]);
  g.add(instBoxes(0.46, 0.01, 1.0, materials.alu, fins));

  // Brushed top cover plate
  g.add(box(0.5, 0.05, 1.04, materials.matte, 0, 1.34, 0, 0.015));
  const top = labelPlane(
    0.42,
    0.9,
    createLabelTexture(['ICE·TOWER', 'DUAL PIPE'], { bg: '#0f1217', fg: '#b5c3d6', w: 256, h: 512, size: 42 })
  );
  top.name = 'coolerTopLabel';
  top.rotation.x = -Math.PI / 2;
  top.position.y = 1.366;
  g.add(top);
  g.add(box(0.04, 0.012, 0.9, createRGBMat(0.2), 0.22, 1.36, 0));

  const fan = makeFan({ size: 0.95, offset: 0.4, materials, createRGBMat, createRGBHalo, rotors });
  fan.rotation.y = Math.PI / 2;
  fan.position.set(0.33, 0.86, 0);
  g.add(fan);

  return g;
}
