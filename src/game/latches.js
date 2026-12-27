import { ease, tween, wait } from '../core/tween.js';

/**
 * Mechanical latch animations & manual click-to-toggle helper:
 * - CPU LGA1700 socket retention lever + hollow ILM frame open / close
 * - DIMM RAM slot locking clips open / close
 * - M.2 NVMe SSD 20-degree angled insertion pressed flat onto the standoff
 * - Interactive waitForLatchClick() beacon so the PLAYER opens/closes latches
 */
export async function toggleCpuLever(mbGroup, open, audio) {
  const lever = mbGroup?.userData?.socketLever;
  const frame = mbGroup?.userData?.socketFrame;
  if (!lever) return;
  const lFrom = lever.rotation.x;
  const lTo = open ? -1.25 : 0;
  const fFrom = frame ? frame.rotation.z : 0;
  const fTo = open ? 1.18 : 0;
  audio?.sfx?.latch?.();
  await tween(380, (k) => {
    lever.rotation.x = lFrom + (lTo - lFrom) * k;
    if (frame) frame.rotation.z = fFrom + (fTo - fFrom) * k;
  }, ease.outCubic);
}

export async function toggleRamClips(mbGroup, open, audio) {
  const clips = mbGroup?.userData?.ramClips;
  if (!clips || !clips.length) return;
  const targets = clips.map((c) => ({
    mesh: c.mesh,
    from: c.mesh.rotation.x,
    to: open ? c.openRot : 0,
  }));
  audio?.sfx?.latch?.();
  await tween(260, (k) => {
    targets.forEach((t) => {
      t.mesh.rotation.x = t.from + (t.to - t.from) * k;
    });
  }, ease.outCubic);
}

export async function seatM2AtAngle(ssdGroup, targetPos, audio) {
  const V3 = THREE.Vector3;
  const pivotX = targetPos.x - 0.36;
  const entry = new V3(targetPos.x + 0.14, targetPos.y + 0.22, targetPos.z);
  const seated = new V3(targetPos.x, targetPos.y, targetPos.z);

  ssdGroup.position.copy(entry);
  ssdGroup.rotation.set(0, 0, 0.36);
  ssdGroup.scale.setScalar(1);

  audio?.sfx?.whoosh?.();
  await tween(380, (k) => {
    ssdGroup.position.x = entry.x + (pivotX + 0.36 - entry.x) * k;
    ssdGroup.position.y = entry.y + (targetPos.y + 0.14 - entry.y) * k;
  }, ease.outCubic);
  audio?.sfx?.click?.();
  await wait(140);

  await tween(340, (k) => {
    const angle = 0.36 * (1 - k);
    ssdGroup.rotation.z = angle;
    ssdGroup.position.x = seated.x - (1 - Math.cos(angle)) * 0.12;
    ssdGroup.position.y = seated.y + Math.sin(angle) * 0.39;
  }, ease.inCubic);
  ssdGroup.position.copy(seated);
  ssdGroup.rotation.set(0, 0, 0);
  audio?.sfx?.latch?.();
}

/**
 * Displays a pulsing glowing clickable target beacon at world positions and resolves
 * when the player clicks it (used for manual lever & RAM clip locking!).
 */
export function waitForLatchClick({ scene, camera, renderer, ui, positions, radius = 0.14, hint = '' }) {
  return new Promise((resolve) => {
    const group = new THREE.Group();
    const hitboxes = [];
    const mats = [];

    positions.forEach((p) => {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      mats.push(mat);
      const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 0.55, radius, 28), mat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(p.x, p.y, p.z);
      group.add(ring);

      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.45, 10, 10),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hit.position.set(p.x, p.y, p.z);
      group.add(hit);
      hitboxes.push(hit);
    });

    scene.add(group);
    if (hint) ui.setHint(hint);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downAt = null;
    let hovered = false;

    const testHit = (e) => {
      const r = renderer.domElement.getBoundingClientRect();
      pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      return raycaster.intersectObjects(hitboxes, false).length > 0;
    };

    const onDown = (e) => { downAt = [e.clientX, e.clientY]; };
    const onMove = (e) => {
      const hit = testHit(e);
      if (hit !== hovered) {
        hovered = hit;
        mats.forEach((m) => m.color.setHex(hit ? 0x22c55e : 0x00e5ff));
        renderer.domElement.style.cursor = hit ? 'pointer' : '';
      }
    };
    const cleanup = () => {
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.style.cursor = '';
      scene.remove(group);
    };
    const onUp = (e) => {
      if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 7) return;
      if (testHit(e)) {
        cleanup();
        resolve();
      }
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerup', onUp);
  });
}
