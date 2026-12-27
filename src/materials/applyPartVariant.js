import { applyRealGeometryVariant } from '../models/variants.js';

/**
 * Applies a catalog item's visual finish AND real 3D geometry variant cleanly.
 * Works identically on both the Showroom 3D preview clone and the real workbench PC part.
 */
export function cloneWithUniqueMaterials(group) {
  const clone = group.clone(true);
  clone.traverse((obj) => {
    if (obj.isMesh && obj.material) {
      obj.material = Array.isArray(obj.material)
        ? obj.material.map((m) => m.clone())
        : obj.material.clone();
    }
  });
  return clone;
}

export function applyVariantToPart(category, group, item) {
  if (!group || !item) return;

  // Apply real distinct 3D geometry attachments/materials first
  applyRealGeometryVariant(category, group, item);

  if (category === 'gpu') {
    if (group.userData.setFinish) {
      group.userData.setFinish(item);
      return;
    }
    const f = { shroudColor: item.shroudColor, backplateColor: item.backplateColor };
    group.traverse((o) => {
      if (!o.isMesh || !o.material?.color) return;
      const c = o.material.color.getHex();
      if (c === 0x1d222b || c === 0xdce2ec) o.material.color.setHex(f.shroudColor);
      if (c === 0x3f4652 || c === 0xc2cad6) o.material.color.setHex(f.backplateColor);
    });
    return;
  }

  if (category === 'cables') {
    if (group.userData.setTheme) group.userData.setTheme(item);
    return;
  }

  if (category === 'case') {
    return; // Handled completely by applyRealGeometryVariant (full painted white vs dark powder coat)
  }

  if (category === 'mb') {
    const f = item.finish;
    if (!f) return;
    group.traverse((o) => {
      if (!o.isMesh) return;
      if (Array.isArray(o.material) && o.material[2]) {
        o.material[2].color.setHex(f.pcb);
      } else if (o.material?.metalness > 0.7 && o.material?.roughness < 0.45 && o.material.color) {
        o.material.color.setHex(f.heatsink);
      }
    });
    return;
  }

  if (category === 'cpu') {
    const f = item.finish;
    if (!f) return;
    group.traverse((o) => {
      if (!o.isMesh || !o.material?.color) return;
      if (o.material.metalness > 0.85) o.material.color.setHex(f.ihs);
      else if (o.material.color.getHex() === 0x2a6640 || o.material.color.getHex() === 0x1e40af) {
        o.material.color.setHex(f.substrate);
      }
    });
    return;
  }

  if (category === 'cooler') {
    const f = item.finish;
    if (!f) return;
    group.traverse((o) => {
      if (!o.isMesh || !o.material?.color) return;
      if (o.material.color.getHex() === 0x101217 || o.material.color.getHex() === 0xe2e8f0) {
        o.material.color.setHex(f.top);
      } else if (o.material.metalness > 0.9 && o.material.color.getHex() !== 0xc96e3c) {
        o.material.color.setHex(f.fins);
      }
    });
    return;
  }

  if (category === 'ram') {
    const f = item.finish;
    if (!f) return;
    group.traverse((o) => {
      if (!o.isMesh || !o.material?.color) return;
      if (o.material.metalness > 0.75) o.material.color.setHex(f.spreader);
    });
    return;
  }

  if (category === 'ssd') {
    const f = item.finish;
    if (!f) return;
    let hs = group.getObjectByName('ssdHeatsink');
    if (f.heatsink && !hs) {
      hs = new THREE.Mesh(
        new THREE.RoundedBoxGeometry(0.62, 0.045, 0.21, 2, 0.008),
        new THREE.MeshStandardMaterial({ color: 0x2a3140, roughness: 0.3, metalness: 0.85 })
      );
      hs.name = 'ssdHeatsink';
      hs.position.set(0.03, 0.036, 0);
      group.add(hs);
    } else if (!f.heatsink && hs) {
      group.remove(hs);
    }
    group.traverse((o) => {
      if (o.isMesh && o.geometry?.parameters?.width === 0.8 && o.material?.color) {
        o.material.color.setHex(f.pcb);
      }
    });
    return;
  }

  if (category === 'psu') {
    const f = item.finish;
    if (!f) return;
    group.traverse((o) => {
      if (!o.isMesh || !o.material?.color) return;
      if (o.material.color.getHex() === 0x101217 || o.material.color.getHex() === 0x383f4c) {
        o.material.color.setHex(f.body);
      }
    });
    return;
  }

  if (category === 'panel') {
    const f = item.finish;
    if (!f) return;
    group.traverse((o) => {
      if (o.isMesh && o.material?.transparent) {
        o.material.color.setHex(f.tint);
        o.material.opacity = f.opacity;
        o.material.needsUpdate = true;
      }
    });
  }
}
