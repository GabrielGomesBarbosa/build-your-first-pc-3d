import { PARTS_INFO } from '../config/partsInfo.js';
import { BUILD_STEPS, OVERVIEW_CAM } from '../config/steps.js';
import { ease, tween, wait } from '../core/tween.js';
import { seatM2AtAngle, toggleCpuLever, toggleRamClips } from './latches.js';
import { createScrewManager, SCREW_TARGETS } from './screws.js';
import { createSlotInteraction } from './slotInteraction.js';

/**
 * Coordinates PC Building Simulator-style workflow:
 * 1. Pick the next part from the bottom Parts Tray.
 * 2. The camera smoothly frames the workspace and highlights the target slot on the PC.
 * 3. Click the glowing slot directly in 3D to install the part.
 */
export function createController({
  sceneCtx,
  audio,
  particles,
  ui,
  caseGroup,
  powerBtn,
  pbRing,
  peripherals,
  parts,
  syringe,
  rotors,
  rgbMats,
  rgbHalos,
  openPartPicker,
}) {
  const { scene, camera, renderer, glowA, glowB, flyCam } = sceneCtx;
  const { sfx } = audio;
  const V3 = THREE.Vector3;
  const slotCtrl = createSlotInteraction({ camera, renderer });
  const screwCtrl = createScrewManager({ scene, camera, renderer, audio, particles, ui });

  let state = 'intro'; // 'intro' | 'pick' | 'place' | 'installing' | 'explore'
  let stepIndex = 0; // Index of next step to install
  let selectedId = null;
  let pastePattern = 'pea';
  let ghost = null;
  let slotHovered = false;
  let fanSpeed = 0;
  let rgbLevel = 0.08;
  let haloOpacity = 0.0;
  let rgbTheme = { mode: 'rainbow' };
  let highlight = null;
  let exploded = false;

  const GHOST_COLOR_IDLE = new THREE.Color(0x00e5ff);
  const GHOST_COLOR_HOVER = new THREE.Color(0x22c55e);

  const ghostMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });

  // Glowing target pad aligned with flush PSU modular sockets
  const cableTarget = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.44, 0.85),
    ghostMat
  );
  cableTarget.position.set(-1.43, 0.35, 2.05);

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

  function clearGhost() {
    if (ghost) {
      scene.remove(ghost);
      ghost = null;
    }
    slotHovered = false;
    ghostMat.color.copy(GHOST_COLOR_IDLE);
  }

  function refreshHUD() {
    const uiState = state === 'explore' ? 'explore' : 'await';
    ui.renderList(stepIndex, uiState);
    ui.setProgress(stepIndex, state === 'explore' ? 'explore' : 'await');
    if (state !== 'explore' && state !== 'intro') {
      ui.renderTray(stepIndex, selectedId, state, selectPart);
    }
  }

  function enterPickPhase() {
    slotCtrl.clear();
    screwCtrl.cancel();
    ui.hidePastePicker();
    clearGhost();
    selectedId = null;

    if (stepIndex >= BUILD_STEPS.length) {
      enterExplore();
      return;
    }

    state = 'pick';
    const nextStep = BUILD_STEPS[stepIndex];
    ui.el.tray.classList.remove('hidden');
    ui.el.main.classList.add('hidden');
    ui.setHint(`🧰 Select ${PARTS_INFO[nextStep.id].icon} ${PARTS_INFO[nextStep.id].name} from the tray below to begin`);
    refreshHUD();
  }

  function selectPart(id) {
    if (state !== 'pick' && state !== 'place') return;
    const step = BUILD_STEPS[stepIndex];
    if (!step || id !== step.id) return;

    if (openPartPicker && step.custom !== 'paste' && step.custom !== 'power') {
      const opened = openPartPicker(id, () => activateSlot(id));
      if (opened) return;
    }
    activateSlot(id);
  }

  function activateSlot(id) {
    const step = BUILD_STEPS[stepIndex];
    if (!step || id !== step.id) return;

    selectedId = id;
    state = 'place';
    slotCtrl.clear();
    screwCtrl.cancel();
    ui.hidePastePicker();
    clearGhost();

    const part = parts[step.id];
    ui.renderCard(step.id, { kicker: `Step ${stepIndex + 1} of ${BUILD_STEPS.length}` });
    flyCam(...step.cam, 1000);
    sfx.whoosh();

    if (step.custom === 'paste') {
      ui.showPastePicker(pastePattern, (pat) => {
        pastePattern = pat;
        part.group.userData.setPattern?.(pat);
      });
    }

    if (step.custom === 'power') {
      ui.setHint('⏻ Click the glowing power button on the front-right edge of the case!');
      slotCtrl.enable(powerBtn, {
        onHover: (hover) => {
          slotHovered = hover;
          ui.setHint(
            hover
              ? '✅ Click to power on your PC!'
              : '⏻ Click the glowing power button on the front-right edge of the case!'
          );
        },
        onInstall: () => installCurrent(),
      });
      refreshHUD();
      return;
    }

    if (step.custom === 'cables') {
      ghost = cableTarget;
      scene.add(ghost);
      ui.setHint('🔌 Click the glowing modular sockets on the PSU to connect all 3 cables!');
      slotCtrl.enable(ghost, {
        onHover: (hover) => {
          slotHovered = hover;
          ghostMat.color.copy(hover ? GHOST_COLOR_HOVER : GHOST_COLOR_IDLE);
          ui.setHint(
            hover
              ? '✅ Click to route and plug in the power cables!'
              : '🔌 Click the glowing modular sockets on the PSU to connect all 3 cables!'
          );
        },
        onInstall: () => installCurrent(),
      });
      refreshHUD();
      return;
    }

    // Standard physical component: highlight exact target slot directly on the PC
    ghost = makeGhost(part.group, part.pos);
    ui.setHint(
      step.custom === 'paste'
        ? '🧴 Choose a pattern below, then click the glowing CPU top to apply thermal paste!'
        : `📍 Click the glowing ${PARTS_INFO[step.id].name} slot on the PC to install it (drag anywhere else to rotate).`
    );
    slotCtrl.enable(ghost, {
      onHover: (hover) => {
        slotHovered = hover;
        ghostMat.color.copy(hover ? GHOST_COLOR_HOVER : GHOST_COLOR_IDLE);
        ui.setHint(
          hover
            ? `✅ Click to install ${PARTS_INFO[step.id].name}!`
            : `📍 Click the glowing ${PARTS_INFO[step.id].name} slot on the PC to install it.`
        );
      },
      onInstall: () => installCurrent(),
    });
    refreshHUD();
  }

  async function flyIn(obj, target, lift) {
    const startPos = target.clone().add(new V3(0, Math.max(lift || 0.55, 0.55), 0));
    obj.position.copy(startPos);
    obj.rotation.set(0, 0, 0);
    obj.scale.setScalar(1);
    scene.add(obj);
    sfx.whoosh();
    await tween(420, (k) => obj.position.lerpVectors(startPos, target, k), ease.inCubic);
  }

  async function bounce(obj, target) {
    await tween(
      180,
      (k) => {
        obj.position.copy(target);
        obj.position.y -= 0.02 * Math.sin(Math.PI * k);
      },
      ease.linear
    );
    obj.position.copy(target);
  }

  async function installCurrent() {
    if (state !== 'place') return;
    state = 'installing';
    slotCtrl.clear();
    ui.hidePastePicker();
    clearGhost();
    ui.setHint('');

    const step = BUILD_STEPS[stepIndex];
    const part = parts[step.id];

    if (step.custom === 'paste') {
      part.group.userData.setPattern?.(pastePattern);
      const tipTarget = part.pos.clone().add(new V3(0, 0.05, 0));
      syringe.position.copy(tipTarget.clone().add(new V3(0, 0.45, 0)));
      syringe.rotation.set(0.18, 0, 0.32);
      syringe.scale.setScalar(1);
      scene.add(syringe);
      await tween(320, (k) => {
        syringe.position.y = tipTarget.y + 0.45 - 0.43 * k;
      }, ease.outCubic);
      scene.add(part.group);
      part.group.position.copy(part.pos);
      part.group.scale.setScalar(0.001);
      sfx.squish();
      const plunger = syringe.userData.plunger;
      await tween(900, (k) => {
        part.group.scale.setScalar(Math.max(0.001, k));
        plunger.position.y = 0.3 - 0.12 * k;
        if (pastePattern === 'cross') {
          syringe.position.x = tipTarget.x + Math.sin(k * Math.PI * 2) * 0.07;
          syringe.position.z = tipTarget.z + Math.cos(k * Math.PI * 2) * 0.07;
        } else if (pastePattern === 'spread') {
          syringe.position.x = tipTarget.x + (k - 0.5) * 0.16;
          syringe.position.z = tipTarget.z + Math.sin(k * Math.PI * 4) * 0.07;
        }
        syringe.position.y = tipTarget.y + 0.02 + 0.05 * k;
      });
      particles.snapFX(part.pos);
      sfx.click();
      await tween(450, (k) => {
        syringe.position.y = tipTarget.y + 0.07 + k * 1.4;
        syringe.scale.setScalar(Math.max(0.001, 1 - k));
      }, ease.inCubic);
      scene.remove(syringe);
      plunger.position.y = 0.3;
    } else if (step.id === 'cpu') {
      ui.setHint('🔓 Opening socket retention lever...');
      await toggleCpuLever(parts.mb.group, true, audio);
      await wait(140);
      await flyIn(part.group, part.pos, step.lift);
      sfx.click();
      particles.snapFX(part.pos);
      await bounce(part.group, part.pos);
      ui.setHint('🔒 Locking CPU retention lever...');
      await toggleCpuLever(parts.mb.group, false, audio);
    } else if (step.custom === 'ram') {
      ui.setHint('🔓 Opening DIMM slot clips...');
      await toggleRamClips(parts.mb.group, true, audio);
      const g = part.group;
      g.position.copy(part.pos);
      scene.add(g);
      for (const stick of g.userData.sticks) {
        stick.position.y = 0.65;
        await tween(260, (k) => (stick.position.y = 0.65 * (1 - k)), ease.inCubic);
        sfx.click();
        particles.snapFX(part.pos.clone().add(new V3(stick.position.x, 0.45, 0)));
        await wait(220);
      }
      await toggleRamClips(parts.mb.group, false, audio);
    } else if (step.id === 'ssd') {
      scene.add(part.group);
      ui.setHint('📐 Inserting M.2 SSD at 20° angle and pressing flat...');
      await seatM2AtAngle(part.group, part.pos, audio);
      particles.snapFX(part.pos);
      await screwCtrl.runScrewStep(SCREW_TARGETS.ssd, {
        label: 'Secure M.2 SSD',
        parentGroup: part.group,
      });
    } else if (step.custom === 'cables') {
      // Pre-reset all cable draw ranges, plugs, and combs BEFORE adding to scene (no 1-frame flash!)
      for (const cable of part.group.userData.cables) {
        cable.startPlug.visible = false;
        cable.endPlug.visible = false;
        cable.geos.forEach((geo) => geo.setDrawRange(0, 0));
        cable.combs.forEach((c) => (c.mesh.visible = false));
      }
      scene.add(part.group);
      for (const cable of part.group.userData.cables) {
        cable.startPlug.visible = true;
        cable.startPlug.scale.setScalar(0.001);
        await tween(160, (k) => cable.startPlug.scale.setScalar(Math.max(0.001, k)), ease.outCubic);
        sfx.zip();
        const total = cable.geos[0].index.count;
        await tween(
          900,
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
        await wait(180);
      }
    } else if (step.custom === 'power') {
      if (peripherals.externalCables) peripherals.externalCables.visible = true;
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
      await wait(900);
      sfx.beep();
      peripherals.monLed.material.emissiveIntensity = 1.8;
      peripherals.screenMat.emissiveIntensity = 0.96;
      // Phase 1: BIOS POST checklist
      await tween(1500, (k) => peripherals.screenCtrl.drawBios(k), ease.linear);
      await wait(250);
      // Phase 2: OS Loading screen with spinner & progress bar
      await tween(2200, (k) => peripherals.screenCtrl.drawLoading(k), ease.inOut);
      await wait(180);
      // Phase 3: Desktop Hardware Monitor
      peripherals.screenCtrl.drawDesktop();
      sfx.fanfare();
      particles.launchConfetti();
      ui.toast("🎉 It's alive! OS booted on your monitor!");
    } else {
      await flyIn(part.group, part.pos, step.lift);
      sfx.click();
      particles.snapFX(part.pos);
      await bounce(part.group, part.pos);

      // Run interactive screw-tightening sub-steps where real PCs use screws
      if (SCREW_TARGETS[step.id]) {
        if (step.id === 'psu') {
          flyCam([-5.6, 1.8, 3.6], [-2.8, 0.38, 2.05], 850);
        }
        const screwLabels = {
          mb: 'Tighten motherboard standoffs',
          psu: 'Tighten rear PSU screws',
          panel: 'Fasten side panel thumbscrews',
        };
        const parentGroup = step.id === 'psu' ? caseGroup : part.group;
        await screwCtrl.runScrewStep(SCREW_TARGETS[step.id], {
          label: screwLabels[step.id],
          parentGroup,
        });
      }
    }

    if (part) part.installed = true;
    if (step.custom !== 'power') {
      sfx.chime();
      ui.toast(`✓ ${PARTS_INFO[step.id].name} installed!`);
    }
    ui.renderCard(step.id, { kicker: `Step ${stepIndex + 1} of ${BUILD_STEPS.length}`, done: true });

    stepIndex += 1;
    enterPickPhase();
  }

  function enterExplore() {
    state = 'explore';
    slotCtrl.clear();
    clearGhost();
    ui.el.tray.classList.add('hidden');
    ui.el.main.classList.remove('hidden');
    ui.el.explode.classList.remove('hidden');
    ui.setMainButton('↺ Build again', false);
    ui.setHint('🔍 Click any part to inspect it again. Try 💥 Explode to see how it all fits together!');
    flyCam(...OVERVIEW_CAM, 1200);
    ui.renderCard('case', { kicker: 'Explore mode' });
    ui.renderList(stepIndex, state);
    ui.setProgress(BUILD_STEPS.length, state);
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
    stepIndex = 0;
    ui.renderCard('case', { kicker: 'Ready to build' });
    if (openPartPicker) {
      openPartPicker('case', () => enterPickPhase());
    } else {
      enterPickPhase();
    }
  }

  function mainAction() {
    if (state === 'intro') return start();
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

  // Explore-mode part inspection
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downAt = null;

  function setPointer(e) {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
  }

  function exploreTargets() {
    return [
      caseGroup,
      ...Object.values(parts)
        .filter((p) => p.installed && p.id !== 'cables')
        .map((p) => p.group),
    ];
  }

  renderer.domElement.addEventListener('pointerdown', (e) => {
    downAt = [e.clientX, e.clientY];
  });
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (state !== 'explore') return;
    setPointer(e);
    renderer.domElement.style.cursor = raycaster.intersectObjects(exploreTargets(), true).length ? 'pointer' : '';
  });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (state !== 'explore') return;
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
    setPointer(e);
    const hit = raycaster.intersectObjects(exploreTargets(), true)[0];
    if (!hit) return;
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
  ui.el.view.onclick = () => {
    const step = BUILD_STEPS[Math.min(stepIndex, BUILD_STEPS.length - 1)];
    flyCam(...(state === 'place' && step ? step.cam : OVERVIEW_CAM));
  };
  ui.el.cardToggle.onclick = () => ui.el.card.classList.toggle('hidden');
  ui.el.explode.onclick = toggleExplode;

  function update(dt, time) {
    ghostMat.opacity = slotHovered
      ? 0.44 + 0.14 * Math.sin(time * 8)
      : 0.14 + 0.2 * (0.5 + 0.5 * Math.sin(time * 4));

    const awaitingPower = state === 'place' && BUILD_STEPS[stepIndex]?.custom === 'power';
    pbRing.material.emissiveIntensity = awaitingPower
      ? (slotHovered ? 2.4 : 1.1 + Math.sin(time * 5))
      : rgbLevel > 0.5
        ? 2.1
        : 0.35;

    rotors.forEach((r) => (r.rotation.z += fanSpeed * dt));
    const isSolid = rgbTheme.mode === 'solid';
    rgbMats.forEach((m) => {
      const hue = isSolid ? rgbTheme.hue : (time * 0.07 + m.userData.off) % 1;
      m.emissive.setHSL(hue, 0.92, 0.56);
      m.emissiveIntensity = rgbLevel;
    });
    rgbHalos.forEach((s) => {
      const hue = isSolid ? rgbTheme.hue : (time * 0.07 + s.userData.off) % 1;
      s.material.color.setHSL(hue, 0.95, 0.6);
      s.material.opacity = haloOpacity;
    });
    if (rgbLevel > 0.5) {
      glowA.color.setHSL(isSolid ? rgbTheme.hue : (time * 0.07) % 1, 1, 0.6);
      glowB.color.setHSL(isSolid ? rgbTheme.hue : (time * 0.07 + 0.4) % 1, 1, 0.6);
    }
    if (highlight) highlight.update();
    screwCtrl.update(time);
  }

  function setRgbTheme(theme) {
    rgbTheme = theme || { mode: 'rainbow' };
  }

  ui.renderList(0, 'await');
  return { update, setRgbTheme };
}
