import { ICONS, APPS_META } from './icons.js';
import { state, saveState } from './store.js';
import { esc, formatTime } from './utils.js';

/* ==========================================================================
   Real-Time Clock & Web Battery Status API
   ========================================================================== */
const batteryInfo = { supported: false, level: 100, charging: false };

export function updateClock() {
  const st = document.getElementById('statusTime');
  if (st) st.textContent = formatTime();
}

function renderBatteryUI() {
  const level = Math.max(1, Math.min(100, Math.round(batteryInfo.level)));
  const charging = !!batteryInfo.charging;

  const wrap = document.getElementById('batteryWrap');
  const fill = document.getElementById('batteryFill');
  if (wrap && fill) {
    fill.style.width = level + '%';
    wrap.classList.toggle('low', !charging && level <= 20);
    wrap.classList.toggle('charging', charging);
    wrap.title = '电量 ' + level + '%' + (charging ? '（充电中）' : '');
  }
}

export function initBattery() {
  if (navigator.getBattery) {
    navigator.getBattery().then((bat) => {
      batteryInfo.supported = true;
      const sync = () => {
        batteryInfo.level = Math.round(bat.level * 100);
        batteryInfo.charging = !!bat.charging;
        renderBatteryUI();
      };
      sync();
      bat.addEventListener('levelchange', sync);
      bat.addEventListener('chargingchange', sync);
    }).catch(() => {
      batteryInfo.supported = false;
      renderBatteryUI();
    });
  } else {
    batteryInfo.supported = false;
    renderBatteryUI();
  }
}

/* ==========================================================================
   Appearance Application
   ========================================================================== */
// 自动检测壁纸亮度，切换深浅色文字
function updateDesktopTextContrast(imgSrc, dimPct) {
  const root = document.documentElement.style;
  const apply = (isDark) => {
    const color = isDark ? '#FFFFFF' : '#1C1C1E';
    const labelColor = isDark ? '#FFFFFF' : '#262628';
    const shadow = isDark ? '0 1px 4px rgba(0, 0, 0, 0.55)' : 'none';
    root.setProperty('--status-text', color);
    root.setProperty('--desktop-label-color', labelColor);
    root.setProperty('--desktop-text-shadow', shadow);
    const home = document.getElementById('homeScreen');
    if (home) home.classList.toggle('dark-wallpaper', isDark);
  };

  if (!imgSrc) {
    // 默认纯白壁纸：只有压暗超过 35% 才变白字
    apply((dimPct || 0) >= 35);
    return;
  }

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 40;
      canvas.height = 40;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, 40, 40);
      const data = ctx.getImageData(0, 0, 40, 40).data;
      let total = 0;
      const pixels = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        // 计算人眼感知亮度 (0~255)
        total += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      }
      const avgLum = total / pixels;
      // 叠加用户设置的壁纸压暗百分比
      const effectiveLum = avgLum * (1 - (dimPct || 0) / 100);
      apply(effectiveLum < 145);
    } catch (e) {
      apply(false);
    }
  };
  img.onerror = () => apply(false);
  img.src = imgSrc;
}

export function applyAppearance() {
  const ap = state.appearance;
  document.documentElement.removeAttribute('data-theme');

  const root = document.documentElement.style;
  root.setProperty('--dock-opacity', ((ap.dockOpacity != null ? ap.dockOpacity : 70) / 100).toFixed(2));
  root.setProperty('--wp-blur', (ap.wpBlur || 0) + 'px');
  root.setProperty('--wp-dim', ((ap.wpDim || 0) / 100).toFixed(2));

  const wpBg = document.getElementById('wallpaperBg');
  if (wpBg) {
    wpBg.className = 'wallpaper-bg';
    if (ap.customHomeWp) {
      wpBg.style.backgroundImage = 'url(' + ap.customHomeWp + ')';
    } else {
      wpBg.style.backgroundImage = '';
      wpBg.style.backgroundColor = '#FFFFFF';
    }
  }

  const home = document.getElementById('homeScreen');
  if (home) {
    home.classList.toggle('hide-labels', !ap.showLabels);
    home.classList.remove('icon-style-card', 'icon-style-glass', 'icon-style-solid');
    home.classList.add('icon-style-' + (ap.iconStyle || 'card'));
  }

  // 自动根据壁纸亮度和压暗值切换文字颜色
  updateDesktopTextContrast(ap.customHomeWp, ap.wpDim);
}
/* ==========================================================================
   Multi-Page 4x6 Desktop, Swipe Navigation & Cross-Page Drag
   ========================================================================== */
