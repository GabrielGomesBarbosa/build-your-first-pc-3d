import { ease, tween, wait } from '../core/tween.js';

/**
 * Interactive point-to-point (A -> B) cable connection flow.
 * For each cable (24-pin ATX, CPU 8-pin, GPU power, F_PANEL), the player:
 * 1. Clicks the glowing start socket (PSU or front I/O panel).
 * 2. Clicks the glowing destination header (Motherboard / GPU).
 * The sleeved bundle animates smoothly from A to B with combs & molded plugs.
 */
function waitForSocketClick({ scene, camera, renderer, pos, color = 0x00e5ff, radius = 0.22 }) {
  return new Promise((resolve) => {
    const group = new THREE.Group();
    group.position.copy(pos);

    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.48, 18, 14), mat);
    group.add(sphere);

    const ringMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 0.72, radius * 1.05, 32), ringMat);
    ring.rotation.x = -Math.PI / 2;
    group.add(ring);

    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.35, 10, 10),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    group.add(hit);
    scene.add(group);

    // Subtle pulsing animation while awaiting click
    let alive = true;
    const t0 = performance.now();
    function pulse() {
      if (!alive) return;
      const t = (performance.now() - t0) * 0.005;
      const s = 0.9 + 0.22 * Math.sin(t);
      ring.scale.setScalar(s);
      sphere.scale.setScalar(0.92 + 0.14 * Math.sin(t * 1.3));
      requestAnimationFrame(pulse);
    }
    pulse();

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downAt = null;
    let hovered = false;

    const testHit = (e) => {
      const r = renderer.domElement.getBoundingClientRect();
      pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      return raycaster.intersectObject(hit, false).length > 0;
    };

    const cleanup = () => {
      alive = false;
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.style.cursor = '';
      scene.remove(group);
    };

    const onDown = (e) => { downAt = [e.clientX, e.clientY]; };
    const onMove = (e) => {
      const isHit = testHit(e);
      if (isHit !== hovered) {
        hovered = isHit;
        const c = isHit ? 0x22c55e : color;
        mat.color.setHex(c);
        ringMat.color.setHex(c);
        renderer.domElement.style.cursor = isHit ? 'pointer' : '';
      }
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

export async function runInteractiveCables({ scene, camera, renderer, cablesGroup, audio, particles, ui, flyCam }) {
  const { sfx } = audio;
  const cables = cablesGroup.userData.cables || [];

  // Ensure every strand, plug, and comb starts hidden BEFORE entering the scene
  cables.forEach((cable) => {
    cable.startPlug.visible = false;
    cable.endPlug.visible = false;
    cable.geos.forEach((geo) => geo.setDrawRange(0, 0));
    cable.combs.forEach((c) => { c.mesh.visible = false; });
  });
  scene.add(cablesGroup);

  const totalCables = cables.length;
  for (let i = 0; i < totalCables; i++) {
    const cable = cables[i];
    const label = cable.name || `Cable ${i + 1}`;
    const isFrontPanel = label.includes('F_PANEL');

    if (flyCam && isFrontPanel) {
      flyCam([0.4, 2.6, 2.1], [2.9, 0.92, 2.35], 850);
    }

    // Step A: Click start socket
    ui.setHint(
      `🔌 [${i + 1}/${totalCables}] ${label} — Click the glowing ${isFrontPanel ? 'front I/O panel' : 'PSU socket'} (Start)`
    );
    await waitForSocketClick({ scene, camera, renderer, pos: cable.start, color: 0x00e5ff, radius: 0.22 });

    cable.startPlug.visible = true;
    cable.startPlug.scale.setScalar(0.001);
    await tween(160, (k) => cable.startPlug.scale.setScalar(Math.max(0.001, k)), ease.outCubic);
    sfx.click();
    particles.snapFX(cable.start);

    if (flyCam && isFrontPanel) {
      flyCam([1.6, 3.6, 3.8], [-1.35, 0.25, 0.48], 850);
    }

    // Step B: Click destination header
    ui.setHint(
      `🔌 [${i + 1}/${totalCables}] ${label} — Now click the glowing destination header (End)`
    );
    await waitForSocketClick({ scene, camera, renderer, pos: cable.end, color: 0xf59e0b, radius: 0.24 });

    sfx.zip();
    const totalIdx = cable.geos[0].index.count;
    await tween(
      850,
      (k) => {
        const count = Math.floor((totalIdx * k) / 6) * 6;
        cable.geos.forEach((geo) => geo.setDrawRange(0, count));
        cable.combs.forEach((c) => {
          if (!c.mesh.visible && k >= c.u) c.mesh.visible = true;
        });
      },
      ease.inOut
    );
    cable.endPlug.visible = true;
    cable.endPlug.scale.setScalar(0.001);
    await tween(180, (k) => cable.endPlug.scale.setScalar(Math.max(0.001, k)), ease.outCubic);
    sfx.click();
    particles.snapFX(cable.end);
    ui.toast(`✓ ${label} connected!`);
    await wait(160);
  }
}
