import { ICONS } from '../icons.js';
import { state, saveState } from '../store.js';
import { esc, uid, downloadFile, showToast, openSheet, closeSheet } from '../utils.js';
import { closeApp } from '../desktop.js';

let wbFilter = 'all';
let wbSearch = '';

export function renderWorldBookApp() {
  const layer = document.getElementById('appLayer');
  const filtered = state.worldbook.filter((e) => {
    if (wbFilter === 'always' && e.mode !== 'always') return false;
    if (wbFilter === 'keyword' && e.mode !== 'keyword') return false;
    if (wbFilter === 'disabled' && e.enabled) return false;
    if (wbSearch) {
      const q = wbSearch.toLowerCase();
      return (e.name || '').toLowerCase().includes(q) || (e.content || '').toLowerCase().includes(q) || (e.keywords || '').toLowerCase().includes(q);
    }
    return true;
  });

  const pillsHtml =
    '<button class="filter-pill ' + (wbFilter === 'all' ? 'active' : '') + '" data-f="all">全部</button>' +
    '<button class="filter-pill ' + (wbFilter === 'always' ? 'active' : '') + '" data-f="always">常驻</button>' +
    '<button class="filter-pill ' + (wbFilter === 'keyword' ? 'active' : '') + '" data-f="keyword">关键词</button>' +
    '<button class="filter-pill ' + (wbFilter === 'disabled' ? 'active' : '') + '" data-f="disabled">已停用</button>';

  const bodyList = filtered.length === 0
    ? '<div class="empty-card" style="margin-top:8px;">' +
        '<div class="empty-icon-circle">' + ICONS.app_worldbook + '</div>' +
        '<div class="empty-title">世界书为空</div>' +
        '<button class="ios-btn ios-btn-primary ios-btn-sm" id="emptyNewWbBtn" type="button">创建第一条设定</button>' +
      '</div>'
    : '<div style="padding-top:6px;">' + filtered.map((e) =>
        '<div class="wb-card" data-wb-id="' + esc(e.id) + '">' +
          '<div class="wb-card-top">' +
            '<div class="wb-card-title">' + esc(e.name) + '</div>' +
            '<label class="ios-switch" onclick="event.stopPropagation();">' +
              '<input type="checkbox" class="wb-toggle" data-wb-id="' + esc(e.id) + '" ' + (e.enabled ? 'checked' : '') + '>' +
              '<span class="ios-switch-track"></span>' +
            '</label>' +
          '</div>' +
          '<div class="wb-tags">' +
            '<span class="wb-tag ' + (e.mode === 'always' ? 'always' : '') + '">' + (e.mode === 'always' ? '常驻' : '关键词触发') + '</span>' +
            (e.group ? '<span class="wb-tag">' + esc(e.group) + '</span>' : '') +
            '<span class="wb-tag">权重 ' + (Number(e.priority) || 0) + '</span>' +
          '</div>' +
          '<div class="wb-preview">' + esc(e.content) + '</div>' +
        '</div>'
      ).join('') + '</div>';

  layer.innerHTML =
    '<div class="app-header">' +
      '<button class="nav-back-btn" id="backToHome" type="button">' + ICONS.back + '<span>桌面</span></button>' +
      '<div class="app-title-wrap"><div class="app-title">世界书</div></div>' +
      '<div class="nav-actions">' +
        '<button class="icon-btn" id="wbMenuBtn" type="button" title="导入与导出">' + ICONS.importIcon + '</button>' +
        '<button class="icon-btn" id="addWbBtn" type="button" title="新建条目">' + ICONS.plusLg + '</button>' +
      '</div>' +
    '</div>' +
    '<div class="app-body">' +
      '<div style="padding:10px 14px 0;"><input class="ios-input" id="wbSearchInput" type="text" value="' + esc(wbSearch) + '" placeholder="搜索条目名称、关键词或内容" /></div>' +
      '<div class="filter-pills">' + pillsHtml + '</div>' +
      bodyList +
    '</div>';

  document.getElementById('backToHome').onclick = closeApp;
  document.getElementById('addWbBtn').onclick = () => openWbModal(null);
  document.getElementById('wbMenuBtn').onclick = openWbImportExport;
  const eb = document.getElementById('emptyNewWbBtn');
  if (eb) eb.onclick = () => openWbModal(null);

  document.getElementById('wbSearchInput').oninput = (e) => { wbSearch = e.target.value; renderWorldBookApp(); };
  layer.querySelectorAll('.filter-pill').forEach((p) => { p.onclick = () => { wbFilter = p.dataset.f; renderWorldBookApp(); }; });
  layer.querySelectorAll('.wb-toggle').forEach((t) => {
    t.onchange = () => {
      const entry = state.worldbook.find((x) => x.id === t.dataset.wbId);
      if (entry) { entry.enabled = t.checked; saveState(); }
    };
  });
  layer.querySelectorAll('.wb-card').forEach((c) => { c.onclick = () => openWbModal(c.dataset.wbId); });
}