let editMode = false;
let currentPage = 0;

export function getEditMode() {
  return editMode;
}

export function setCurrentPage(idx) {
  currentPage = idx;
}

export function getPageCount() {
  let maxP = 0;
  Object.values(state.layout.apps).forEach((p) => {
    if (p && p.zone === 'grid' && typeof p.page === 'number' && p.page > maxP) maxP = p.page;
  });
  return Math.max(1, state.layout.pageCount || 1, maxP + 1);
}

export function cleanupEmptyPages() {
  const usedPages = Array.from(new Set(
    Object.values(state.layout.apps)
      .filter((p) => p && p.zone === 'grid')
      .map((p) => (typeof p.page === 'number' && p.page >= 0) ? p.page : 0)
  )).sort((a, b) => a - b);

  if (usedPages.length === 0) {
    state.layout.pageCount = 1;
    currentPage = 0;
    saveState();
    return;
  }

  const pageMap = {};
  usedPages.forEach((oldP, newIdx) => { pageMap[oldP] = newIdx; });
  Object.values(state.layout.apps).forEach((p) => {
    if (p && p.zone === 'grid') {
      const oldP = (typeof p.page === 'number' && p.page >= 0) ? p.page : 0;
      p.page = pageMap[oldP];
    }
  });
  if (typeof pageMap[currentPage] === 'number') {
    currentPage = pageMap[currentPage];
  } else {
    currentPage = Math.max(0, Math.min(usedPages.length - 1, currentPage));
  }
  state.layout.pageCount = usedPages.length;
  saveState();
}

export function setEditMode(val) {
  editMode = val;
  const home = document.getElementById('homeScreen');
  if (home) home.classList.toggle('edit-mode', editMode);
  if (!editMode) {
    cleanupEmptyPages();
    renderHomeScreen();
  }
}

export function goToPage(idx) {
  const total = getPageCount();
  currentPage = Math.max(0, Math.min(total - 1, idx));
  const track = document.getElementById('pagesTrack');
  if (track) track.style.transform = 'translateX(-' + (currentPage * 100) + '%)';
  renderPageDots();
}

export function renderPageDots() {
  const pill = document.getElementById('pageDotsPill');
  if (!pill) return;
  const hasGridApp = Object.values(state.layout.apps).some((p) => p && p.zone === 'grid');
  const total = hasGridApp ? getPageCount() : 0;
  pill.style.display = total > 0 ? '' : 'none';
  pill.innerHTML = '';
  for (let i = 0; i < total; i++) {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'page-dot' + (i === currentPage ? ' active' : '');
    dot.ariaLabel = '第 ' + (i + 1) + ' 页';
    dot.onclick = () => goToPage(i);
    pill.appendChild(dot);
  }
}

export function renderHomeScreen() {
  const track = document.getElementById('pagesTrack');
  const dock = document.getElementById('dock');
  if (!track || !dock) return;
  const total = getPageCount();
  if (currentPage >= total) currentPage = total - 1;

  track.innerHTML = '';
  dock.innerHTML = '';

  const pageEls = [];
  for (let i = 0; i < total; i++) {
    const pageEl = document.createElement('div');
    pageEl.className = 'desktop-page';
    pageEl.dataset.page = String(i);
    track.appendChild(pageEl);
    pageEls.push(pageEl);
  }

  const dockApps = [];
  Object.keys(APPS_META).forEach((appId) => {
    const pos = state.layout.apps[appId];
    if (!pos) return;
    if (pos.zone === 'dock') {
      dockApps.push({ appId, index: pos.index || 0 });
    } else {
      const pIdx = Math.max(0, Math.min(total - 1, pos.page || 0));
      const el = createAppIconEl(appId);
      el.style.gridColumn = pos.col || 1;
      el.style.gridRow = pos.row || 1;
      pageEls[pIdx].appendChild(el);
    }
  });

  dockApps.sort((a, b) => a.index - b.index).forEach((item) => {
    dock.appendChild(createAppIconEl(item.appId));
  });

  track.style.transform = 'translateX(-' + (currentPage * 100) + '%)';
  renderPageDots();
}

function createAppIconEl(appId) {
  const meta = APPS_META[appId];
  const customIcon = state.appearance.customIcons[appId];
  const el = document.createElement('div');
  el.className = 'app-item';
  el.dataset.appId = appId;
  el.innerHTML =
    '<div class="app-squircle">' +
      (customIcon ? '<img src="' + customIcon + '" alt="' + esc(meta.name) + '">' : ICONS[meta.iconKey]) +
    '</div>' +
    '<div class="app-label">' + esc(meta.name) + '</div>';
  attachAppDragHandlers(el, appId);
  return el;
}

