/**
 * Handles PC Building Simulator-style slot targeting:
 * highlights the exact target zone on the 3D PC, changes cursor & glow on hover,
 * and fires onInstall when the player clicks the glowing slot directly.
 */
export function createSlotInteraction({ camera, renderer }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  let active = false;
  let targetObj = null;
  let onInstall = null;
  let onHover = null;
  let downAt = null;
  let hovered = false;

  function updatePointer(e) {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
  }

  function isHit(e) {
    if (!targetObj) return false;
    updatePointer(e);
    return raycaster.intersectObject(targetObj, true).length > 0;
  }

  function onPointerDown(e) {
    downAt = [e.clientX, e.clientY];
  }

  function onPointerMove(e) {
    if (!active || !targetObj) return;
    const hit = isHit(e);
    if (hit !== hovered) {
      hovered = hit;
      renderer.domElement.style.cursor = hit ? 'pointer' : '';
      if (onHover) onHover(hit);
    }
  }

  function onPointerUp(e) {
    if (!active || !targetObj) return;
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 7) return;
    if (isHit(e)) {
      const cb = onInstall;
      clear();
      if (cb) cb();
    }
  }

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  function enable(obj, callbacks = {}) {
    targetObj = obj;
    onInstall = callbacks.onInstall || null;
    onHover = callbacks.onHover || null;
    hovered = false;
    active = true;
  }

  function clear() {
    active = false;
    targetObj = null;
    onInstall = null;
    onHover = null;
    if (hovered) {
      hovered = false;
      renderer.domElement.style.cursor = '';
    }
  }

  return {
    enable,
    clear,
    isActive: () => active,
    isHovered: () => hovered,
  };
}
