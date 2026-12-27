import { MBP, toWorld } from '../config/steps.js';
import { ease, tween } from '../core/tween.js';

const V3 = THREE.Vector3;
const UP = new V3(0, 1, 0);

/**
 * Builds a stylized realistic Phillips screwdriver oriented along +Y (tip at y = 0).
 */
export function buildScrewdriver() {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.94 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.9 });
  const handleMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.08 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82, metalness: 0.05 });

  // Magnetic Phillips tip at origin
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.075, 4), tipMat);
  tip.rotation.x = Math.PI;
  tip.position.y = 0.038;
  g.add(tip);

  // Steel shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 16), steelMat);
  shaft.position.y = 0.38;
  shaft.castShadow = true;
  g.add(shaft);

  // Collar bolster
  const bolster = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.034, 0.07, 16), gripMat);
  bolster.position.y = 0.72;
  g.add(bolster);

  // Ergonomic ribbed handle
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.46, 16), handleMat);
  handle.position.y = 0.98;
  handle.castShadow = true;
  g.add(handle);

  // Fluted dark rubber grip stripes so rotation is super obvious!
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.34, 0.024), gripMat);
    rib.position.set(Math.cos(a) * 0.062, 0.98, Math.sin(a) * 0.062);
    rib.rotation.y = -a;
    g.add(rib);
  }

  // Spinning end cap
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), gripMat);
  cap.position.y = 1.21;
  g.add(cap);

  return g;
}

/**
 * Exact world-space screw target lists for each build step.
 */
export const SCREW_TARGETS = {
  mb: [
    { pos: toWorld(-1.1, 0.032, -1.4), normal: new V3(0, 1, 0), radius: 0.095 },
    { pos: toWorld(1.1, 0.032, -1.4), normal: new V3(0, 1, 0), radius: 0.095 },
    { pos: toWorld(-1.1, 0.032, 0.1), normal: new V3(0, 1, 0), radius: 0.095 },
    { pos: toWorld(1.1, 0.032, 0.1), normal: new V3(0, 1, 0), radius: 0.095 },
    { pos: toWorld(-1.1, 0.032, 1.4), normal: new V3(0, 1, 0), radius: 0.095 },
    { pos: toWorld(1.1, 0.032, 1.4), normal: new V3(0, 1, 0), radius: 0.095 },
  ],
  ssd: [
    { pos: toWorld(0.22, 0.096, 0.42), normal: new V3(0, 1, 0), radius: 0.075 },
  ],
  psu: [
    { pos: new V3(-3.066, 0.055, 1.615), normal: new V3(-1, 0, 0), radius: 0.058 },
    { pos: new V3(-3.066, 0.71, 1.615), normal: new V3(-1, 0, 0), radius: 0.058 },
    { pos: new V3(-3.066, 0.055, 2.485), normal: new V3(-1, 0, 0), radius: 0.058 },
    { pos: new V3(-3.066, 0.71, 2.485), normal: new V3(-1, 0, 0), radius: 0.058 },
  ],
  panel: [
    { pos: new V3(-2.82, 1.748, -2.52), normal: new V3(0, 1, 0), radius: 0.115 },
    { pos: new V3(2.82, 1.748, -2.52), normal: new V3(0, 1, 0), radius: 0.115 },
    { pos: new V3(-2.82, 1.748, 2.52), normal: new V3(0, 1, 0), radius: 0.115 },
    { pos: new V3(2.82, 1.748, 2.52), normal: new V3(0, 1, 0), radius: 0.115 },
  ],
};

/**
 * Interactive 3D screw-tightening mini-step manager.
 * Clicking each glowing screw flies in the Phillips screwdriver, spins it down flush,
 * and plays a soft metallic ratchet sound.
 */
