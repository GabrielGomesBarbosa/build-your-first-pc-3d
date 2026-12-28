import { MBP, OVERVIEW_CAM, toWorld } from './config/steps.js';
import { createAudio } from './core/audio.js';
import { createParticles } from './core/particles.js';
import { createScene } from './core/scene.js';
import { updateTweens } from './core/tween.js';
import { createMaterials } from './materials/materials.js';
import { buildCables } from './models/cables.js';
import { buildCase, buildSidePanel } from './models/case.js';
import { buildCooler, buildCPU, buildPaste, buildSyringe } from './models/cpuAndCooling.js';
import { buildGPU } from './models/gpu.js';
import { buildRAM, buildRAMStick, buildSSD } from './models/memoryAndStorage.js';
import { buildMotherboard } from './models/motherboard.js';
import { buildMsiB550 } from './models/msiB550.js';
import { buildPeripherals } from './models/peripherals.js';
import { buildPSU } from './models/psu.js';
import { buildWorkbench } from './models/workbench.js';
import { createController } from './game/controller.js';
import { createPartPicker } from './game/partPicker.js';
import { createUI } from './game/ui.js';
import { applyVariantToPart } from './materials/applyPartVariant.js';

const V3 = THREE.Vector3;

// Core systems
const sceneCtx = createScene(document.getElementById('stage'));
const audio = createAudio();
const particles = createParticles(sceneCtx.scene);
const ui = createUI();

// Shared PBR materials & RGB registries
const { materials, rgbMats, rgbHalos, createRGBMat, createRGBHalo } = createMaterials();
const rotors = [];
const buildDeps = { materials, createRGBMat, createRGBHalo, rotors };

// Environment, peripherals & case (case stays hidden until player chooses one in the Showroom!)
sceneCtx.scene.add(buildWorkbench(materials));
const peripherals = buildPeripherals(buildDeps);
sceneCtx.scene.add(peripherals.group);
const { group: caseGroup, powerBtn, pbRing } = buildCase(buildDeps);
caseGroup.visible = false;
sceneCtx.scene.add(caseGroup);

// Installable PC components registry
const parts = {};
function registerPart(id, group, pos, explode) {
  group.userData.partId = id;
  parts[id] = { id, group, pos, explode, installed: false };
}

const b760Mb = buildMotherboard(buildDeps);
const msiB550Mb = buildMsiB550(buildDeps);
msiB550Mb.visible = false;
const mbContainer = new THREE.Group();
mbContainer.add(b760Mb, msiB550Mb);
mbContainer.userData.socketLever = b760Mb.userData.socketLever;
mbContainer.userData.socketFrame = b760Mb.userData.socketFrame;
mbContainer.userData.ramClips = b760Mb.userData.ramClips;

registerPart('mb', mbContainer, MBP.clone(), new V3(0, 0, 0));
registerPart('cpu', buildCPU(buildDeps), toWorld(0.05, 0.06, -0.75), new V3(0, 0.9, 0));
registerPart('paste', buildPaste(buildDeps), toWorld(0.05, 0.12, -0.75), new V3(0, 1.35, 0));
registerPart('cooler', buildCooler(buildDeps), toWorld(0.05, 0.12, -0.75), new V3(0, 2.2, 0));
registerPart('ram', buildRAM(buildDeps), new V3(0, 0, 0), new V3(0.7, 1.3, 0));
registerPart('ssd', buildSSD(buildDeps), toWorld(-0.17, 0.08, 0.42), new V3(0, 1.0, 0.9));
registerPart('gpu', buildGPU(buildDeps), new V3(-1.45, 0.25, MBP.z + 0.05), new V3(0, 1.1, 1.7));
registerPart('psu', buildPSU(buildDeps), new V3(-2.25, 0, 2.05), new V3(0, 0.5, 1.3));
registerPart('cables', buildCables(buildDeps), new V3(0, 0, 0), new V3(0, 0, 0));
registerPart('panel', buildSidePanel(buildDeps), new V3(0, 1.725, 0), new V3(0, 2.8, 0));
const syringe = buildSyringe(buildDeps);

// Track chosen model per category
const chosenVariants = { ram: 'ram-ddr5-stealth' };

const partPicker = createPartPicker({
  getPreviewSource: (category) => {
    if (category === 'case') return caseGroup;
    if (category === 'mb') return b760Mb;
    return parts[category]?.group || null;
  },
  getCustomPreview: (category, item) => {
    if (category === 'mb' && item.customModel === 'msi-b550') {
      return buildMsiB550(buildDeps);
    }
    if (category === 'ram') {
      return buildRAMStick({ ...buildDeps, offset: 0, variantId: item.id });
    }
    return null;
  },
  onConfirm: (category, item) => {
    chosenVariants[category] = item.id;
    if (category === 'mb') {
      const isMsi = item.customModel === 'msi-b550';
      b760Mb.visible = !isMsi;
      msiB550Mb.visible = isMsi;
      if (isMsi) {
        ui.toast('ℹ️ MSI B550 (AM4) selected — showcase model!');
      } else {
        applyVariantToPart('mb', b760Mb, item);
      }
      return;
    }
    if (category === 'ram') return; // Each stick is built with chosenVariants.ram on install!
    const target = category === 'case' ? caseGroup : parts[category]?.group;
    applyVariantToPart(category, target, item);
    if (category === 'case') {
      caseGroup.visible = true;
      audio.sfx.click();
      particles.snapFX(new V3(0, 0.05, 0));
    }
  },
});

// Game controller
const controller = createController({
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
  makeRamStick: (offset = 0) => buildRAMStick({ ...buildDeps, offset, variantId: chosenVariants.ram || 'ram-ddr5-stealth' }),
  openPartPicker: (category, done) => partPicker.open(category, chosenVariants[category], done),
});

// Intro camera glide & render loop
sceneCtx.camera.aspect = innerWidth / innerHeight;
sceneCtx.camera.updateProjectionMatrix();
sceneCtx.flyCam(...OVERVIEW_CAM, 2500);

const clock = new THREE.Clock();
let time = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  time += dt;

  updateTweens(performance.now());
  controller.update(dt, time);
  particles.update(dt, time);
  sceneCtx.controls.update();
  sceneCtx.renderer.render(sceneCtx.scene, sceneCtx.camera);
}

animate();
