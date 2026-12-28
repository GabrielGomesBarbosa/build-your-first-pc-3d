import { toWorld } from '../config/steps.js';
import { ease, tween } from '../core/tween.js';

/**
 * Interactive 4-slot RAM installer:
 * Players click ANY of the 4 glowing DIMM slots to seat a single RAM stick (1, 2, 3, or all 4!),
 * get notified when Dual Channel (slots 2 & 4) activates, and click "Done with RAM ▸" when ready.
 */
export function runRamSlotInstaller({
  scene,
  camera,
  renderer,
  ramGroup,
  mbGroup,
  makeStick,
  audio,
  particles,
  ui,
}) {
  return new Promise((resolve) => {
    const slotXs = [0.52, 0.65, 0.78, 0.91];
    const slotZ = -0.7;
    const slotY = 0.08;
    const occupied = [false, false, false, false];
    let dualChannelShown = false;
    let busy = false;

    ramGroup.position.set(0, 0, 0);
    while (ramGroup.children.length) ramGroup.remove(ramGroup.children[0]);
    scene.add(ramGroup);

    const beacons = new THREE.Group();
    const slotBeacons = [];
    const hitboxes = [];

    slotXs.forEach((localX, i) => {
      const worldPos = toWorld(localX, slotY, slotZ);
      const mat = new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      });
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 1.24), mat);
      strip.position.set(worldPos.x, worldPos.y + 0.14, worldPos.z);
      beacons.add(strip);

      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(0.095, 0.42, 1.32),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hit.position.set(worldPos.x, worldPos.y + 0.16, worldPos.z);
      hit.userData.slotIdx = i;
      beacons.add(hit);

      hitboxes.push(hit);
      slotBeacons.push({ strip, mat, hit, worldPos });
    });

    scene.add(beacons);

    const finishBtn = ui.el.main;
    const updateStatus = () => {
      const count = occupied.filter(Boolean).length;
      if (count === 0) {
        ui.setHint('🧠 Click any glowing DIMM slot (1–4) to insert a RAM stick! (Tip: 2 & 4 enable Dual Channel)');
        finishBtn.classList.add('hidden');
      } else {
        ui.setHint(`🧠 ${count}/4 RAM slot${count > 1 ? 's' : ''} filled — click another slot or press Done`);
        finishBtn.classList.remove('hidden');
        ui.setMainButton(`✓ Done with RAM (${count}/4) ▸`, count >= 2);
      }
    };
    updateStatus();

    let alive = true;
    let hoveredIdx = -1;
    let downAt = null;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const pulse = () => {
      if (!alive) return;
      const t = performance.now() * 0.005;
      slotBeacons.forEach((sb, i) => {
        if (occupied[i]) return;
        sb.mat.opacity = i === hoveredIdx ? 0.65 : 0.22 + 0.18 * (0.5 + 0.5 * Math.sin(t + i * 0.6));
      });
      requestAnimationFrame(pulse);
    };
    pulse();

    const getHitIdx = (e) => {
      const r = renderer.domElement.getBoundingClientRect();
      pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const targets = hitboxes.filter((_, i) => !occupied[i]);
      const hits = raycaster.intersectObjects(targets, false);
      return hits.length ? hits[0].object.userData.slotIdx : -1;
    };

    const cleanup = () => {
      alive = false;
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.style.cursor = '';
      scene.remove(beacons);
      finishBtn.onclick = null;
      finishBtn.classList.add('hidden');
    };

    const finish = () => {
      const count = occupied.filter(Boolean).length;
      if (count === 0) return;
      cleanup();
      resolve(count);
    };

    finishBtn.onclick = finish;

    const installInSlot = async (idx) => {
      if (busy || occupied[idx]) return;
      busy = true;
      occupied[idx] = true;
      slotBeacons[idx].strip.visible = false;
      slotBeacons[idx].hit.visible = false;

      const worldPos = slotBeacons[idx].worldPos;
      const stick = makeStick(idx * 0.12);
      stick.position.set(worldPos.x, worldPos.y + 0.62, worldPos.z);
      ramGroup.add(stick);

      await tween(260, (k) => {
        stick.position.y = worldPos.y + 0.62 * (1 - k);
      }, ease.inCubic);
      audio.sfx.click();
      particles.snapFX(worldPos.clone().add(new THREE.Vector3(0, 0.35, 0)));

      if (!dualChannelShown && occupied[1] && occupied[3]) {
        dualChannelShown = true;
        ui.toast('⚡ Dual Channel activated! (Slots 2 & 4)');
      }

      busy = false;
      updateStatus();

      if (occupied.every(Boolean)) {
        ui.toast('🔥 All 4 RAM slots filled!');
        setTimeout(finish, 500);
      }
    };

    const onDown = (e) => { downAt = [e.clientX, e.clientY]; };
    const onMove = (e) => {
      if (busy) return;
      const idx = getHitIdx(e);
      if (idx !== hoveredIdx) {
        if (hoveredIdx >= 0 && !occupied[hoveredIdx]) {
          slotBeacons[hoveredIdx].mat.color.setHex(0x00e5ff);
        }
        hoveredIdx = idx;
        if (hoveredIdx >= 0) {
          slotBeacons[hoveredIdx].mat.color.setHex(0x22c55e);
        }
        renderer.domElement.style.cursor = hoveredIdx >= 0 ? 'pointer' : '';
      }
    };
    const onUp = (e) => {
      if (busy) return;
      if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 7) return;
      const idx = getHitIdx(e);
      if (idx >= 0) installInSlot(idx);
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerup', onUp);
  });
}
