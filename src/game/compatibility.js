/**
 * Lightweight hardware compatibility validator (Phase 1 foundation).
 * Returns structured warnings/errors without blocking relaxed learning mode.
 */
export function estimateWattage(build = {}) {
  const baseSystem = 45;
  return (
    baseSystem +
    (build.cpu?.tdp || 0) +
    (build.gpu?.tdp || 0) +
    (build.ram?.tdp || 0) +
    (build.ssd?.tdp || 0) +
    (build.cooler?.tdp || 0) +
    (build.mb?.tdp || 0)
  );
}

export function checkCompatibility(build = {}) {
  const issues = [];
  const { mb, cpu, ram, cooler, psu, case: pcCase } = build;

  if (mb && cpu && mb.socket !== cpu.socket) {
    issues.push({
      level: 'error',
      part: 'cpu',
      message: `CPU socket (${cpu.socket}) does not match motherboard (${mb.socket}).`,
    });
  }

  if (mb && ram && mb.ramType !== ram.ramType) {
    issues.push({
      level: 'error',
      part: 'ram',
      message: `RAM type (${ram.ramType}) does not match motherboard (${mb.ramType}).`,
    });
  }

  if (mb && pcCase && !pcCase.supportedFormFactors.includes(mb.formFactor)) {
    issues.push({
      level: 'error',
      part: 'mb',
      message: `Motherboard (${mb.formFactor}) does not fit in this case.`,
    });
  }

  if (cooler && cpu && !cooler.sockets.includes(cpu.socket)) {
    issues.push({
      level: 'error',
      part: 'cooler',
      message: `Cooler does not support socket ${cpu.socket}.`,
    });
  }

  const estW = estimateWattage(build);
  if (psu && psu.wattage < estW) {
    issues.push({
      level: 'error',
      part: 'psu',
      message: `PSU (${psu.wattage}W) is below estimated system draw (${estW}W).`,
    });
  } else if (psu && psu.wattage < estW * 1.2) {
    issues.push({
      level: 'warning',
      part: 'psu',
      message: `PSU headroom is tight (${psu.wattage}W for ~${estW}W estimated).`,
    });
  }

  return {
    ok: !issues.some((i) => i.level === 'error'),
    estimatedWatts: estW,
    issues,
  };
}
