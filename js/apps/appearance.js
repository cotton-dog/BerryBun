import { ICONS, APPS_META } from '../icons.js';
import { state, saveState } from '../store.js';
import { esc, compressImage } from '../utils.js';
import { closeApp, applyAppearance, renderHomeScreen } from '../desktop.js';

export function renderAppearanceApp() {
  const ap = state.appearance;
  const layer = document.getElementById('appLayer');

  const iconCustomRows = Object.keys(APPS_META).map((id) =>
    '<div class="ios-row">' +
      '<span class="ios-row-label">' + esc(APPS_META[id].name) + ' 图标</span>' +
      '<div style="display:flex;align-items:center;gap:8px;">' +
        '<label class="ios-btn ios-btn-secondary ios-btn-sm" style="cursor:pointer;">图片<input type="file" accept="image/*" class="custom-icon-file" data-app-id="' + id + '" style="display:none;"></label>' +
        (ap.customIcons[id] ? '<button type="button" class="ios-btn ios-btn-danger ios-btn-sm reset-icon-btn" data-app-id="' + id + '">重置</button>' : '') +
      '</div>' +
    '</div>'
  ).join('');

  layer.innerHTML =
    '<div class="app-header">' +
      '<button class="nav-back-btn" id="backToHome" type="button">' + ICONS.back + '<span>桌面</span></button>' +
      '<div class="app-title-wrap"><div class="app-title">外观</div></div>' +
      '<div class="nav-actions"></div>' +
    '</div>' +
    '<div class="app-body" style="padding-bottom:34px;">' +
      '<div class="ios-section"><div class="ios-section-title">桌面壁纸</div><div class="ios-group">' +
        '<div class="ios-row"><span class="ios-row-label">自定义本地壁纸</span><div style="display:flex;gap:8px;"><label class="ios-btn ios-btn-secondary ios-btn-sm" style="cursor:pointer;">上传<input type="file" accept="image/*" id="apHomeWpFile" style="display:none;"></label>' + (ap.customHomeWp ? '<button type="button" class="ios-btn ios-btn-danger ios-btn-sm" id="apClearHomeWp">清除</button>' : '') + '</div></div>' +
        '<div class="ios-row" style="flex-direction:column;align-items:stretch;gap:6px;"><div style="display:flex;justify-content:space-between;font-size:13.5px;"><span>壁纸模糊</span><span id="apBlurVal">' + ap.wpBlur + 'px</span></div><input type="range" class="ios-slider" id="apBlurSlider" min="0" max="20" value="' + ap.wpBlur + '"></div>' +
        '<div class="ios-row" style="flex-direction:column;align-items:stretch;gap:6px;"><div style="display:flex;justify-content:space-between;font-size:13.5px;"><span>壁纸暗角压暗</span><span id="apDimVal">' + ap.wpDim + '%</span></div><input type="range" class="ios-slider" id="apDimSlider" min="0" max="60" value="' + ap.wpDim + '"></div>' +
      '</div></div>' +

      '<div class="ios-section"><div class="ios-section-title">图标与底栏</div><div class="ios-group">' +
        '<div class="ios-row"><span class="ios-row-label">图标风格</span><select class="ios-select" id="apIconStyle" style="width:auto;"><option value="card" ' + (ap.iconStyle === 'card' ? 'selected' : '') + '>极简白卡</option><option value="glass" ' + (ap.iconStyle === 'glass' ? 'selected' : '') + '>磨砂玻璃</option><option value="solid" ' + (ap.iconStyle === 'solid' ? 'selected' : '') + '>柔和实色</option></select></div>' +
        '<div class="ios-row"><span class="ios-row-label">显示桌面图标名称</span><label class="ios-switch"><input type="checkbox" id="apShowLabels" ' + (ap.showLabels ? 'checked' : '') + '><span class="ios-switch-track"></span></label></div>' +
        '<div class="ios-row" style="flex-direction:column;align-items:stretch;gap:6px;"><div style="display:flex;justify-content:space-between;font-size:13.5px;"><span>底栏不透明度</span><span id="apDockOpVal">' + ap.dockOpacity + '%</span></div><input type="range" class="ios-slider" id="apDockOpSlider" min="20" max="98" value="' + ap.dockOpacity + '"></div>' +
        iconCustomRows +
      '</div></div>' +
    '</div>';

  document.getElementById('backToHome').onclick = closeApp;
  document.getElementById('apHomeWpFile').onchange = async (e) => {
    if (!e.target.files[0]) return;
    ap.customHomeWp = await compressImage(e.target.files[0], 1080, 0.8);
    saveState(); applyAppearance(); renderAppearanceApp();
  };
  const clrWp = document.getElementById('apClearHomeWp');
  if (clrWp) clrWp.onclick = () => { ap.customHomeWp = ''; saveState(); applyAppearance(); renderAppearanceApp(); };
  document.getElementById('apBlurSlider').oninput = (e) => { ap.wpBlur = Number(e.target.value); document.getElementById('apBlurVal').textContent = ap.wpBlur + 'px'; saveState(); applyAppearance(); };
  document.getElementById('apDimSlider').oninput = (e) => { ap.wpDim = Number(e.target.value); document.getElementById('apDimVal').textContent = ap.wpDim + '%'; saveState(); applyAppearance(); };
  document.getElementById('apIconStyle').onchange = (e) => { ap.iconStyle = e.target.value; saveState(); applyAppearance(); };
  document.getElementById('apShowLabels').onchange = (e) => { ap.showLabels = e.target.checked; saveState(); applyAppearance(); };
  document.getElementById('apDockOpSlider').oninput = (e) => { ap.dockOpacity = Number(e.target.value); document.getElementById('apDockOpVal').textContent = ap.dockOpacity + '%'; saveState(); applyAppearance(); };
  layer.querySelectorAll('.custom-icon-file').forEach((inp) => {
    inp.onchange = async (e) => {
      if (!e.target.files[0]) return;
      ap.customIcons[inp.dataset.appId] = await compressImage(e.target.files[0], 200, 0.85);
      saveState(); renderHomeScreen(); renderAppearanceApp();
    };
  });
  layer.querySelectorAll('.reset-icon-btn').forEach((btn) => {
    btn.onclick = () => { delete ap.customIcons[btn.dataset.appId]; saveState(); renderHomeScreen(); renderAppearanceApp(); };
  });
}