export function initPageSwipe() {
  const vp = document.getElementById('pagesViewport');
  const track = document.getElementById('pagesTrack');
  if (!vp || !track) return;
  let swiping = false;
  let startX = 0, startY = 0, dx = 0;
  let blankTimer = null;

  vp.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.app-item')) return;
    swiping = true;
    startX = e.clientX;
    startY = e.clientY;
    dx = 0;
    track.classList.add('swiping');
    blankTimer = setTimeout(() => {
      swiping = false;
      track.classList.remove('swiping');
      setEditMode(true);
    }, 450);
  });

  vp.addEventListener('pointermove', (e) => {
    if (!swiping) return;
    dx = e.clientX - startX;
    if (Math.abs(dx) > 8 || Math.abs(e.clientY - startY) > 8) clearTimeout(blankTimer);
    const total = getPageCount();
    let offsetPct = (dx / vp.clientWidth) * 100;
    if ((currentPage === 0 && dx > 0) || (currentPage === total - 1 && dx < 0)) {
      offsetPct *= 0.28;
    }
    track.style.transform = 'translateX(' + (-currentPage * 100 + offsetPct) + '%)';
  });

  const endSwipe = () => {
    clearTimeout(blankTimer);
    if (!swiping) return;
    swiping = false;
    track.classList.remove('swiping');
    if (dx < -50 && currentPage < getPageCount() - 1) goToPage(currentPage + 1);
    else if (dx > 50 && currentPage > 0) goToPage(currentPage - 1);
    else goToPage(currentPage);
  };

  vp.addEventListener('pointerup', endSwipe);
  vp.addEventListener('pointercancel', endSwipe);
}

