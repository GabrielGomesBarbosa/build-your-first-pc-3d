import { PARTS_INFO } from '../config/partsInfo.js';
import { BUILD_STEPS } from '../config/steps.js';

/**
 * Manages HUD elements: info card, step list, progress bar, toast, and buttons.
 */
export function createUI() {
  const $ = (id) => document.getElementById(id);

  const el = {
    card: $('card'),
    main: $('btnMain'),
    hint: $('hint'),
    pastePicker: $('pastePicker'),
    tray: $('partsTray'),
    toast: $('toast'),
    list: $('stepList'),
    prog: $('progress'),
    progT: $('progressText'),
    intro: $('intro'),
    start: $('btnStart'),
    sound: $('btnSound'),
    view: $('btnView'),
    cardToggle: $('btnCard'),
    explode: $('btnExplode'),
  };

  let toastTimer = null;

  function section(icon, title, body) {
    return `<div class="card-section">
      <div class="card-section-title">${icon} ${title}</div>
      <div class="card-section-body">${body}</div>
    </div>`;
  }

  function renderCard(id, { kicker = '', done = false, actions = [] } = {}) {
    const info = PARTS_INFO[id];
    const actionsHtml = actions.length
      ? `<div class="explore-actions">${actions
          .map(
            (a, i) =>
              `<button type="button" class="explore-btn${a.danger ? ' danger' : ''}" data-act="${i}">${a.label}</button>`
          )
          .join('')}</div>`
      : '';
    el.card.innerHTML = `
      <div class="card-header">
        <div class="card-icon">${info.icon}</div>
        <div style="min-width:0">
          <div class="eyebrow">${kicker}</div>
          <div class="card-title">${info.name}</div>
        </div>
        ${done ? '<span class="done-pill">✓ Done</span>' : ''}
      </div>
      <p class="card-summary">${info.one}</p>
      ${actionsHtml}
      ${section('💡', 'Think of it like…', info.like)}
      ${section('⚙️', 'What it actually does', `<ul>${info.does.map((d) => `<li>${d}</li>`).join('')}</ul>`)}
      ${section('🧩', id === 'case' ? 'Why it matters' : 'Why it goes in now', info.why)}
      ${section('⭐', 'Good to know', info.tip)}
    `;
    actions.forEach((a, i) => {
      const btn = el.card.querySelector(`[data-act="${i}"]`);
      if (btn && a.onClick) btn.onclick = a.onClick;
    });
    el.card.classList.remove('hidden');
    el.card.scrollTop = 0;
  }

  function renderList(stepIndex, state, { parts = null, onRowClick = null } = {}) {
    el.list.innerHTML =
      '<div class="eyebrow" style="margin-bottom:8px">Build steps</div>' +
      BUILD_STEPS.map((step, i) => {
        const isRemoved = state === 'explore' && parts && parts[step.id] && !parts[step.id].installed;
        const done = !isRemoved && (i < stepIndex || (i === stepIndex && state === 'done') || state === 'explore');
        const current = i === stepIndex && !done;
        const rowClass = isRemoved ? 'removed' : current ? 'current' : done ? 'done' : 'pending';
        const badgeClass = isRemoved ? 'removed' : done ? 'done' : current ? 'current' : '';
        const clickable = state === 'explore' && onRowClick && step.id !== 'power';
        return `<div class="step-row ${rowClass}${clickable ? ' clickable' : ''}" data-step-id="${step.id}">
          <span class="step-badge ${badgeClass}">${isRemoved ? '!' : done ? '✓' : i + 1}</span>
          <span class="step-label">${PARTS_INFO[step.id].icon} ${PARTS_INFO[step.id].name}</span>
        </div>`;
      }).join('');
    if (state === 'explore' && onRowClick) {
      el.list.querySelectorAll('.step-row.clickable').forEach((row) => {
        row.onclick = () => onRowClick(row.dataset.stepId);
      });
    }
  }

  function setProgress(stepIndex, state) {
    const completed = stepIndex + (state === 'done' || state === 'explore' ? 1 : 0);
    el.prog.style.width = `${(completed / BUILD_STEPS.length) * 100}%`;
    el.progT.textContent =
      state === 'explore'
        ? 'Complete! Explore mode'
        : `Step ${Math.min(Math.max(stepIndex + 1, 0), BUILD_STEPS.length)} of ${BUILD_STEPS.length}`;
  }

  function toast(message) {
    el.toast.innerHTML = `<div class="panel toast-box pop">${message}</div>`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.innerHTML = '';
    }, 2400);
  }

  function setMainButton(label, pulse = true) {
    el.main.textContent = label;
    el.main.classList.toggle('pulse', pulse);
  }

  function renderTray(stepIndex, selectedId, state, onSelect) {
    el.tray.innerHTML = '';
    BUILD_STEPS.forEach((step, i) => {
      const done = i < stepIndex;
      const isNext = i === stepIndex && !done;
      const isSelected = selectedId === step.id && state === 'place';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tray-item${done ? ' done' : ''}${isNext ? ' next' : ''}${isSelected ? ' selected' : ''}`;
      btn.disabled = !isNext || state === 'installing';
      btn.innerHTML = `<span class="tray-icon">${done ? '✓' : PARTS_INFO[step.id].icon}</span><span>${step.short || PARTS_INFO[step.id].name}</span>`;
      btn.onclick = () => onSelect(step.id);
      el.tray.appendChild(btn);
    });
  }

  function setHint(text) {
    el.hint.textContent = text;
  }

  function showPastePicker(activePattern, onSelect) {
    const opts = [
      { id: 'pea', label: '● Pea drop', tip: 'Classic, even pressure' },
      { id: 'cross', label: '✕ X-pattern', tip: 'Great for large IHS' },
      { id: 'spread', label: '■ Full spread', tip: 'Maximum coverage' },
    ];
    el.pastePicker.innerHTML =
      '<span class="paste-picker-label">Pattern:</span>' +
      opts
        .map(
          (o) =>
            `<button type="button" class="paste-opt${o.id === activePattern ? ' active' : ''}" data-pat="${o.id}" title="${o.tip}">${o.label}</button>`
        )
        .join('');
    el.pastePicker.querySelectorAll('.paste-opt').forEach((btn) => {
      btn.onclick = () => {
        const pat = btn.dataset.pat;
        el.pastePicker.querySelectorAll('.paste-opt').forEach((b) => b.classList.toggle('active', b.dataset.pat === pat));
        if (onSelect) onSelect(pat);
      };
    });
    el.pastePicker.classList.remove('hidden');
  }

  function hidePastePicker() {
    el.pastePicker.classList.add('hidden');
  }

  return {
    el,
    renderCard,
    renderList,
    renderTray,
    setProgress,
    toast,
    setMainButton,
    setHint,
    showPastePicker,
    hidePastePicker,
  };
}
