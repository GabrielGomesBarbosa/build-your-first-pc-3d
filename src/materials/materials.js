import {
  createBrushedMetalTextures,
  createCuttingMatTextures,
  createGlowSpriteTexture,
  createMotherboardBackTextures,
  createPCBTextures,
  createPowderCoatTextures,
  createVentMeshTexture,
  createWoodTextures,
} from './textures.js';

/**
 * Shared PBR material library and RGB material registry.
 */
export function createMaterials() {
  const mbTex = createPCBTextures({ variant: 'mb', seed: 17 });
  const mbBackTex = createMotherboardBackTextures({ seed: 77 });
  const gpuPcbTex = createPCBTextures({
    w: 1024,
    h: 512,
    variant: 'gpu',
    baseColor: '#121821',
    traceColor: '#243447',
    seed: 29,
  });
  const aluTex = createBrushedMetalTextures({ baseHex: '#c6ccd5', contrast: 22, seed: 5 });
  const gunTex = createBrushedMetalTextures({ baseHex: '#3f4652', contrast: 20, seed: 8 });
  const steelTex = createBrushedMetalTextures({ baseHex: '#8f98a6', contrast: 18, seed: 12 });
  const caseCoat = createPowderCoatTextures({ baseHex: '#232832', seed: 21 });
  const caseFloorCoat = createPowderCoatTextures({ baseHex: '#181c24', seed: 22 });
  const shroudCoat = createPowderCoatTextures({ baseHex: '#1d222b', seed: 23 });
  const woodTex = createWoodTextures({ seed: 42 });
  const matTex = createCuttingMatTextures();
  const ventTex = createVentMeshTexture();

  const std = (color, opts = {}) =>
    new THREE.MeshStandardMaterial(
      Object.assign({ color, roughness: 0.48, metalness: 0.18, envMapIntensity: 0.72 }, opts)
    );

  const materials = {
    pcb: new THREE.MeshStandardMaterial({
      map: mbTex.map,
      bumpMap: mbTex.bumpMap,
      bumpScale: 0.008,
      roughnessMap: mbTex.roughnessMap,
      roughness: 0.68,
      metalness: 0.25,
      envMapIntensity: 0.7,
    }),
    pcbBack: new THREE.MeshStandardMaterial({
      map: mbBackTex.map,
      bumpMap: mbBackTex.bumpMap,
      bumpScale: 0.009,
      roughnessMap: mbBackTex.roughnessMap,
      roughness: 0.66,
      metalness: 0.28,
      envMapIntensity: 0.72,
    }),
    gpuPcb: new THREE.MeshStandardMaterial({
      map: gpuPcbTex.map,
      bumpMap: gpuPcbTex.bumpMap,
      bumpScale: 0.006,
      roughnessMap: gpuPcbTex.roughnessMap,
      roughness: 0.62,
      metalness: 0.3,
      envMapIntensity: 0.75,
    }),
    slot: std(0x252a34, { roughness: 0.52, metalness: 0.1 }),
    slotLight: std(0x646e7d, { roughness: 0.5, metalness: 0.1 }),
    black: std(0x13161c, { roughness: 0.52, metalness: 0.15 }),
    matte: std(0x101217, { roughness: 0.86, metalness: 0.05 }),
    gun: new THREE.MeshStandardMaterial({
      map: gunTex.map,
      bumpMap: gunTex.bumpMap,
      bumpScale: 0.005,
      roughnessMap: gunTex.roughnessMap,
      roughness: 0.36,
      metalness: 0.86,
      envMapIntensity: 0.85,
    }),
    alu: new THREE.MeshStandardMaterial({
      map: aluTex.map,
      bumpMap: aluTex.bumpMap,
      bumpScale: 0.004,
      roughnessMap: aluTex.roughnessMap,
      roughness: 0.28,
      metalness: 0.94,
      envMapIntensity: 0.92,
    }),
    steel: new THREE.MeshStandardMaterial({
      map: steelTex.map,
      bumpMap: steelTex.bumpMap,
      bumpScale: 0.004,
      roughness: 0.34,
      metalness: 0.9,
      envMapIntensity: 0.88,
    }),
    gold: std(0xdca83b, { roughness: 0.22, metalness: 1.0, envMapIntensity: 1.05 }),
    copper: std(0xc96e3c, { roughness: 0.24, metalness: 0.98, envMapIntensity: 1.0 }),
    green: std(0x2a6640, { roughness: 0.56, metalness: 0.12 }),
    blade: std(0x282d37, { roughness: 0.36, metalness: 0.16 }),
    caseM: new THREE.MeshStandardMaterial({
      map: caseCoat.map,
      bumpMap: caseCoat.bumpMap,
      bumpScale: 0.004,
      roughness: 0.44,
      metalness: 0.62,
      envMapIntensity: 0.78,
    }),
    caseFloor: new THREE.MeshStandardMaterial({
      map: caseFloorCoat.map,
      bumpMap: caseFloorCoat.bumpMap,
      bumpScale: 0.004,
      roughness: 0.56,
      metalness: 0.48,
      envMapIntensity: 0.65,
    }),
    vent: new THREE.MeshStandardMaterial({
      map: ventTex,
      roughness: 0.55,
      metalness: 0.5,
      envMapIntensity: 0.55,
    }),
    shroud: new THREE.MeshStandardMaterial({
      map: shroudCoat.map,
      bumpMap: shroudCoat.bumpMap,
      bumpScale: 0.004,
      roughness: 0.38,
      metalness: 0.55,
      envMapIntensity: 0.8,
    }),
    chip: std(0x101318, { roughness: 0.36, metalness: 0.2 }),
    paste: std(0xa8b0bb, { roughness: 0.26, metalness: 0.45 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xaac4f0,
      transparent: true,
      opacity: 0.14,
      roughness: 0.04,
      metalness: 0.08,
      reflectivity: 0.9,
      depthWrite: false,
    }),
    cable: std(0x16191f, { roughness: 0.82, metalness: 0.04 }),
    deskWood: new THREE.MeshStandardMaterial({
      map: woodTex.map,
      bumpMap: woodTex.bumpMap,
      bumpScale: 0.012,
      roughnessMap: woodTex.roughnessMap,
      roughness: 0.78,
      metalness: 0.02,
      envMapIntensity: 0.35,
    }),
    cuttingMat: new THREE.MeshStandardMaterial({
      map: matTex.map,
      bumpMap: matTex.bumpMap,
      bumpScale: 0.006,
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.25,
    }),
    rubberFoot: std(0x0c0e12, { roughness: 0.92, metalness: 0 }),
    screwMetal: std(0xbfc7d4, { roughness: 0.22, metalness: 0.96, envMapIntensity: 0.95 }),
    toolHandleRed: std(0xc02929, { roughness: 0.55, metalness: 0.05 }),
    toolHandleBlack: std(0x1a1d24, { roughness: 0.85, metalness: 0.02 }),
    thermalPad: std(0xd98a7c, { roughness: 0.75, metalness: 0.0 }),
  };

  const rgbMats = [];
  const rgbHalos = [];
  const glowTex = createGlowSpriteTexture();

  function createRGBMat(offset = 0) {
    const m = new THREE.MeshStandardMaterial({
      color: 0x181a1f,
      emissive: 0x00e5ff,
      emissiveIntensity: 0.12,
      roughness: 0.3,
    });
    m.userData.off = offset;
    rgbMats.push(m);
    return m;
  }

  function createRGBHalo(size = 1.2, offset = 0) {
    const spriteMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(size, size, 1);
    sprite.userData.off = offset;
    rgbHalos.push(sprite);
    return sprite;
  }

  return { materials, rgbMats, rgbHalos, createRGBMat, createRGBHalo };
}
