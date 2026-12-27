import { tween } from './tween.js';

/**
 * Sets up the WebGLRenderer, studio-lit Three.js scene, OrbitControls, and camera flight helper.
 */
export function createScene(stageEl) {
  THREE.ColorManagement.legacyMode = false;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stageEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x161b26, 0.032);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.05, 100);
  camera.position.set(6, 7, 8);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 1.0;
  controls.maxDistance = 15;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.target.set(-1, 0.3, -0.5);

  // Studio workshop lighting: warm key + cool rim + subtle hemisphere bounce
  scene.add(new THREE.HemisphereLight(0xdce8ff, 0x3b2f24, 0.45));

  const keyLight = new THREE.DirectionalLight(0xfff6e8, 1.75);
  keyLight.position.set(4.5, 9.5, 5.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  Object.assign(keyLight.shadow.camera, {
    left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 28,
  });
  keyLight.shadow.bias = -0.00035;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x91b8ff, 0.65);
  rimLight.position.set(-6.5, 4.5, -5);
  scene.add(rimLight);

  const glowA = new THREE.PointLight(0x00e5ff, 0, 7);
  glowA.position.set(-1.5, 1.25, -1.2);
  scene.add(glowA);

  const glowB = new THREE.PointLight(0xa855f7, 0, 7);
  glowB.position.set(1.2, 1.05, 0.6);
  scene.add(glowB);

  function flyCam(pos, target, dur = 1400) {
    const t1 = new THREE.Vector3(...target);
    let p1 = new THREE.Vector3(...pos);
    if (camera.aspect < 1) {
      p1 = t1.clone().add(p1.clone().sub(t1).multiplyScalar(1.55));
    }
    const p0 = camera.position.clone();
    const t0 = controls.target.clone();
    return tween(dur, (k) => {
      camera.position.lerpVectors(p0, p1, k);
      controls.target.lerpVectors(t0, t1, k);
    });
  }

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  return { renderer, scene, camera, controls, glowA, glowB, flyCam };
}
