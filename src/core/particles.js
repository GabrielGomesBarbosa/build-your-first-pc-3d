import { ease, tween } from './tween.js';

/**
 * Snap spark particles, shockwave ring, and celebration confetti.
 */
export function createParticles(scene) {
  const V3 = THREE.Vector3;
  const MAXP = 900;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(MAXP * 3).fill(-100);
  const pCol = new Float32Array(MAXP * 3);
  const pBase = new Float32Array(MAXP * 3);
  const pVel = Array.from({ length: MAXP }, () => new V3());
  const pLife = new Float32Array(MAXP);
  const pMax = new Float32Array(MAXP).fill(1);

  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));

  const dotC = document.createElement('canvas');
  dotC.width = dotC.height = 64;
  const ctx = dotC.getContext('2d');
  const gr = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.4, 'rgba(255,255,255,0.6)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 64, 64);

  const points = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({
      size: 0.09,
      map: new THREE.CanvasTexture(dotC),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  points.frustumCulled = false;
  scene.add(points);

  let pNext = 0;
  function emit(pos, count, colors = [0x00e5ff, 0xa855f7, 0xffffff]) {
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const k = (pNext = (pNext + 1) % MAXP);
      pPos[k * 3] = pos.x;
      pPos[k * 3 + 1] = pos.y;
      pPos[k * 3 + 2] = pos.z;
      const a = Math.random() * Math.PI * 2;
      const s = 0.8 + Math.random() * 1.6;
      pVel[k].set(Math.cos(a) * s, 1.2 + Math.random() * 2.2, Math.sin(a) * s);
      pLife[k] = pMax[k] = 0.7 + Math.random() * 0.6;
      c.set(colors[i % colors.length]);
      pBase[k * 3] = c.r;
      pBase[k * 3 + 1] = c.g;
      pBase[k * 3 + 2] = c.b;
    }
  }

  function snapFX(pos) {
    emit(pos.clone().add(new V3(0, 0.05, 0)), 46);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.06, 0.085, 48),
      new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(pos).y += 0.03;
    scene.add(ring);
    tween(
      750,
      (k) => {
        ring.scale.setScalar(1 + k * 13);
        ring.material.opacity = 0.9 * (1 - k);
      },
      ease.outCubic
    ).then(() => {
      scene.remove(ring);
      ring.geometry.dispose();
    });
  }

  // Confetti
  const CONF = 260;
  const confetti = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.07, 0.12),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
    CONF
  );
  confetti.visible = false;
  confetti.frustumCulled = false;
  scene.add(confetti);

  const confData = [];
  const pal = [0x00e5ff, 0xa855f7, 0xf472b6, 0xfacc15, 0x34d399, 0xffffff];
  const color = new THREE.Color();
  for (let i = 0; i < CONF; i++) {
    confetti.setColorAt(i, color.set(pal[i % pal.length]));
    confData.push({ p: new V3(), v: new V3(), r: new THREE.Euler(), w: new V3() });
  }
  let confT = 0;

  function launchConfetti() {
    confData.forEach((d) => {
      d.p.set(-1 + (Math.random() - 0.5) * 5, 3.5 + Math.random() * 2.5, (Math.random() - 0.5) * 4.5);
      d.v.set((Math.random() - 0.5) * 0.6, -0.6 - Math.random() * 0.8, (Math.random() - 0.5) * 0.6);
      d.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      d.w.set(Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 6 - 3);
    });
    confT = 6;
    confetti.visible = true;
  }

  const _m = new THREE.Matrix4();
  const _q = new THREE.Quaternion();
  const _s = new V3(1, 1, 1);

  function update(dt, time) {
    for (let k = 0; k < MAXP; k++) {
      if (pLife[k] <= 0) continue;
      pLife[k] -= dt;
      const v = pVel[k];
      v.y -= 4.5 * dt;
      v.multiplyScalar(0.985);
      pPos[k * 3] += v.x * dt;
      pPos[k * 3 + 1] += v.y * dt;
      pPos[k * 3 + 2] += v.z * dt;
      const f = Math.max(0, pLife[k] / pMax[k]);
      pCol[k * 3] = pBase[k * 3] * f;
      pCol[k * 3 + 1] = pBase[k * 3 + 1] * f;
      pCol[k * 3 + 2] = pBase[k * 3 + 2] * f;
      if (pLife[k] <= 0) pPos[k * 3 + 1] = -100;
    }
    pGeo.attributes.position.needsUpdate = true;
    pGeo.attributes.color.needsUpdate = true;

    if (confT > 0) {
      confT -= dt;
      confData.forEach((d, i) => {
        d.p.addScaledVector(d.v, dt);
        d.p.x += Math.sin(time * 2 + i) * dt * 0.3;
        if (d.p.y < 0.02) {
          d.p.y = 0.02;
          d.v.set(0, 0, 0);
          d.w.set(0, 0, 0);
        }
        d.r.x += d.w.x * dt;
        d.r.y += d.w.y * dt;
        d.r.z += d.w.z * dt;
        _q.setFromEuler(d.r);
        _s.setScalar(Math.min(1, confT));
        _m.compose(d.p, _q, _s);
        confetti.setMatrixAt(i, _m);
      });
      confetti.instanceMatrix.needsUpdate = true;
      if (confT <= 0) confetti.visible = false;
    }
  }

  return { emit, snapFX, launchConfetti, update };
}
