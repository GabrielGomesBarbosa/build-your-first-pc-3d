/**
 * Build sequence, camera presets, and world-space layout coordinates.
 */
export const MBP = new THREE.Vector3(-1.58, 0.13, -0.975);

/** Converts motherboard-local coordinates to world coordinates. */
export const toWorld = (x, y, z) => new THREE.Vector3(MBP.x + x, MBP.y + y, MBP.z + z);

export const OVERVIEW_CAM = [[4.8, 3.9, 5.7], [-0.55, 0.55, -0.25]];

export const BUILD_STEPS = [
  { id: 'mb', action: 'Install motherboard', spawn: [1.2, 1.6, 1.4], rot: [0.35, -0.5, 0.15], lift: 0.6, cam: [[3.2, 4.6, 4.4], [-1.4, 0.2, -0.9]] },
  { id: 'cpu', action: 'Place the CPU', spawn: [0.3, 0.9, 0.5], rot: [0.6, 0.8, 0.2], lift: 0.35, cam: [[0.4, 2.4, 0.9], [-1.53, 0.25, -1.72]] },
  { id: 'paste', action: 'Apply thermal paste', spawn: [0.5, 0.9, 0.5], rot: [0.4, 0, 0.5], cam: [[-0.53, 1.65, -0.72], [-1.53, 0.25, -1.72]], custom: 'paste' },
  { id: 'cooler', action: 'Mount the cooler', spawn: [0.9, 0.9, 1.0], rot: [0.2, 0.6, 0.1], lift: 0.5, cam: [[1.3, 2.9, 1.7], [-1.4, 0.8, -1.6]] },
  { id: 'ram', action: 'Insert the RAM', spawn: [0.5, 0.9, 0.4], rot: [0.3, 0.5, 0.2], cam: [[0.8, 2.3, 0.4], [-0.8, 0.45, -1.7]], custom: 'ram' },
  { id: 'ssd', action: 'Plug in the SSD', spawn: [0.4, 0.9, 0.6], rot: [0.5, 0.7, 0.2], lift: 0.3, cam: [[-0.3, 2.0, 1.3], [-1.7, 0.2, -0.55]] },
  { id: 'gpu', action: 'Install graphics card', spawn: [0.6, 1.4, 1.4], rot: [0.25, -0.4, 0.1], lift: 0.55, cam: [[1.6, 2.7, 3.1], [-1.4, 0.7, -0.8]] },
  { id: 'psu', action: 'Install power supply', spawn: [1.2, 1.4, 0.6], rot: [0.2, 0.6, 0.1], lift: 0.6, cam: [[1.4, 3.0, 4.8], [-1.6, 0.5, 1.4]] },
  { id: 'cables', action: 'Connect the cables', cam: [[2.8, 4.4, 4.6], [-1.2, 0.5, -0.3]], custom: 'cables' },
  { id: 'power', action: '⏻ Power ON', cam: [[4.8, 3.9, 5.7], [-0.55, 0.55, -0.25]], custom: 'power' },
];
