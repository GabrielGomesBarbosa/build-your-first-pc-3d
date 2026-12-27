import { ease, tween } from '../core/tween.js';

/**
 * Interactive thermal paste application:
 * Player holds click and drags/moves over the CPU IHS until coverage reaches 100%,
 * while the syringe tip tracks the cursor and dispenses the chosen paste pattern in real time.
 */
export function runPasteBrush({ scene, camera, renderer, syringe, pasteGroup, targetPos, audio, ui, particles }) {
  return new Promise((resolve) => {
    const V3 = THREE.Vector3;
    const hitGeo = new THREE.PlaneGeometry(0.46, 0.46);
    const hitMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const pad = new THREE.Mesh(hitGeo, hitMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(targetPos.x, targetPos.y + 0.008, targetPos.z);
    scene.add(pad);

    scene.add(pasteGroup);
    pasteGroup.position.copy(targetPos);
    pasteGroup.scale.setScalar(0.01);

    syringe.position.set(targetPos.x, targetPos.y + 0.08, targetPos.z);
    syringe.rotation.set(0.18, 0, 0.3);
    syringe.scale.setScalar(1);
    scene.add(syringe);
    const plunger = syringe.userData.plunger;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let progress = 0; // 0..1
    let pressing = false;
    let lastPt = null;
    let done = false;
    let soundCooldown = 0;

    const updateHint = () => {
      const pct = Math.min(100, Math.round(progress * 100));
      ui.setHint(`🧴 Drag across the CPU chip to apply thermal paste (${pct}%)`);
    };
    updateHint();

    const getHit = (e) => {
      const r = renderer.domElement.getBoundingClientRect();
      pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObject(pad, false);
      return hits.length ? hits[0].point : null;
    };

    const advance = async (pt) => {
      if (done) return;
      syringe.position.set(pt.x, targetPos.y + 0.055, pt.z);
      if (lastPt) {
        const dist = pt.distanceTo(lastPt);
        progress = Math.min(1, progress + Math.max(dist * 1.15, 0.02));
      } else {
        progress = Math.min(1, progress + 0.06);
      }
      lastPt = pt.clone();

      pasteGroup.scale.setScalar(Math.max(0.01, progress));
      plunger.position.y = 0.3 - 0.14 * progress;
      hitMat.opacity = 0.18 * (1 - progress * 0.7);
      updateHint();

      const now = performance.now();
      if (now > soundCooldown) {
        audio?.sfx?.squish?.();
        soundCooldown = now + 380;
      }

      if (progress >= 1) {
        done = true;
        cleanup();
        particles.snapFX(targetPos);
        audio?.sfx?.click?.();
        await tween(380, (k) => {
          syringe.position.y = targetPos.y + 0.06 + k * 1.3;
          syringe.scale.setScalar(Math.max(0.001, 1 - k));
        }, ease.inCubic);
        scene.remove(syringe);
        plunger.position.y = 0.3;
        resolve();
      }
    };

    const onDown = (e) => {
      const pt = getHit(e);
      if (!pt) return;
      pressing = true;
      e.stopPropagation();
      advance(pt);
    };
    const onMove = (e) => {
      const pt = getHit(e);
      renderer.domElement.style.cursor = pt ? 'crosshair' : '';
      if (!pressing || !pt) return;
      advance(pt);
    };
    const onUp = () => {
      pressing = false;
      lastPt = null;
    };

    const cleanup = () => {
      renderer.domElement.removeEventListener('pointerdown', onDown, true);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.style.cursor = '';
      scene.remove(pad);
    };

    renderer.domElement.addEventListener('pointerdown', onDown, true);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerup', onUp);
  });
}
