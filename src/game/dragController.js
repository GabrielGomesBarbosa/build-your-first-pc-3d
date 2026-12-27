import { ease, tween } from '../core/tween.js';

/**
 * Handles manual 3D drag-and-snap of the active floating part on a horizontal plane.
 * Keeps OrbitControls paused while dragging so camera movement never fights part placement.
 */
export function createDragController({ camera, renderer, controls }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hitPoint = new THREE.Vector3();
  const grabOffset = new THREE.Vector3();
  const uprightQuat = new THREE.Quaternion();

  let active = false;
  let dragging = false;
  let config = null; // { obj, homePos, homeRot, targetPos, lift, snapRadius, onHover, onProximity, onSnap, onCancel }
  let downAt = null;
  let moved = false;

  function updatePointer(e) {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
  }

  function horizontalDist(a, b) {
    return Math.hypot(a.x - b.x, a.z - b.z);
  }

  function getProximity() {
    if (!config) return 0;
    const d = horizontalDist(config.obj.position, config.targetPos);
    const maxD = Math.max(config.snapRadius * 2.6, 0.8);
    return Math.max(0, Math.min(1, 1 - d / maxD));
  }

  function onPointerDown(e) {
    if (!active || !config) return;
    downAt = [e.clientX, e.clientY];
    moved = false;
    updatePointer(e);

    const hits = raycaster.intersectObject(config.obj, true);
    if (!hits.length) return;

    dragging = true;
    controls.enabled = false;
    renderer.domElement.style.cursor = 'grabbing';

    // Horizontal drag plane hovering comfortably above the target slot
    const planeY = config.targetPos.y + Math.max(config.lift || 0.45, 0.45);
    dragPlane.set(new THREE.Vector3(0, 1, 0), -planeY);
    if (raycaster.ray.intersectPlane(dragPlane, hitPoint)) {
      grabOffset.set(config.obj.position.x - hitPoint.x, 0, config.obj.position.z - hitPoint.z);
    } else {
      grabOffset.set(0, 0, 0);
    }

    if (renderer.domElement.setPointerCapture) {
      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {}
    }
  }

  function onPointerMove(e) {
    if (!active || !config) return;
    updatePointer(e);

    if (!dragging) {
      const hovered = raycaster.intersectObject(config.obj, true).length > 0;
      renderer.domElement.style.cursor = hovered ? 'grab' : '';
      if (config.onHover) config.onHover(hovered);
      return;
    }

    if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) {
      moved = true;
    }

    if (!raycaster.ray.intersectPlane(dragPlane, hitPoint)) return;

    const planeY = -dragPlane.constant;
    const nextX = hitPoint.x + grabOffset.x;
    const nextZ = hitPoint.z + grabOffset.z;
    // Clamp softly within the workbench area so a part can never be lost offscreen
    config.obj.position.set(
      Math.max(-4.5, Math.min(4.2, nextX)),
      planeY,
      Math.max(-3.6, Math.min(3.6, nextZ))
    );

    // Smoothly level the part upright as it approaches the slot
    const dist = horizontalDist(config.obj.position, config.targetPos);
    const inZone = dist <= config.snapRadius;
    const levelFactor = Math.max(0, Math.min(1, 1 - dist / (config.snapRadius * 2.5)));
    const startQuat = new THREE.Quaternion().setFromEuler(config.homeRot);
    config.obj.quaternion.slerpQuaternions(startQuat, uprightQuat, levelFactor);

    if (config.onProximity) config.onProximity(getProximity(), inZone);
  }

  function onPointerUp(e) {
    if (!dragging || !config) return;
    dragging = false;
    controls.enabled = true;
    renderer.domElement.style.cursor = '';

    if (renderer.domElement.releasePointerCapture) {
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {}
    }

    const current = config;
    const dist = horizontalDist(current.obj.position, current.targetPos);

    // Simple click without dragging also works cleanly (friendly fallback)
    if (!moved) {
      if (current.onClickFallback) current.onClickFallback();
      return;
    }

    if (dist <= current.snapRadius) {
      clear();
      if (current.onSnap) current.onSnap();
    } else {
      // Gently glide back to home position (no stress, no punishment)
      if (current.onProximity) current.onProximity(0, false);
      const fromPos = current.obj.position.clone();
      const fromQuat = current.obj.quaternion.clone();
      const homeQuat = new THREE.Quaternion().setFromEuler(current.homeRot);
      tween(
        380,
        (k) => {
          if (!active || config !== current) return;
          current.obj.position.lerpVectors(fromPos, current.homePos, k);
          current.obj.quaternion.slerpQuaternions(fromQuat, homeQuat, k);
        },
        ease.outCubic
      );
      if (current.onCancel) current.onCancel();
    }
  }

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointercancel', onPointerUp);

  function enable(nextConfig) {
    config = nextConfig;
    active = true;
    dragging = false;
  }

  function clear() {
    active = false;
    dragging = false;
    config = null;
    controls.enabled = true;
    renderer.domElement.style.cursor = '';
  }

  return {
    enable,
    clear,
    isDragging: () => dragging,
    isActive: () => active,
  };
}
