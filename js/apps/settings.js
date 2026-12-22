import { ICONS } from '../icons.js';
import {
  STORAGE_KEY, state, saveState, loadState, replaceState,
  getDefaultLayout, getDefaultState, getActivePreset
} from '../store.js';
import { esc, uid, downloadFile, showToast, openSheet, closeSheet, showConfirm } from '../utils.js';
import { closeApp, applyAppearance, cleanupEmptyPages, renderHomeScreen, setCurrentPage } from '../desktop.js';

let showApiKeyPlain = false;

export function renderSettingsApp() {
  const layer = document.getElementById('appLayer');
  const preset = getActivePreset();
  const presetOpts = state.settings.presets.map((p) =>
    '<option value="' + esc(p.id) + '" ' + (p.id === preset.id ? 'selected' : '') + '>' + esc(p.name) + '</option>'
  ).join('');

  layer.innerHTML =
    '<div class="app-header">' +
      '<button class="nav-back-btn" id="backToHome" type="button">' + ICONS.back + '<span>桌面</span></button>' +
      '<div class="app-title-wrap"><div class="app-title">设置</div></div>' +
      '<div class="nav-actions"></div>' +
    '</div>' +
    '<div class="app-body" style="padding-bottom:34px;">' +
      '<div class="ios-section"><div class="ios-section-title">API 配置中心</div><div class="ios-group">' +
        '<div class="ios-row"><span class="ios-row-label">当前方案</span><div style="display:flex;gap:6px;"><select class="ios-select" id="presetSelect" style="width:auto;padding:6px 10px;">' + presetOpts + '</select><button type="button" class="ios-btn ios-btn-secondary ios-btn-sm" id="addPresetBtn">新建</button>' + (state.settings.presets.length > 1 ? '<button type="button" class="ios-btn ios-btn-danger ios-btn-sm" id="delPresetBtn">删</button>' : '') + '</div></div>' +
        '<div class="ios-row" style="flex-direction:column;align-items:stretch;gap:6px;"><span class="ios-row-label">方案名称</span><input class="ios-input" id="presetNameIn" type="text" value="' + esc(preset.name) + '" /></div>' +
        '<div class="ios-row" style="flex-direction:column;align-items:stretch;gap:6px;"><span class="ios-row-label">API Base URL</span><input class="ios-input" id="apiBaseUrl" type="url" value="' + esc(preset.baseUrl) + '" placeholder="https://api.openai.com/v1" /></div>' +
        '<div class="ios-row" style="flex-direction:column;align-items:stretch;gap:6px;"><span class="ios-row-label">API Key</span><div style="display:flex;gap:6px;"><input class="ios-input" id="apiKeyInput" type="' + (showApiKeyPlain ? 'text' : 'password') + '" value="' + esc(preset.apiKey) + '" placeholder="sk-..." /><button type="button" class="ios-btn ios-btn-secondary ios-btn-sm" id="toggleKeyVis">' + ICONS.eye + '</button></div></div>' +
        '<div class="ios-row" style="flex-direction:column;align-items:stretch;gap:6px;"><span class="ios-row-label">模型名称</span><div style="display:flex;gap:6px;"><input class="ios-input" id="apiModelInput" type="text" value="' + esc(preset.model) + '" placeholder="输入或拉取模型" /><button type="button" class="ios-btn ios-btn-secondary ios-btn-sm" id="fetchModelsBtn" style="white-space:nowrap;">拉取模型</button></div><div id="fetchedModelsWrap"></div></div>' +
        '<div class="ios-row"><button type="button" class="ios-btn ios-btn-primary ios-btn-sm" id="testApiBtn" style="width:100%;">测试连通性与延迟</button></div>' +
        '<div class="ios-row" style="flex-direction:column;align-items:stretch;gap:6px;"><div style="display:flex;justify-content:space-between;font-size:13.5px;"><span>Temperature</span><span id="tempVal">' + preset.temp + '</span></div><input type="range" class="ios-slider" id="apiTemp" min="0" max="2" step="0.05" value="' + preset.temp + '"></div>' +
        '<div class="ios-row"><span class="ios-row-label">Max Tokens</span><input class="ios-input" id="apiMaxTokens" type="number" value="' + preset.maxTokens + '" style="width:100px;text-align:right;"></div>' +
        '<div class="ios-row"><span class="ios-row-label">上下文轮数</span><input class="ios-input" id="apiCtxLimit" type="number" value="' + preset.contextLimit + '" style="width:100px;text-align:right;"></div>' +
        '<div class="ios-row"><span class="ios-row-label">流式输出 (Streaming)</span><label class="ios-switch"><input type="checkbox" id="apiStream" ' + (preset.stream ? 'checked' : '') + '><span class="ios-switch-track"></span></label></div>' +
      '</div></div>' +

      '<div class="ios-section"><div class="ios-section-title">数据管理</div><div class="ios-group">' +
        '<div class="ios-row clickable" id="exportBackupBtn"><span class="ios-row-label">导出整机数据 (JSON)</span>' + ICONS.chevronRight + '</div>' +
        '<label class="ios-row clickable" style="cursor:pointer;"><span class="ios-row-label">导入恢复备份 (JSON)</span><input type="file" accept="application/json" id="importBackupFile" style="display:none;">' + ICONS.chevronRight + '</label>' +
        '<div class="ios-row clickable" id="resetLayoutBtn"><span class="ios-row-label">重置桌面分页布局</span>' + ICONS.chevronRight + '</div>' +
        '<div class="ios-row clickable" id="clearAllDataBtn"><span class="ios-row-label" style="color:var(--danger);">清空全部本地数据</span></div>' +
      '</div></div>' +
    '</div>';

  document.getElementById('backToHome').onclick = closeApp;

  document.getElementById('presetSelect').onchange = (e) => { state.settings.activePresetId = e.target.value; saveState(); renderSettingsApp(); };
  document.getElementById('addPresetBtn').onclick = () => {
    const p = { id: uid('preset'), name: '方案 ' + (state.settings.presets.length + 1), baseUrl: '', apiKey: '', model: '', temp: 0.8, maxTokens: 2048, contextLimit: 20, stream: true };
    state.settings.presets.push(p); state.settings.activePresetId = p.id; saveState(); renderSettingsApp();
  };
  const delP = document.getElementById('delPresetBtn');
  if (delP) delP.onclick = () => { state.settings.presets = state.settings.presets.filter((p) => p.id !== preset.id); state.settings.activePresetId = state.settings.presets[0].id; saveState(); renderSettingsApp(); };
  document.getElementById('presetNameIn').oninput = (e) => { preset.name = e.target.value; saveState(); };
  document.getElementById('apiBaseUrl').oninput = (e) => { preset.baseUrl = e.target.value.trim(); saveState(); };
  document.getElementById('apiKeyInput').oninput = (e) => { preset.apiKey = e.target.value.trim(); saveState(); };
  document.getElementById('apiModelInput').oninput = (e) => { preset.model = e.target.value.trim(); saveState(); };
  document.getElementById('toggleKeyVis').onclick = () => { showApiKeyPlain = !showApiKeyPlain; renderSettingsApp(); };
  document.getElementById('apiTemp').oninput = (e) => { preset.temp = Number(e.target.value); document.getElementById('tempVal').textContent = preset.temp; saveState(); };
  document.getElementById('apiMaxTokens').oninput = (e) => { preset.maxTokens = Number(e.target.value) || 2048; saveState(); };
  document.getElementById('apiCtxLimit').oninput = (e) => { preset.contextLimit = Number(e.target.value) || 20; saveState(); };
  document.getElementById('apiStream').onchange = (e) => { preset.stream = e.target.checked; saveState(); };

  document.getElementById('fetchModelsBtn').onclick = async () => {
    if (!preset.baseUrl || !preset.apiKey) { showToast('请先填写 Base URL 和 API Key'); return; }
    showToast('正在拉取模型...');
    try {
      const base = preset.baseUrl.replace(/\/+$/, '').replace(/\/chat\/completions$/, '');
      const res = await fetch(base + '/models', { headers: { 'Authorization': 'Bearer ' + preset.apiKey } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      const list = (json.data || []).map((m) => m.id).filter(Boolean).sort();
      if (list.length === 0) { showToast('未获取到模型'); return; }
      const wrap = document.getElementById('fetchedModelsWrap');
      wrap.innerHTML = '<select class="ios-select" id="pickedModelSelect" style="margin-top:6px;"><option value="">选择模型（' + list.length + ' 个）</option>' + list.map((id) => '<option value="' + esc(id) + '">' + esc(id) + '</option>').join('') + '</select>';
      document.getElementById('pickedModelSelect').onchange = (e) => { if (!e.target.value) return; preset.model = e.target.value; document.getElementById('apiModelInput').value = preset.model; saveState(); };
      showToast('已拉取 ' + list.length + ' 个模型');
    } catch (err) { showToast('拉取失败：' + (err.message || '网络错误')); }
  };

  document.getElementById('testApiBtn').onclick = async () => {
    if (!preset.baseUrl || !preset.apiKey || !preset.model) { showToast('请先填写完整 API 信息'); return; }
    const t0 = performance.now();
    showToast('正在测试连接...');
    try {
      const base = preset.baseUrl.replace(/\/+$/, '');
      const endpoint = base.endsWith('/chat/completions') ? base : (base + '/chat/completions');
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + preset.apiKey },
        body: JSON.stringify({ model: preset.model, messages: [{ role: 'user', content: 'hi' }], max_tokens: 5 })
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      showToast('连接成功，延迟 ' + Math.round(performance.now() - t0) + ' ms');
    } catch (err) { showToast('连接失败：' + (err.message || '请检查配置')); }
  };

  document.getElementById('exportBackupBtn').onclick = () => {
    openSheet('导出整机备份',
      '<label style="display:flex;align-items:center;gap:10px;font-size:14px;padding:6px 0;"><input type="checkbox" id="incKeyCb" checked><span>在备份中包含 API Key</span></label>' +
      '<button type="button" class="ios-btn ios-btn-primary" id="confirmExportBtn">确认导出 JSON</button>',
      (sheet) => {
        sheet.querySelector('#confirmExportBtn').onclick = () => {
          const clone = JSON.parse(JSON.stringify(state));
          if (!sheet.querySelector('#incKeyCb').checked) clone.settings.presets.forEach((p) => { p.apiKey = ''; });
          downloadFile('BerryBun_莓莓兔_backup.json', JSON.stringify(clone, null, 2), 'application/json');
          closeSheet(); showToast('备份已导出');
        };
      }
    );
  };

  document.getElementById('importBackupFile').onchange = (e) => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(JSON.parse(reader.result)));
        replaceState(loadState());
        applyAppearance(); cleanupEmptyPages(); renderHomeScreen(); renderSettingsApp();
        showToast('备份已恢复');
      } catch (_) { showToast('备份文件格式无效'); }
    };
    reader.readAsText(file);
  };

  document.getElementById('resetLayoutBtn').onclick = () => {
    state.layout = getDefaultLayout(); setCurrentPage(0); saveState(); renderHomeScreen();
    showToast('已重置桌面分页布局');
  };

  document.getElementById('clearAllDataBtn').onclick = () => {
    showConfirm('清空全部数据', '此操作将清除所有角色、记录、世界书与配置，无法恢复。', '确认清空', true, () => {
      localStorage.removeItem(STORAGE_KEY);
      replaceState(getDefaultState());
      setCurrentPage(0);
      applyAppearance(); renderHomeScreen(); closeApp();
      showToast('已清空全部本地数据');
    });
  };
}