function attachAppDragHandlers(el, appId) {
  let pressTimer = null;
  let edgeTimer = null;
  let edgeDir = 0;
  let dragging = false;
  let startX = 0, startY = 0, offsetX = 0, offsetY = 0;
  let ghost = null;

  function clearEdgeFlip() {
    clearTimeout(edgeTimer);
    edgeTimer = null;
    edgeDir = 0;
  }

  function startDrag(e) {
    dragging = true;
    const rect = el.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;

    ghost = el.cloneNode(true);
    ghost.classList.add('drag-ghost');
    ghost.style.width = rect.width + 'px';
    ghost.style.height = rect.height + 'px';
    ghost.style.left = rect.left + 'px';
    ghost.style.top = rect.top + 'px';
    document.body.appendChild(ghost);
    el.classList.add('dragging-source');
  }

  function checkEdgeFlip(clientX) {
    const vpRect = document.getElementById('pagesViewport').getBoundingClientRect();
    const nearLeft = clientX < vpRect.left + 32 && currentPage > 0;
    const nearRight = clientX > vpRect.right - 32;

    if (nearLeft) {
      if (edgeDir !== -1) {
        clearTimeout(edgeTimer);
        edgeDir = -1;
        edgeTimer = setTimeout(() => {
          goToPage(currentPage - 1);
          edgeDir = 0;
        }, 450);
      }
    } else if (nearRight) {
      if (edgeDir !== 1) {
        clearTimeout(edgeTimer);
        edgeDir = 1;
        edgeTimer = setTimeout(() => {
          const total = getPageCount();
          if (currentPage === total - 1 && total < 6) {
            const hasOtherOnCurrent = Object.keys(state.layout.apps).some((id) => {
              const p = state.layout.apps[id];
              return id !== appId && p && p.zone === 'grid' && (p.page || 0) === currentPage;
            });
            if (!hasOtherOnCurrent) {
              edgeDir = 0;
              return;
            }
            state.layout.pageCount = total + 1;
            const track = document.getElementById('pagesTrack');
            const newPageEl = document.createElement('div');
            newPageEl.className = 'desktop-page';
            newPageEl.dataset.page = String(total);
            track.appendChild(newPageEl);
          }
          goToPage(currentPage + 1);
          edgeDir = 0;
        }, 450);
      }
    } else {
      clearEdgeFlip();
    }
  }

  function commitDrop(clientX, clientY) {
    const dock = document.getElementById('dock');
    const dockRect = dock.getBoundingClientRect();
    dock.classList.remove('drop-active');

    if (clientY >= dockRect.top - 16 && clientY <= dockRect.bottom + 16 && clientX >= dockRect.left && clientX <= dockRect.right) {
      const dockOthers = Object.keys(state.layout.apps).filter((id) => id !== appId && state.layout.apps[id].zone === 'dock');
      if (dockOthers.length < 4) {
        const relX = Math.max(0, Math.min(1, (clientX - dockRect.left) / dockRect.width));
        state.layout.apps[appId] = { zone: 'dock', index: Math.min(3, Math.floor(relX * 4)) };
        normalizeDockIndices();
      }
      cleanupEmptyPages();
      renderHomeScreen();
      return;
    }

    const vpRect = document.getElementById('pagesViewport').getBoundingClientRect();
    if (clientX >= vpRect.left && clientX <= vpRect.right && clientY >= vpRect.top && clientY <= vpRect.bottom) {
      const col = Math.max(1, Math.min(4, Math.floor((clientX - vpRect.left) / (vpRect.width / 4)) + 1));
      const row = Math.max(1, Math.min(6, Math.floor((clientY - vpRect.top) / (vpRect.height / 6)) + 1));
      const oldPos = Object.assign({}, state.layout.apps[appId]);
      const occupant = Object.keys(state.layout.apps).find((id) => {
        const p = state.layout.apps[id];
        return id !== appId && p.zone === 'grid' && (p.page || 0) === currentPage && p.col === col && p.row === row;
      });
      state.layout.apps[appId] = { zone: 'grid', page: currentPage, col, row };
      if (occupant) {
        state.layout.apps[occupant] = oldPos;
        normalizeDockIndices();
      }
      cleanupEmptyPages();
      renderHomeScreen();
      return;
    }

    cleanupEmptyPages();
    renderHomeScreen();
  }

  el.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    e.stopPropagation();
    startX = e.clientX;
    startY = e.clientY;
    dragging = false;

    if (editMode) {
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
    } else {
      pressTimer = setTimeout(() => {
        setEditMode(true);
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
        startDrag(e);
      }, 450);
    }
  });

  el.addEventListener('pointermove', (e) => {
    const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
    if (!dragging) {
      if (editMode && dist > 6) {
        clearTimeout(pressTimer);
        startDrag(e);
      } else if (!editMode && dist > 10) {
        clearTimeout(pressTimer);
      }
    }
    if (dragging && ghost) {
      ghost.style.left = (e.clientX - offsetX) + 'px';
      ghost.style.top = (e.clientY - offsetY) + 'px';
      const dock = document.getElementById('dock');
      const dr = dock.getBoundingClientRect();
      dock.classList.toggle('drop-active', e.clientY >= dr.top - 16 && e.clientY <= dr.bottom + 16);
      checkEdgeFlip(e.clientX);
    }
  });

  const endPointer = (e) => {
    clearTimeout(pressTimer);
    clearEdgeFlip();
    if (dragging) {
      dragging = false;
      if (ghost) { ghost.remove(); ghost = null; }
      el.classList.remove('dragging-source');
      commitDrop(e.clientX, e.clientY);
    } else if (!editMode && Math.hypot(e.clientX - startX, e.clientY - startY) < 10) {
      openApp(appId);
    }
  };

  el.addEventListener('pointerup', endPointer);
  el.addEventListener('pointercancel', endPointer);
}

function normalizeDockIndices() {
  const dockIds = Object.keys(state.layout.apps)
    .filter((id) => state.layout.apps[id].zone === 'dock')
    .sort((a, b) => (state.layout.apps[a].index || 0) - (state.layout.apps[b].index || 0));
  dockIds.forEach((id, i) => { state.layout.apps[id].index = i; });
}

/* ==========================================================================
   App Router (Decoupled Registry)
   ========================================================================== */
let activeApp = null;
const appRenderers = {};
const appCloseHooks = [];

export function registerAppRenderer(appId, renderFn, onCloseFn) {
  appRenderers[appId] = renderFn;
  if (onCloseFn) appCloseHooks.push(onCloseFn);
}

export function openApp(appId) {
  if (editMode) setEditMode(false);
  activeApp = appId;
  appCloseHooks.forEach((fn) => fn());
  const layer = document.getElementById('appLayer');
  layer.setAttribute('aria-hidden', 'false');
  layer.classList.add('open');
  renderActiveApp();
}

export function closeApp() {
  activeApp = null;
  appCloseHooks.forEach((fn) => fn());
  const layer = document.getElementById('appLayer');
  layer.classList.remove('open');
  layer.setAttribute('aria-hidden', 'true');
}

export function renderActiveApp() {
  const fn = appRenderers[activeApp];
  if (fn) fn();
}
