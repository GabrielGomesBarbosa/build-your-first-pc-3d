/**
 * Build sequence, workspace 3/4 camera presets, and world-space layout coordinates.
 * Camera angles are pulled back slightly for comfortable click-to-install ergonomics.
 */
export const MBP = new THREE.Vector3(-1.58, 0.13, -0.975);

/** Converts motherboard-local coordinates to world coordinates. */
export const toWorld = (x, y, z) => new THREE.Vector3(MBP.x + x, MBP.y + y, MBP.z + z);

export const OVERVIEW_CAM = [[6.8, 4.9, 7.6], [0.4, 0.65, -0.55]];

export const BUILD_STEPS = [
  { id: 'mb', short: 'Board', action: 'Install motherboard', spawn: [1.2, 1.5, 1.3], rot: [0.22, -0.35, 0.08], lift: 0.65, cam: [[3.6, 5.2, 4.9], [-1.35, 0.15, -0.85]] },
  { id: 'cpu', short: 'CPU', action: 'Place the CPU', spawn: [0.25, 1.0, 0.45], rot: [0.3, 0.5, 0.1], lift: 0.45, cam: [[0.9, 3.2, 1.7], [-1.53, 0.22, -1.72]] },
  { id: 'paste', short: 'Paste', action: 'Apply thermal paste', spawn: [0.35, 1.0, 0.35], rot: [0.35, 0, 0.4], cam: [[0.35, 2.7, 0.9], [-1.53, 0.24, -1.72]], custom: 'paste' },
  { id: 'cooler', short: 'Cooler', action: 'Mount the cooler', spawn: [0.7, 1.0, 0.8], rot: [0.15, 0.4, 0.05], lift: 0.55, cam: [[2.1, 3.8, 2.6], [-1.45, 0.75, -1.6]] },
  { id: 'ram', short: 'RAM', action: 'Insert the RAM', spawn: [0.45, 0.95, 0.4], rot: [0.2, 0.35, 0.1], cam: [[1.8, 3.4, 1.6], [-0.82, 0.42, -1.68]], custom: 'ram' },
  { id: 'ssd', short: 'SSD', action: 'Plug in the SSD', spawn: [0.35, 0.95, 0.5], rot: [0.3, 0.45, 0.1], lift: 0.38, cam: [[0.6, 2.9, 2.0], [-1.7, 0.18, -0.55]] },
  { id: 'gpu', short: 'GPU', action: 'Install graphics card', spawn: [0.55, 1.35, 1.2], rot: [0.18, -0.25, 0.05], lift: 0.6, cam: [[2.4, 3.6, 3.9], [-1.4, 0.68, -0.82]] },
  { id: 'psu', short: 'PSU', action: 'Install power supply', spawn: [1.0, 1.3, 0.5], rot: [0.15, 0.4, 0.05], lift: 0.6, cam: [[2.0, 3.6, 5.2], [-1.9, 0.45, 1.55]] },
  { id: 'cables', short: 'Cables', action: 'Connect the cables', cam: [[3.2, 4.9, 5.1], [-1.35, 0.48, -0.25]], custom: 'cables' },
  { id: 'panel', short: 'Panel', action: 'Close side panel', lift: 1.1, cam: [[4.9, 5.6, 6.2], [0.0, 0.9, 0.0]] },
  { id: 'power', short: 'Power', action: '⏻ Power ON', cam: [[6.6, 4.4, 7.2], [0.75, 0.95, -0.35]], custom: 'power' },
];
