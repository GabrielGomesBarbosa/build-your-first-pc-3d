import { CABLE_THEMES, PARTS_CATALOG, RGB_THEMES, getCatalogItem } from '../config/catalog.js';
import { checkCompatibility } from './compatibility.js';

/**
 * Compact live customizer popover for GPU finish, sleeved cable color, RGB theme,
 * and live compatibility/wattage readout powered by the Phase 1 catalog.
 */
export function createStyleCustomizer({ gpuGroup, cablesGroup, onRgbThemeChange }) {
  const btn = document.getElementById('btnStyle');
  const panel = document.getElementById('stylePanel');

  const selected = {
    gpu: PARTS_CATALOG.gpu[0].id,
    cable: CABLE_THEMES[0].id,
    rgb: RGB_THEMES[0].id,
  };

  function currentBuild() {
    return {
      mb: PARTS_CATALOG.mb[0],
      cpu: PARTS_CATALOG.cpu[0],
      ram: PARTS_CATALOG.ram[0],
      ssd: PARTS_CATALOG.ssd[0],
      cooler: PARTS_CATALOG.cooler[0],
      gpu: getCatalogItem('gpu', selected.gpu),
      psu: PARTS_CATALOG.psu[0],
      case: PARTS_CATALOG.case[0],
    };
  }

  function applyGpu(id) {
    selected.gpu = id;
    const item = getCatalogItem('gpu', id);
    if (gpuGroup.userData.setFinish) gpuGroup.userData.setFinish(item);
    render();
  }

  function applyCable(id) {
    selected.cable = id;
    const theme = CABLE_THEMES.find((t) => t.id === id) || CABLE_THEMES[0];
    if (cablesGroup.userData.setTheme) cablesGroup.userData.setTheme(theme);
    render();
  }

  function applyRgb(id) {
    selected.rgb = id;
    const theme = RGB_THEMES.find((t) => t.id === id) || RGB_THEMES[0];
    if (onRgbThemeChange) onRgbThemeChange(theme);
    render();
  }

  function swatchGroup(title, items, activeId, onPick) {
    const wrap = document.createElement('div');
    wrap.className = 'style-group';
    wrap.innerHTML = `<div class="style-label">${title}</div>`;
    const row = document.createElement('div');
    row.className = 'style-swatches';
    items.forEach((item) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `style-swatch${item.id === activeId ? ' active' : ''}`;
      b.title = item.name;
      b.innerHTML = `<span class="swatch-dot" style="background:${item.swatch}"></span><span>${item.name.replace(/^RTX /, '')}</span>`;
      b.onclick = () => onPick(item.id);
      row.appendChild(b);
    });
    wrap.appendChild(row);
    return wrap;
  }

  function render() {
    panel.innerHTML = '';
    const header = document.createElement('div');
    header.className = 'style-header';
    header.innerHTML = '<span>🎨 Customize Build</span>';
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'style-close';
    close.textContent = '×';
    close.onclick = () => panel.classList.add('hidden');
    header.appendChild(close);
    panel.appendChild(header);

    panel.appendChild(swatchGroup('GPU Finish', PARTS_CATALOG.gpu, selected.gpu, applyGpu));
    panel.appendChild(swatchGroup('Sleeved Cables', CABLE_THEMES, selected.cable, applyCable));
    panel.appendChild(swatchGroup('RGB Lighting', RGB_THEMES, selected.rgb, applyRgb));

    const build = currentBuild();
    const check = checkCompatibility(build);
    const foot = document.createElement('div');
    foot.className = 'style-compat';
    foot.textContent = check.ok
      ? `✓ Compatible · ~${check.estimatedWatts}W / ${build.psu.wattage}W PSU`
      : `⚠ ${check.issues[0].message}`;
    panel.appendChild(foot);
  }

  btn.onclick = () => {
    const opening = panel.classList.contains('hidden');
    if (opening) render();
    panel.classList.toggle('hidden');
  };

  render();
  return { selected };
}