function openWbModal(wbId) {
  const item = wbId ? state.worldbook.find((x) => x.id === wbId) : null;
  openSheet(item ? '编辑世界书条目' : '新建世界书条目',
    '<div class="form-field"><div class="form-label">条目名称</div><input class="ios-input" id="wbName" type="text" value="' + esc(item ? item.name : '') + '" placeholder="输入条目名称" /></div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
      '<div class="form-field"><div class="form-label">分组标签</div><input class="ios-input" id="wbGroup" type="text" value="' + esc(item ? item.group : '') + '" placeholder="可选" /></div>' +
      '<div class="form-field"><div class="form-label">触发方式</div><select class="ios-select" id="wbMode"><option value="always" ' + (!item || item.mode === 'always' ? 'selected' : '') + '>常驻激活</option><option value="keyword" ' + (item && item.mode === 'keyword' ? 'selected' : '') + '>关键词触发</option></select></div>' +
    '</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">' +
      '<div class="form-field"><div class="form-label">注入位置</div><select class="ios-select" id="wbPos"><option value="before_sys" ' + (item && item.position === 'before_sys' ? 'selected' : '') + '>设定前</option><option value="after_sys" ' + (!item || item.position === 'after_sys' ? 'selected' : '') + '>设定后</option><option value="before_end" ' + (item && item.position === 'before_end' ? 'selected' : '') + '>末尾前</option></select></div>' +
      '<div class="form-field"><div class="form-label">权重排序</div><input class="ios-input" id="wbPriority" type="number" value="' + (item ? item.priority : 10) + '" /></div>' +
      '<div class="form-field"><div class="form-label">扫描深度</div><input class="ios-input" id="wbDepth" type="number" min="1" max="50" value="' + (item ? (item.scanDepth || 6) : 6) + '" /></div>' +
    '</div>' +
    '<div class="form-field"><div class="form-label">触发关键词 (逗号分隔)</div><input class="ios-input" id="wbKeywords" type="text" value="' + esc(item ? item.keywords : '') + '" placeholder="关键词1, 关键词2" /></div>' +
    '<div class="form-field"><div class="form-label">条目内容</div><textarea class="ios-textarea" id="wbContent" style="min-height:115px;" placeholder="输入设定正文">' + esc(item ? item.content : '') + '</textarea></div>' +
    (item ? '<button type="button" class="ios-btn ios-btn-danger" id="delWbBtn">删除此条目</button>' : ''),
    (sheet) => {
      const delBtn = sheet.querySelector('#delWbBtn');
      if (delBtn) delBtn.onclick = () => { state.worldbook = state.worldbook.filter((x) => x.id !== item.id); saveState(); closeSheet(); renderWorldBookApp(); };
      sheet.querySelector('#sheetSaveBtn').onclick = () => {
        const name = sheet.querySelector('#wbName').value.trim();
        if (!name) { showToast('请输入条目名称'); return; }
        const data = {
          id: item ? item.id : uid('wb'), name,
          group: sheet.querySelector('#wbGroup').value.trim(),
          mode: sheet.querySelector('#wbMode').value,
          position: sheet.querySelector('#wbPos').value,
          priority: Number(sheet.querySelector('#wbPriority').value) || 0,
          scanDepth: Math.max(1, Number(sheet.querySelector('#wbDepth').value) || 6),
          keywords: sheet.querySelector('#wbKeywords').value.trim(),
          content: sheet.querySelector('#wbContent').value.trim(),
          enabled: item ? item.enabled : true
        };
        if (item) Object.assign(item, data); else state.worldbook.unshift(data);
        saveState(); closeSheet(); renderWorldBookApp();
      };
    },
    '<button class="ios-btn ios-btn-primary ios-btn-sm" id="sheetSaveBtn" type="button">保存</button>'
  );
}

function openWbImportExport() {
  openSheet('世界书导入与导出',
    '<div class="ios-group">' +
      '<div class="ios-row clickable" id="wbExportBtn"><span class="ios-row-label">导出世界书 (JSON)</span>' + ICONS.chevronRight + '</div>' +
      '<label class="ios-row clickable" style="cursor:pointer;"><span class="ios-row-label">导入世界书 (标准 / SillyTavern JSON)</span><input type="file" accept="application/json" id="wbImportFile" style="display:none;">' + ICONS.chevronRight + '</label>' +
    '</div>',
    (sheet) => {
      sheet.querySelector('#wbExportBtn').onclick = () => { downloadFile('worldbook.json', JSON.stringify(state.worldbook, null, 2), 'application/json'); closeSheet(); };
      sheet.querySelector('#wbImportFile').onchange = (e) => {
        const file = e.target.files[0]; if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(reader.result);
            const rawList = Array.isArray(parsed) ? parsed : (parsed && parsed.entries ? Object.values(parsed.entries) : null);
            if (!rawList) throw new Error();
            let count = 0;
            rawList.forEach((x) => {
              if (!x) return;
              state.worldbook.unshift({
                id: uid('wb'),
                name: String(x.name || x.comment || (Array.isArray(x.key) ? x.key[0] : '') || '未命名条目'),
                group: String(x.group || ''),
                mode: (x.mode ? x.mode === 'always' : !!x.constant) ? 'always' : 'keyword',
                position: x.position || 'after_sys',
                priority: Number(x.priority || x.order) || 10,
                scanDepth: Number(x.scanDepth || x.depth) || 6,
                keywords: Array.isArray(x.key) ? x.key.join(', ') : String(x.keywords || ''),
                content: String(x.content || ''),
                enabled: x.enabled !== false && x.disable !== true
              });
              count++;
            });
            saveState(); closeSheet(); renderWorldBookApp();
            showToast('已导入 ' + count + ' 条世界书');
          } catch (_) { showToast('JSON 格式无法识别'); }
        };
        reader.readAsText(file);
      };
    }
  );
}
