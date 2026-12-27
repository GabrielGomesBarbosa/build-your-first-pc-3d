import { box, cyl } from './primitives.js';

/**
 * Workshop environment: warm oak desk, anti-static green cutting mat,
 * magnetic screw tray, and a precision screwdriver prop.
 */
export function buildWorkbench(materials) {
  const g = new THREE.Group();

  // Warm wooden workbench surface (sized for PC case + peripherals)
  const desk = box(22, 0.18, 13.5, materials.deskWood, 1.6, -0.21, -0.35, 0.02);
  desk.castShadow = false;
  desk.receiveShadow = true;
  g.add(desk);

  // Green anti-static cutting mat sitting on the desk under the PC case
  const mat = box(8.8, 0.03, 6.7, materials.cuttingMat, 0, -0.105, 0, 0.01);
  mat.castShadow = false;
  mat.receiveShadow = true;
  g.add(mat);

  // Magnetic screw tray prop (left of case)
  const tray = new THREE.Group();
  tray.position.set(-3.85, -0.09, 1.35);
  tray.add(cyl(0.38, 0.04, materials.alu, 0, 0.02, 0, 'y', 32));
  tray.add(cyl(0.33, 0.03, materials.gun, 0, 0.035, 0, 'y', 32));
  [
    [-0.12, -0.08], [0.05, 0.14], [0.16, -0.04], [-0.04, 0.04], [0.09, -0.16],
  ].forEach(([sx, sz]) => {
    tray.add(cyl(0.025, 0.05, materials.screwMetal, sx, 0.06, sz, 'y', 8));
  });
  g.add(tray);

  // Precision screwdriver prop (right-front edge of mat)
  const driver = new THREE.Group();
  driver.position.set(-3.65, -0.02, -0.9);
  driver.rotation.y = 0.25;
  driver.add(cyl(0.09, 0.95, materials.toolHandleRed, 0, 0, 0, 'z', 16));
  driver.add(cyl(0.095, 0.25, materials.toolHandleBlack, 0, 0, 0.18, 'z', 16));
  driver.add(cyl(0.095, 0.14, materials.toolHandleBlack, 0, 0, -0.25, 'z', 16));
  driver.add(cyl(0.022, 1.05, materials.screwMetal, 0, 0, -0.98, 'z', 12));
  g.add(driver);

  // Soft shadow catcher far beneath desk
  const shadowFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(45, 45),
    new THREE.ShadowMaterial({ opacity: 0.28 })
  );
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.y = -0.31;
  shadowFloor.receiveShadow = true;
  g.add(shadowFloor);

  return g;
}
