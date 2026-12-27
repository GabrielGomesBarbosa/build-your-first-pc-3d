/**
 * Structured component catalog (Phase 1 foundation).
 * Ready to expand with multiple real/inspired models and Phase 3 `.glb` asset paths.
 */

export const PARTS_CATALOG = {
  mb: [
    {
      id: 'mb-arcade-b760',
      category: 'mb',
      brand: 'ARCADE',
      name: 'B760 PRO GAMING',
      socket: 'LGA1700',
      ramType: 'DDR5',
      formFactor: 'ATX',
      tdp: 25,
      modelType: 'procedural',
      glbPath: null,
    },
  ],
  cpu: [
    {
      id: 'cpu-core-i7',
      category: 'cpu',
      brand: 'CORE',
      name: 'i7 8C/16T · 4.8 GHz',
      socket: 'LGA1700',
      tdp: 125,
      modelType: 'procedural',
      glbPath: null,
    },
  ],
  ram: [
    {
      id: 'ram-ddr5-32',
      category: 'ram',
      brand: 'ARCADE',
      name: '32 GB DDR5-6000 (2×16 GB)',
      ramType: 'DDR5',
      capacityGB: 32,
      tdp: 10,
      modelType: 'procedural',
      glbPath: null,
    },
  ],
  ssd: [
    {
      id: 'ssd-nvme-2tb',
      category: 'ssd',
      brand: 'ARCADE',
      name: '2 TB M.2 NVMe Gen4',
      interface: 'M.2 NVMe',
      capacityGB: 2000,
      tdp: 8,
      modelType: 'procedural',
      glbPath: null,
    },
  ],
  cooler: [
    {
      id: 'cooler-icetower',
      category: 'cooler',
      brand: 'ICE·TOWER',
      name: 'Dual-Pipe Air Cooler',
      sockets: ['LGA1700', 'AM5'],
      tdp: 8,
      modelType: 'procedural',
      glbPath: null,
    },
  ],
  gpu: [
    {
      id: 'gpu-rtx-stealth',
      category: 'gpu',
      brand: 'ARCADE RTX',
      name: 'RTX Stealth Black',
      shroudColor: 0x1d222b,
      backplateColor: 0x3f4652,
      swatch: '#1d222b',
      tdp: 285,
      modelType: 'procedural',
      glbPath: null,
    },
    {
      id: 'gpu-rtx-arctic',
      category: 'gpu',
      brand: 'ARCADE RTX',
      name: 'RTX Arctic White',
      shroudColor: 0xd8dee9,
      backplateColor: 0xc2cad6,
      swatch: '#e5e9f0',
      tdp: 285,
      modelType: 'procedural',
      glbPath: null,
    },
    {
      id: 'gpu-rtx-cyber',
      category: 'gpu',
      brand: 'ARCADE RTX',
      name: 'RTX Cyber Cyan',
      shroudColor: 0x0e5668,
      backplateColor: 0x173240,
      swatch: '#06b6d4',
      tdp: 285,
      modelType: 'procedural',
      glbPath: null,
    },
  ],
  psu: [
    {
      id: 'psu-750g',
      category: 'psu',
      brand: 'SUPERNOVA',
      name: '750W 80+ Gold Modular',
      wattage: 750,
      efficiency: '80+ Gold',
      modelType: 'procedural',
      glbPath: null,
    },
  ],
  case: [
    {
      id: 'case-mid-tower',
      category: 'case',
      brand: 'ARCADE',
      name: 'Glass Mid-Tower ATX',
      supportedFormFactors: ['ATX', 'mATX', 'ITX'],
      modelType: 'procedural',
      glbPath: null,
    },
  ],
};

export const CABLE_THEMES = [
  { id: 'carbon', name: 'Carbon Black', colorA: 0x171a21, colorB: 0x222732, comb: 0x3a414f, swatch: '#222732' },
  { id: 'arctic', name: 'Arctic White', colorA: 0xdce2ec, colorB: 0xc4ccd9, comb: 0x1e2430, swatch: '#e2e8f0' },
  { id: 'cyan', name: 'Neon Cyan', colorA: 0x06b6d4, colorB: 0x0e7490, comb: 0x171b24, swatch: '#06b6d4' },
  { id: 'crimson', name: 'Crimson Red', colorA: 0xdc2626, colorB: 0x991b1b, comb: 0x171b24, swatch: '#dc2626' },
];

export const RGB_THEMES = [
  { id: 'rainbow', name: 'Rainbow', mode: 'rainbow', swatch: 'linear-gradient(135deg,#00e5ff,#a855f7,#f472b6)' },
  { id: 'cyan', name: 'Ice Cyan', mode: 'solid', hue: 0.52, swatch: '#00e5ff' },
  { id: 'purple', name: 'Vaporwave', mode: 'solid', hue: 0.78, swatch: '#a855f7' },
  { id: 'emerald', name: 'Emerald', mode: 'solid', hue: 0.39, swatch: '#22c55e' },
];

export function getCatalogItem(category, id) {
  const list = PARTS_CATALOG[category] || [];
  return list.find((item) => item.id === id) || list[0] || null;
}
