import { PARTS_INFO } from '../config/partsInfo.js';
import { BUILD_STEPS, OVERVIEW_CAM } from '../config/steps.js';
import { ease, tween, wait } from '../core/tween.js';
import { createDragController } from './dragController.js';

/**
 * Coordinates game state, part installation animations, raycasting, and explore/explode mode.
 */
export function createController({
  sceneCtx,
  audio,
  particles,
  ui,
  caseGroup,
  powerBtn,
  pbRing,
  parts,
  syringe,
  rotors,
  rgbMats,
  rgbHalos,
}) {
  const { scene, camera, renderer, controls, glowA, glowB, flyCam } = sceneCtx;
  const { sfx } = audio;
  const V3 = THREE.Vector3;
  const dragCtrl = createDragController({ camera, renderer, controls });

  const SNAP_RADIUS = {
    mb: 0.95,
    cpu: 0.55,
    paste: 0.55,
    cooler: 0.72,
    ram: 0.65,
    ssd: 0.55,
    gpu: 0.95,
    psu: 0.85,
  };

  let state = 'intro';
  let stepIndex = -1;
  let floatObj = null;
  let floatBase = null;
  let floatRot = null;
  let ghost = null;
  let inSnapZone = false;
  let isReturning = false;
  let fanSpeed = 0;
  let rgbLevel = 0.08;
  let haloOpacity = 0.0;
  let highlight = null;
  let exploded = false;

  const GHOST_COLOR_IDLE = new THREE.Color(0x00e5ff);
  const GHOST_COLOR_READY = new THREE.Color(0x22c55e);

  const ghostMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });

  function makeGhost(group, targetPos) {
    const g = group.clone(true);
    g.traverse((o) => {
      if (o.isMesh) {
        o.material = ghostMat;
        o.castShadow = false;
        o.receiveShadow = false;
      }
    });
    g.position.copy(targetPos);
    g.rotation.set(0, 0, 0);
    scene.add(g);
    return g;
  }

  function beginStep(i) {
    stepIndex = i;
    state = 'await';
    inSnapZone = false;
    isReturning = false;
    ghostMat.color.copy(GHOST_COLOR_IDLE);
    dragCtrl.clear();

    const step = BUILD_STEPS[i];
    const part = parts[step.id];

    ui.renderCard(step.id, { kicker: `Step ${i + 1} of ${BUILD_STEPS.length}` });
    ui.renderList(stepIndex, state);
    ui.setProgress(stepIndex, state);
    flyCam(...step.cam);

    ui.setHint(
      step.custom === 'cables'
        ? 'Press the button to route and plug in the power cables'
        : step.custom === 'power'
          ? 'Press the glowing power button on the case (or the button below)'
          : '✋ Drag the floating part onto the glowing target (it turns green when close!) · or press the button below.'
    );
    ui.setMainButton(`${step.action} ✨`);

    if (step.custom === 'cables') {
      scene.add(part.group);
      return;
    }
    if (step.custom === 'power') return;

    floatObj = step.custom === 'paste' ? syringe : part.group;
    floatBase = part.pos.clone().add(new V3(...step.spawn));
    floatRot = new THREE.Euler(...step.rot);
    floatObj.position.copy(floatBase);
    floatObj.rotation.copy(floatRot);
    floatObj.scale.setScalar(0.001);
    scene.add(floatObj);
    ghost = makeGhost(part.group, part.pos);
    sfx.whoosh();
    tween(600, (k) => floatObj && floatObj.scale.setScalar(Math.max(0.001, k)), ease.outCubic);

    dragCtrl.enable({
      obj: floatObj,
      homePos: floatBase,
      homeRot: floatRot,
      targetPos: part.pos,
      lift: step.lift || 0.5,
      snapRadius: SNAP_RADIUS[step.id] || 0.7,
      onProximity: (proximity, ready) => {
        inSnapZone = ready;
        ghostMat.color.lerpColors(GHOST_COLOR_IDLE, GHOST_COLOR_READY, ready ? 1 : proximity * 0.45);
        if (ready) {
          ui.setHint('✅ Release now to snap it into place!');
        } else {
          ui.setHint('✋ Keep dragging toward the glowing target until it turns green.');
        }
      },
      onSnap: () => installCurrent(),
      onClickFallback: () => installCurrent(),
      onCancel: () => {
        isReturning = true;
        inSnapZone = false;
        ghostMat.color.copy(GHOST_COLOR_IDLE);
        ui.setHint('↩️ Almost! Try dragging it onto the glowing blue slot.');
        setTimeout(() => (isReturning = false), 420);
      },
    });
  }

  async function flyIn(obj, target, lift) {
    const p0 = obj.position.clone();
    const q0 = obj.quaternion.clone();
    const q1 = new THREE.Quaternion();
    const above = target.clone().add(new V3(0, lift, 0));
    obj.scale.setScalar(1);
    sfx.whoosh();
    await tween(
      750,
      (k) => {
        obj.position.lerpVectors(p0, above, k);
        obj.quaternion.slerpQuaternions(q0, q1, k);
      },
      ease.outCubic
    );
    await wait(120);
    await tween(260, (k) => obj.position.lerpVectors(above, target, k), ease.inCubic);
  }

  async function bounce(obj, target) {
    await tween(
      200,
      (k) => {
        obj.position.copy(target);
        obj.position.y -= 0.02 * Math.sin(Math.PI * k);
      },
      ease.linear
    );
    obj.position.copy(target);
  }

  async function installCurrent() {
    if (state !== 'await') return;
    state = 'installing';
    dragCtrl.clear();
    inSnapZone = false;
    isReturning = false;
    ghostMat.color.copy(GHOST_COLOR_IDLE);
    ui.setMainButton('…', false);
    ui.setHint('');

    const step = BUILD_STEPS[stepIndex];
    const part = parts[step.id];
    const activeFloat = floatObj;
    floatObj = null;
    if (ghost) {
      scene.remove(ghost);
      ghost = null;
    }

    if (step.custom === 'paste') {
      const tipTarget = part.pos.clone().add(new V3(0, 0.05, 0));
      await flyIn(activeFloat, tipTarget.clone().add(new V3(0, 0.08, 0)), 0.3);
      await tween(200, (k) => (activeFloat.position.y = tipTarget.y + 0.08 - 0.06 * k));
      scene.add(part.group);
      part.group.position.copy(part.pos);
      part.group.scale.setScalar(0.001);
      sfx.squish();
      const plunger = activeFloat.userData.plunger;
      await tween(1000, (k) => {
        part.group.scale.setScalar(Math.max(0.001, k));
        plunger.position.y = 0.3 - 0.12 * k;
        activeFloat.position.y = tipTarget.y + 0.02 + 0.05 * k;
      });
      particles.snapFX(part.pos);
      sfx.click();
      await tween(
        500,
        (k) => {
          activeFloat.position.y = tipTarget.y + 0.07 + k * 1.5;
          activeFloat.scale.setScalar(Math.max(0.001, 1 - k));
        },
        ease.inCubic
      );
      scene.remove(activeFloat);
      plunger.position.y = 0.3;
    } else if (step.custom === 'ram') {
      const g = part.group;
      await flyIn(g, part.pos.clone().add(new V3(0, 0.6, 0)), 0);
      g.position.copy(part.pos);
      for (const stick of g.userData.sticks) {
        stick.position.y = 0.6;
        await tween(260, (k) => (stick.position.y = 0.6 * (1 - k)), ease.inCubic);
        sfx.click();
        particles.snapFX(part.pos.clone().add(new V3(stick.position.x, 0.45, 0)));
        await wait(260);
      }
    } else if (step.custom === 'cables') {
      for (const cable of part.group.userData.cables) {
        cable.startPlug.visible = true;
        cable.startPlug.scale.setScalar(0.001);
        await tween(160, (k) => cable.startPlug.scale.setScalar(Math.max(0.001, k)), ease.outCubic);
        sfx.zip();
        const total = cable.geos[0].index.count;
        await tween(
          950,
          (k) => {
            const count = Math.floor((total * k) / 6) * 6;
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
        await wait(200);
      }
    } else if (step.custom === 'power') {
      await tween(150, (k) => (powerBtn.position.y = 1.73 - 0.02 * Math.sin(Math.PI * k)));
      sfx.power();
      particles.emit(powerBtn.position, 30);
      tween(
        2600,
        (k) => {
          fanSpeed = 9.5 * k;
          rgbLevel = 0.08 + 2.2 * k;
          haloOpacity = 0.34 * k;
          glowA.intensity = glowB.intensity = 1.7 * k;
        },
        ease.inOut
      );
      await wait(1700);
      sfx.beep();
      await wait(400);
      sfx.fanfare();
      particles.launchConfetti();
      ui.toast("🎉 It's alive! You built a PC!");
    } else {
      await flyIn(activeFloat, part.pos, step.lift);
      sfx.click();
      particles.snapFX(part.pos);
      await bounce(activeFloat, part.pos);
    }

    if (part) part.installed = true;
    state = 'done';
    if (step.custom !== 'power') {
      sfx.chime();
      ui.toast(`✓ ${PARTS_INFO[step.id].name} installed!`);
    }
    ui.renderCard(step.id, { kicker: `Step ${stepIndex + 1} of ${BUILD_STEPS.length}`, done: true });
    ui.renderList(stepIndex, state);
    ui.setProgress(stepIndex, state);

    const last = stepIndex === BUILD_STEPS.length - 1;
    ui.setMainButton(last ? '🔍 Explore your PC' : `Next: ${PARTS_INFO[BUILD_STEPS[stepIndex + 1].id].name} ▸`);
    ui.setHint(last ? '' : 'Read the card at your own pace, then go to the next part.');
  }

  function enterExplore() {
    state = 'explore';
    ui.renderList(stepIndex, state);
    ui.setProgress(stepIndex, state);
    ui.el.explode.classList.remove('hidden');
    ui.setMainButton('↺ Build again', false);
    ui.setHint('🔍 Click any part to read about it again. Try 💥 Explode to see how it all fits together!');
    flyCam(...OVERVIEW_CAM);
    ui.renderCard('case', { kicker: 'Explore mode' });
  }

  function showPartInfo(id) {
    ui.renderCard(id, { kicker: 'Explore mode', done: id !== 'case' });
    if (highlight) scene.remove(highlight);
    highlight = new THREE.BoxHelper(id === 'case' ? caseGroup : parts[id].group, 0x00e5ff);
    scene.add(highlight);
    audio.tone(880, 0.15, 'sine', 0.06);
  }

  function start() {
    ui.el.intro.remove();
    audio.unlock();
    beginStep(0);
  }

  function mainAction() {
    if (state === 'intro') return start();
    if (state === 'await') return installCurrent();
    if (state === 'done') return stepIndex < BUILD_STEPS.length - 1 ? beginStep(stepIndex + 1) : enterExplore();
    if (state === 'explore') return location.reload();
  }

  function toggleExplode() {
    exploded = !exploded;
    sfx.whoosh();
    parts.cables.group.visible = !exploded;
    Object.values(parts).forEach((p) => {
      if (!p.installed || p.id === 'cables') return;
      const from = p.group.position.clone();
      const to = p.pos.clone().add(exploded ? p.explode : new V3());
      tween(1000, (k) => p.group.position.lerpVectors(from, to, k), ease.inOut);
    });
    ui.el.explode.textContent = exploded ? '🧲 Assemble' : '💥 Explode';
  }

  // Pointer & keyboard bindings
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downAt = null;

  function setPointer(e) {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
  }

  function clickTargets() {
    if (state === 'await') {
      const step = BUILD_STEPS[stepIndex];
      return step.custom === 'power' ? [powerBtn] : floatObj ? [floatObj] : [];
    }
    if (state === 'explore') {
      return [
        caseGroup,
        ...Object.values(parts)
          .filter((p) => p.installed && p.id !== 'cables')
          .map((p) => p.group),
      ];
    }
    return [];
  }

  renderer.domElement.addEventListener('pointerdown', (e) => {
    downAt = [e.clientX, e.clientY];
  });
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (dragCtrl.isActive()) return;
    if (state !== 'await' && state !== 'explore') {
      renderer.domElement.style.cursor = '';
      return;
    }
    setPointer(e);
    renderer.domElement.style.cursor = raycaster.intersectObjects(clickTargets(), true).length ? 'pointer' : '';
  });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (dragCtrl.isActive()) return;
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
    setPointer(e);
    const hit = raycaster.intersectObjects(clickTargets(), true)[0];
    if (!hit) return;
    if (state === 'await') return installCurrent();
    let node = hit.object;
    while (node && !node.userData.partId) node = node.parent;
    if (node) showPartInfo(node.userData.partId);
  });

  ui.el.main.onclick = mainAction;
  ui.el.start.onclick = start;
  ui.el.sound.onclick = () => {
    const muted = audio.toggleMute();
    ui.el.sound.textContent = muted ? '🔇' : '🔊';
  };
  ui.el.view.onclick = () =>
    flyCam(...(state === 'explore' || stepIndex < 0 ? OVERVIEW_CAM : BUILD_STEPS[stepIndex].cam));
  ui.el.cardToggle.onclick = () => ui.el.card.classList.toggle('hidden');
  ui.el.explode.onclick = toggleExplode;

  addEventListener('keydown', (e) => {
    if ((e.code === 'Space' || e.code === 'Enter') && e.target === document.body) {
      e.preventDefault();
      mainAction();
    }
  });

  function update(dt, time) {
    if (floatObj && state === 'await' && !dragCtrl.isDragging() && !isReturning) {
      floatObj.position.copy(floatBase);
      floatObj.position.y += Math.sin(time * 2) * 0.06;
      floatObj.rotation.set(floatRot.x, floatRot.y + Math.sin(time * 0.8) * 0.3, floatRot.z);
    }

    ghostMat.opacity = inSnapZone
      ? 0.42 + 0.14 * Math.sin(time * 7)
      : 0.12 + 0.2 * (0.5 + 0.5 * Math.sin(time * 4));
    const awaitingPower = state === 'await' && BUILD_STEPS[stepIndex].custom === 'power';
    pbRing.material.emissiveIntensity = awaitingPower ? 1.1 + Math.sin(time * 5) : rgbLevel > 0.5 ? 2.1 : 0.35;

    rotors.forEach((r) => (r.rotation.z += fanSpeed * dt));
    rgbMats.forEach((m) => {
      m.emissive.setHSL((time * 0.07 + m.userData.off) % 1, 0.92, 0.56);
      m.emissiveIntensity = rgbLevel;
    });
    rgbHalos.forEach((s) => {
      s.material.color.setHSL((time * 0.07 + s.userData.off) % 1, 0.95, 0.6);
      s.material.opacity = haloOpacity;
    });
    if (rgbLevel > 0.5) {
      glowA.color.setHSL((time * 0.07) % 1, 1, 0.6);
      glowB.color.setHSL((time * 0.07 + 0.4) % 1, 1, 0.6);
    }
    if (highlight) highlight.update();
  }

  ui.renderList(stepIndex, state);
  return { update };
}
