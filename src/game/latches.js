import { ease, tween, wait } from '../core/tween.js';

/**
 * Mechanical latch animations for realistic tactile assembly:
 * - CPU LGA1700 socket retention lever open / close
 * - DIMM RAM slot locking clips open / close
 * - M.2 NVMe SSD 20-degree angled insertion pressed flat onto the standoff
 */
export async function toggleCpuLever(mbGroup, open, audio) {
  const lever = mbGroup?.userData?.socketLever;
  if (!lever) return;
  const from = lever.rotation.x;
  const to = open ? -1.25 : 0;
  if (Math.abs(from - to) < 0.01) return;
  audio?.sfx?.latch?.();
  await tween(340, (k) => {
    lever.rotation.x = from + (to - from) * k;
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
  // Insert SSD tilted ~20° into the M.2 key slot on the left (-X), then press right edge down flat
  const V3 = THREE.Vector3;
  const pivotX = targetPos.x - 0.36;
  const entry = new V3(targetPos.x + 0.14, targetPos.y + 0.22, targetPos.z);
  const seated = new V3(targetPos.x, targetPos.y, targetPos.z);

  ssdGroup.position.copy(entry);
  ssdGroup.rotation.set(0, 0, 0.36);
  ssdGroup.scale.setScalar(1);

  audio?.sfx?.whoosh?.();
  // Slide diagonally into the M.2 connector slot
  await tween(380, (k) => {
    ssdGroup.position.x = entry.x + (pivotX + 0.36 - entry.x) * k;
    ssdGroup.position.y = entry.y + (targetPos.y + 0.14 - entry.y) * k;
  }, ease.outCubic);
  audio?.sfx?.click?.();
  await wait(140);

  // Press the right side smoothly down flat onto the gold standoff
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
