/**
 * Shared geometry primitives and reusable hardware sub-assemblies.
 */

export function shadowify(obj) {
  obj.castShadow = true;
  obj.receiveShadow = true;
  return obj;
}

export function box(w, h, d, mat, x = 0, y = 0, z = 0, radius = 0) {
  const geo =
    radius > 0
      ? new THREE.RoundedBoxGeometry(w, h, d, 3, radius)
      : new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  return shadowify(mesh);
}

export function cyl(r, h, mat, x = 0, y = 0, z = 0, axis = 'y', seg = 24) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat);
  if (axis === 'x') mesh.rotation.z = Math.PI / 2;
  if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  mesh.position.set(x, y, z);
  return shadowify(mesh);
}

export function instBoxes(w, h, d, mat, positions) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(w, h, d), mat, positions.length);
  const matrix = new THREE.Matrix4();
  positions.forEach((p, i) => {
    matrix.makeTranslation(p[0], p[1], p[2]);
    im.setMatrixAt(i, matrix);
  });
  return shadowify(im);
}

export function labelPlane(w, h, texture, opts = {}) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial(Object.assign({ map: texture, roughness: 0.45 }, opts))
  );
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Reusable 9-blade RGB fan assembly with soft glow halo.
 */
export function makeFan({ size = 1, offset = 0, materials, createRGBMat, createRGBHalo, rotors }) {
  const g = new THREE.Group();
  const t = 0.16 * size;
  const b = 0.07 * size;
  const fm = materials.black;

  // Square frame
  g.add(
    box(size, b, t, fm, 0, size / 2 - b / 2, 0),
    box(size, b, t, fm, 0, -size / 2 + b / 2, 0),
    box(b, size, t, fm, size / 2 - b / 2, 0, 0),
    box(b, size, t, fm, -size / 2 + b / 2, 0, 0)
  );
  // Corner anti-vibration mounts
  [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ].forEach(([a, c]) => {
    g.add(box(size * 0.16, size * 0.16, t * 0.9, fm, a * size * 0.42, c * size * 0.42, 0));
    g.add(cyl(size * 0.022, t * 1.05, materials.screwMetal, a * size * 0.43, c * size * 0.43, 0, 'z', 10));
  });

  const R = size * 0.455;
  const shroud = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, t, 48, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x15181f, roughness: 0.55, side: THREE.DoubleSide })
  );
  shroud.rotation.x = Math.PI / 2;
  g.add(shroud);

  // Dual RGB LED rings
  const rm = createRGBMat(offset);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 0.985, 0.019 * size, 10, 64), rm);
  ring.position.z = t / 2;
  g.add(ring);
  const ringBack = ring.clone();
  ringBack.position.z = -t / 2;
  g.add(ringBack);

  // Soft additive glow halo simulating bloom
  const halo = createRGBHalo(size * 1.45, offset);
  halo.position.z = t * 0.35;
  g.add(halo);

  // Rear motor struts
  for (let i = 0; i < 2; i++) {
    const strut = box(R * 2, 0.025 * size, 0.02, fm, 0, 0, -t / 2 + 0.01);
    strut.rotation.z = i * (Math.PI / 2) + Math.PI / 4;
    g.add(strut);
  }

  // Spinning rotor hub + 9 blades
  const rotor = new THREE.Group();
  g.add(rotor);
  rotor.add(cyl(size * 0.15, t * 0.8, materials.black, 0, 0, 0, 'z', 32));
  rotor.add(cyl(size * 0.105, 0.012, materials.alu, 0, 0, t * 0.41, 'z', 32));

  const n = 9;
  const bladeGeo = new THREE.BoxGeometry(R * 0.62, size * 0.22, 0.013);
  for (let i = 0; i < n; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.z = (i / n) * Math.PI * 2;
    const blade = new THREE.Mesh(bladeGeo, materials.blade);
    blade.position.x = size * 0.15 + R * 0.31;
    blade.rotation.x = 0.55;
    blade.castShadow = true;
    pivot.add(blade);
    rotor.add(pivot);
  }

  rotors.push(rotor);
  return g;
}
