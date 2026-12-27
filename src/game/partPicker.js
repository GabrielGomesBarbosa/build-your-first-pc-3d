import { PARTS_CATALOG } from '../config/catalog.js';
import { PARTS_INFO } from '../config/partsInfo.js';
import { applyVariantToPart, cloneWithUniqueMaterials } from '../materials/applyPartVariant.js';

/**
 * Interactive 3D Part Showroom modal.
 * Lets the player rotate 360°, zoom, compare 2 distinct models for each category,
 * and confirm their choice before installing it on the workbench PC.
 */
export function createPartPicker({ getPreviewSource, getCustomPreview, onConfirm }) {
  const overlay = document.getElementById('pickerOverlay');
  const canvasHost = document.getElementById('pickerStage');
  const titleEl = document.getElementById('pickerTitle');
  const subEl = document.getElementById('pickerSub');
  const optionsEl = document.getElementById('pickerOptions');
  const confirmBtn = document.getElementById('pickerConfirm');
  const closeBtn = document.getElementById('pickerClose');

  let renderer = null;
  let scene = null;
  let camera = null;
  let controls = null;
  let previewObj = null;
  let rafId = null;

  let activeCategory = null;
  let activeItem = null;
  let openCallback = null;

  function ensureRenderer() {
    if (renderer) return;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    canvasHost.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;

    camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.05, 50);
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 0.6;
    controls.maxDistance = 12;

    // Balanced studio showroom 3-point lighting (preserves off-white texture depth)
    scene.add(new THREE.HemisphereLight(0xeef4ff, 0x1e2430, 0.52));
    const key = new THREE.DirectionalLight(0xffffff, 1.25);
    key.position.set(4.5, 6.5, 5.5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x7dd3fc, 0.85);
    rim.position.set(-5, 3, -4);
    scene.add(rim);

    // Subtle glowing turntable ring beneath the preview part
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.18, 64),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.5;
    ring.name = 'showroomRing';
    scene.add(ring);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvasHost);
  }

  function resize() {
    if (!renderer || !canvasHost.clientWidth) return;
    const w = canvasHost.clientWidth;
    const h = canvasHost.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function centerAndFrame(obj) {
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    obj.position.sub(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.4);
    const dist = maxDim * 1.48;
    camera.position.set(dist * 0.78, dist * 0.62, dist * 0.85);
    controls.target.set(0, 0, 0);
    controls.minDistance = maxDim * 0.75;
    controls.maxDistance = maxDim * 4.2;
    controls.update();

    const ring = scene.getObjectByName('showroomRing');
    if (ring) {
      ring.position.y = -size.y / 2 - 0.14;
      const rScale = Math.max(0.35, maxDim * 0.58);
      ring.scale.set(rScale, rScale, 1);
    }
  }

  function loadPreviewMesh(category, item) {
    if (previewObj) {
      scene.remove(previewObj);
      previewObj = null;
    }

    const wrapper = new THREE.Group();
    const customMesh = item?.customModel && getCustomPreview ? getCustomPreview(category, item) : null;

    if (customMesh) {
      customMesh.position.set(0, 0, 0);
      customMesh.rotation.set(0, 0, 0);
      customMesh.scale.setScalar(1);
      customMesh.visible = true;
      wrapper.add(customMesh);
    } else {
      const src = getPreviewSource(category);
      if (!src) return;

      const clone = cloneWithUniqueMaterials(src);
      clone.position.set(0, 0, 0);
      clone.rotation.set(0, 0, 0);
      clone.scale.setScalar(1);
      clone.visible = true;

      // Make cables visible instantly when previewing the cable bundle in the showroom
      if (category === 'cables') {
        clone.traverse((o) => {
          if (o.isMesh && o.geometry?.index) {
            o.geometry.setDrawRange(0, o.geometry.index.count);
          }
          o.visible = true;
        });
      }

      applyVariantToPart(category, clone, item);
      wrapper.add(clone);
    }

    scene.add(wrapper);
    previewObj = wrapper;
    centerAndFrame(wrapper);
  }

  function renderOptions(list) {
    optionsEl.innerHTML = '';
    list.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `picker-option${item.id === activeItem?.id ? ' active' : ''}`;
      btn.innerHTML = `
        <div class="picker-opt-brand">${item.brand}</div>
        <div class="picker-opt-name">${item.name}</div>
        <div class="picker-opt-specs">${item.specs || ''}</div>
      `;
      btn.onclick = () => {
        activeItem = item;
        loadPreviewMesh(activeCategory, item);
        renderOptions(list);
      };
      optionsEl.appendChild(btn);
    });
  }

  function tick() {
    rafId = requestAnimationFrame(tick);
    if (previewObj) {
      previewObj.rotation.y += 0.004;
    }
    controls.update();
    renderer.render(scene, camera);
  }

  function close() {
    overlay.classList.add('hidden');
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function open(category, currentId = null, onDone = null) {
    const list = PARTS_CATALOG[category];
    if (!list || list.length === 0) return false;

    ensureRenderer();
    activeCategory = category;
    activeItem = list.find((i) => i.id === currentId) || list[0];
    openCallback = onDone;

    const info = PARTS_INFO[category] || { icon: '🧩', name: category };
    titleEl.textContent = `${info.icon} Choose your ${info.name}`;
    subEl.textContent = `Drag to rotate 360° · Scroll to zoom · Compare the ${list.length} models`;

    overlay.classList.remove('hidden');
    resize();
    loadPreviewMesh(category, activeItem);
    renderOptions(list);

    if (!rafId) tick();
    return true;
  }

  confirmBtn.onclick = () => {
    const chosen = activeItem;
    const cat = activeCategory;
    const cb = openCallback;
    close();
    if (onConfirm) onConfirm(cat, chosen);
    if (cb) cb(chosen);
  };

  closeBtn.onclick = () => {
    const cb = openCallback;
    close();
    if (cb && activeItem) cb(activeItem);
  };

  return { open, close };
}