export function createScrewManager({ scene, camera, renderer, audio, particles, ui }) {
  const { sfx } = audio;
  const driver = buildScrewdriver();
  driver.visible = false;
  scene.add(driver);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const headMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.92 });
  const slotMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.4 });

  let active = false;
  let busy = false;
  let items = [];
  let hoveredItem = null;
  let downAt = null;
  let onDone = null;
  let labelPrefix = 'Tighten screws';
  let currentParent = null;
  const pulseGroup = new THREE.Group();
  const installedGroup = new THREE.Group();
  scene.add(pulseGroup);
  scene.add(installedGroup);

  function updatePointer(e) {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
  }

  function makeScrewVisual(target) {
    const group = new THREE.Group();
    const quat = new THREE.Quaternion().setFromUnitVectors(UP, target.normal.clone().normalize());
    group.position.copy(target.pos);
    group.quaternion.copy(quat);

    // Raised metallic screw head (starts lifted above hole, lowers flush on tighten)
    const head = new THREE.Mesh(
      new THREE.CylinderGeometry(target.radius * 0.44, target.radius * 0.44, 0.032, 16),
      headMat
    );
    head.position.y = 0.056;
    group.add(head);

    // Phillips cross slot
    const crossA = new THREE.Mesh(new THREE.BoxGeometry(target.radius * 0.56, 0.008, target.radius * 0.14), slotMat);
    const crossB = new THREE.Mesh(new THREE.BoxGeometry(target.radius * 0.14, 0.008, target.radius * 0.56), slotMat);
    crossA.position.y = 0.072;
    crossB.position.y = 0.072;
    group.add(crossA, crossB);

    // Glowing halo beacon ring
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(target.radius * 0.65, target.radius * 1.05, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.008;
    group.add(ring);

    // Generous invisible hitbox for comfortable clicking
    const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    const hitbox = new THREE.Mesh(new THREE.SphereGeometry(target.radius * 1.55, 10, 10), hitMat);
    hitbox.position.y = 0.035;
    group.add(hitbox);

    pulseGroup.add(group);
    return { target, group, head, crossA, crossB, ring, ringMat, hitbox, tightened: false };
  }

  function remainingCount() {
    return items.filter((it) => !it.tightened).length;
  }

  function updateHint() {
    const rem = remainingCount();
    const total = items.length;
    if (rem === 0) {
      ui.setHint('');
    } else {
      ui.setHint(`🔩 ${labelPrefix}: click each glowing screw (${total - rem}/${total})`);
    }
  }

  function persistScrew(item) {
    // Remove only temporary ring + hitbox so the real screw head stays forever!
    item.group.remove(item.ring);
    item.group.remove(item.hitbox);
    pulseGroup.remove(item.group);
    if (currentParent) {
      // Convert world transform into parentGroup local space so screws move with Explode!
      currentParent.updateMatrixWorld(true);
      currentParent.attach(item.group);
    } else {
      installedGroup.add(item.group);
    }
  }

  function cleanup() {
    active = false;
    busy = false;
    hoveredItem = null;
    renderer.domElement.style.cursor = '';
    // Keep any already-tightened screws; remove only unfinished glowing targets
    items.forEach((it) => {
      if (!it.tightened && it.group.parent === pulseGroup) {
        pulseGroup.remove(it.group);
      }
    });
    while (pulseGroup.children.length) pulseGroup.remove(pulseGroup.children[0]);
    items = [];
    driver.visible = false;
    currentParent = null;
    onDone = null;
  }

  async function tighten(item) {
    if (!active || busy || item.tightened) return;
    busy = true;
    item.tightened = true;
    item.ring.visible = false;
    renderer.domElement.style.cursor = '';

    const n = item.target.normal.clone().normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(UP, n);
    driver.quaternion.copy(quat);
    driver.visible = true;

    const tipRest = item.target.pos.clone().addScaledVector(n, 0.07);
    const tipStart = item.target.pos.clone().addScaledVector(n, 0.42);
    const tipTight = item.target.pos.clone().addScaledVector(n, 0.032);

    // Lower screwdriver onto screw head
    driver.position.copy(tipStart);
    await tween(170, (k) => driver.position.lerpVectors(tipStart, tipRest, k), ease.outCubic);

    // Spin & tighten screw flush (leaving shiny head cleanly visible above the hole!)
    sfx.screw();
    const baseHeadY = item.head.position.y;
    const endHeadY = 0.017;
    await tween(340, (k) => {
      driver.position.lerpVectors(tipRest, tipTight, k);
      driver.rotateY(0.55);
      item.head.position.y = baseHeadY + (endHeadY - baseHeadY) * k;
      item.crossA.position.y = item.head.position.y + 0.016;
      item.crossB.position.y = item.head.position.y + 0.016;
      item.crossA.rotation.y = k * Math.PI * 3;
      item.crossB.rotation.y = k * Math.PI * 3;
    }, ease.inOut);

    persistScrew(item);
    particles.snapFX(item.target.pos);

    // Retract screwdriver
    await tween(160, (k) => driver.position.lerpVectors(tipTight, tipStart, k), ease.inCubic);
    driver.visible = false;
    busy = false;
    updateHint();

    if (remainingCount() === 0) {
      const resolveFn = onDone;
      cleanup();
      if (resolveFn) resolveFn();
    }
  }

  function findHit(e) {
    const boxes = items.filter((it) => !it.tightened).map((it) => it.hitbox);
    if (!boxes.length) return null;
    updatePointer(e);
    const hits = raycaster.intersectObjects(boxes, false);
    if (!hits.length) return null;
    return items.find((it) => it.hitbox === hits[0].object) || null;
  }

  function onPointerDown(e) {
    downAt = [e.clientX, e.clientY];
  }

  function onPointerMove(e) {
    if (!active || busy) return;
    const hit = findHit(e);
    if (hit !== hoveredItem) {
      if (hoveredItem && !hoveredItem.tightened) hoveredItem.ringMat.color.setHex(0x00e5ff);
      hoveredItem = hit;
      if (hoveredItem) hoveredItem.ringMat.color.setHex(0x22c55e);
      renderer.domElement.style.cursor = hoveredItem ? 'pointer' : '';
    }
  }

  function onPointerUp(e) {
    if (!active || busy) return;
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 7) return;
    const hit = findHit(e);
    if (hit) tighten(hit);
  }

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  /**
   * Starts an interactive screw-tightening phase and resolves when all screws are tightened.
   */
  function runScrewStep(targets, { label = 'Tighten screws', parentGroup = null } = {}) {
    cleanup();
    if (!targets || !targets.length) return Promise.resolve();
    labelPrefix = label;
    currentParent = parentGroup;
    items = targets.map(makeScrewVisual);
    active = true;
    updateHint();
    return new Promise((resolve) => {
      onDone = resolve;
    });
  }

  function update(time) {
    if (!active) return;
    const pulse = 0.92 + 0.18 * Math.sin(time * 5.5);
    items.forEach((it) => {
      if (it.tightened) return;
      it.ring.scale.setScalar(it === hoveredItem ? pulse * 1.18 : pulse);
      it.ringMat.opacity = it === hoveredItem ? 0.95 : 0.65 + 0.25 * Math.sin(time * 5.5);
    });
  }

  return {
    runScrewStep,
    cancel: cleanup,
    update,
    isActive: () => active,
  };
}
