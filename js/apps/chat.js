import { ICONS } from '../icons.js';
import { state, saveState, getActivePreset, getActivePersona } from '../store.js';
import {
  esc, formatMarkdown, formatTime, uid, compressImage,
  copyToClipboard, downloadFile, showToast, openSheet, closeSheet, showConfirm
} from '../utils.js';
import { openApp, closeApp } from '../desktop.js';

let activeChatId = null;
let activeChatTab = 'chat'; // 'chat' | 'contacts' | 'moments' | 'me'
let activeChatTag = '全部';
let isGenerating = false;
let selectedMsgId = null;
let quotedMsg = null;
let pendingChatImg = '';

export function resetChatView() {
  activeChatId = null;
  selectedMsgId = null;
  quotedMsg = null;
  pendingChatImg = '';
}

export function renderChatApp() {
  if (activeChatId) {
    renderChatRoom(activeChatId);
    return;
  }

  const layer = document.getElementById('appLayer');
  const tabTitles = { chat: 'MESSAGES', contacts: '通讯录', moments: '动态', me: '我' };
  let mainHtml = '';

  if (activeChatTab === 'chat') {
    mainHtml = buildChatListTabHtml();
  } else if (activeChatTab === 'contacts') {
    mainHtml = buildContactsTabHtml();
  } else if (activeChatTab === 'moments') {
    mainHtml = buildMomentsTabHtml();
  } else if (activeChatTab === 'me') {
    mainHtml = buildMeTabHtml();
  }

  layer.innerHTML =
    '<div class="chat-header">' +
      '<div class="chat-header-left">' +
        '<button class="nav-back-btn" id="backToHome" type="button" title="返回桌面">' + ICONS.back + '</button>' +
      '</div>' +
      '<div class="app-title">' + tabTitles[activeChatTab] + '</div>' +
      '<div class="nav-actions" style="min-width:72px;">' +
        '<button class="chat-plus-circle" id="chatHeaderPlusBtn" type="button" title="新建角色" style="cursor:pointer;">' + ICONS.plus + '</button>' +
      '</div>' +
    '</div>' +
    '<div class="app-body" style="padding-bottom:96px;" id="chatTabBody">' + mainHtml + '</div>' +
    '<div class="chat-floating-dock-wrap">' +
      '<nav class="chat-floating-dock">' +
        '<button type="button" class="chat-dock-tab ' + (activeChatTab === 'chat' ? 'active' : '') + '" data-tab="chat">' + ICONS.tab_chat + '<span>MESSAGES</span></button>' +
        '<button type="button" class="chat-dock-tab ' + (activeChatTab === 'contacts' ? 'active' : '') + '" data-tab="contacts">' + ICONS.tab_contacts + '<span>通讯录</span></button>' +
        '<button type="button" class="chat-dock-tab ' + (activeChatTab === 'moments' ? 'active' : '') + '" data-tab="moments">' + ICONS.tab_moments + '<span>动态</span></button>' +
        '<button type="button" class="chat-dock-tab ' + (activeChatTab === 'me' ? 'active' : '') + '" data-tab="me">' + ICONS.tab_me + '<span>我</span></button>' +
      '</nav>' +
    '</div>';

  document.getElementById('backToHome').onclick = closeApp;
  document.getElementById('chatHeaderPlusBtn').onclick = () => openChatPlusMenu();

  layer.querySelectorAll('.chat-dock-tab').forEach((btn) => {
    btn.onclick = () => {
      activeChatTab = btn.dataset.tab;
      renderChatApp();
    };
  });

  if (activeChatTab === 'chat') bindChatListEvents(layer);
  else if (activeChatTab === 'contacts') bindContactsEvents(layer);
  else if (activeChatTab === 'moments') bindMomentsEvents(layer);
  else if (activeChatTab === 'me') bindMeEvents();
}

function openChatPlusMenu() {
  openSheet('更多操作',
    '<div class="ios-group">' +
      '<div class="ios-row clickable" id="plusNewChar"><span class="ios-row-label">新建角色</span>' + ICONS.chevronRight + '</div>' +
      '<label class="ios-row clickable" style="cursor:pointer;"><span class="ios-row-label">导入角色卡 (JSON)</span><input type="file" accept="application/json" id="plusImportChar" style="display:none;">' + ICONS.chevronRight + '</label>' +
      '<div class="ios-row clickable" id="plusManageGroups"><span class="ios-row-label">管理分组标签</span>' + ICONS.chevronRight + '</div>' +
    '</div>',
    (sheet) => {
      sheet.querySelector('#plusNewChar').onclick = () => { closeSheet(); openCharacterModal(null); };
      sheet.querySelector('#plusImportChar').onchange = (e) => { closeSheet(); handleImportCharacterFile(e); };
      sheet.querySelector('#plusManageGroups').onclick = () => { closeSheet(); openManageGroupsSheet(); };
    }
  );
}

/* --- Tab 1: Chat List --- */
function buildChatListTabHtml() {
  const allTags = ['全部', '置顶'].concat(state.chatGroups || []);
  const tagsHtml = allTags.map((t) =>
    '<button type="button" class="chat-tag-pill ' + (activeChatTag === t ? 'active' : '') + '" data-tag="' + esc(t) + '">' + esc(t) + '</button>'
  ).join('');

  const filtered = state.characters.filter((ch) => {
    if (activeChatTag === '置顶' && !ch.pinned) return false;
    if (activeChatTag !== '全部' && activeChatTag !== '置顶' && ch.group !== activeChatTag) return false;
    return true;
  });

  let cardsHtml = '';
  if (filtered.length === 0) {
    cardsHtml =
      '<div class="empty-card">' +
        '<div class="empty-icon-circle">' + ICONS.tab_chat + '</div>' +
        '<div class="empty-title">暂无对话，点击右上角 + 添加角色</div>' +
      '</div>';
  } else {
    const pinnedList = filtered.filter((c) => c.pinned);
    const normalList = filtered.filter((c) => !c.pinned);
    const renderRow = (ch) => {
      const msgs = state.messages[ch.id] || [];
      const last = msgs[msgs.length - 1];
      const preview = last ? (last.img ? '[图片]' : last.content) : (ch.subtitle || '点击开始对话');
      const timeStr = last ? formatTime(last.ts) : '';
      return (
        '<div class="chat-row" data-char-id="' + esc(ch.id) + '">' +
          '<div class="avatar-circle">' +
            (ch.avatar ? '<img src="' + ch.avatar + '" alt="' + esc(ch.name) + '">' : ICONS.user) +
          '</div>' +
          '<div class="chat-row-mid">' +
            '<div class="chat-row-name">' + esc(ch.name) + '</div>' +
            '<div class="chat-row-preview">' + esc(preview) + '</div>' +
          '</div>' +
          '<div class="chat-row-right">' +
            '<div class="chat-row-time">' + esc(timeStr) + '</div>' +
            '<div class="chat-row-badge">' + (ch.pinned ? ICONS.pin : (ch.unread ? '<span class="unread-dot"></span>' : '')) + '</div>' +
          '</div>' +
        '</div>'
      );
    };

    if (pinnedList.length > 0) {
      cardsHtml += '<div class="chat-card-group">' + pinnedList.map(renderRow).join('') + '</div>';
    }
    if (normalList.length > 0) {
      cardsHtml += '<div class="chat-card-group">' + normalList.map(renderRow).join('') + '</div>';
    }
  }

  return (
    '<div class="chat-search-wrap">' +
      '<div class="chat-search-pill">' +
        '<svg width="13" height="13" viewBox="0 0 1024 1024" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M384 64C207.3 64 64 207.3 64 384s143.3 320 320 320a318.4 318.4 0 0 0 199.1-69.5l260.6 260.6a5.4 5.4 0 0 0 3.9 1.6 5.7 5.7 0 0 0 4-1.6l43-43a5.6 5.6 0 0 0 0-7.9L634.1 583.7A319.2 319.2 0 0 0 704 384c0-176.7-143.3-320-320-320z m233.6 403.4a246.4 246.4 0 0 1-39.8 71.3l-17.5 22-22 17.5a248 248 0 0 1-382.8-97.7 248 248 0 0 1 132-325 248 248 0 0 1 325 132 248.6 248.6 0 0 1 5.1 179.9z"></path></svg>' +
        '<span>搜索</span>' +
      '</div>' +
    '</div>' +
    '<div class="chat-tags-card">' + tagsHtml + '</div>' +
    cardsHtml
  );
}

function bindChatListEvents(layer) {
  layer.querySelectorAll('.chat-tag-pill').forEach((btn) => {
    btn.onclick = () => { activeChatTag = btn.dataset.tag; renderChatApp(); };
  });
  layer.querySelectorAll('.chat-row').forEach((row) => {
    let holdTimer = null;
    let held = false;
    row.addEventListener('pointerdown', () => {
      held = false;
      holdTimer = setTimeout(() => {
        held = true;
        openChatRowActions(row.dataset.charId);
      }, 480);
    });
    const clearHold = () => clearTimeout(holdTimer);
    row.addEventListener('pointermove', clearHold);
    row.addEventListener('pointercancel', clearHold);
    row.addEventListener('pointerup', () => {
      clearTimeout(holdTimer);
      if (!held) {
        const ch = state.characters.find((c) => c.id === row.dataset.charId);
        if (ch) { ch.unread = false; saveState(); }
        activeChatId = row.dataset.charId;
        renderChatRoom(activeChatId);
      }
    });
  });
}

function openChatRowActions(charId) {
  const ch = state.characters.find((c) => c.id === charId);
  if (!ch) return;
  openSheet(ch.name,
    '<div class="ios-group">' +
      '<div class="ios-row clickable" id="actTogglePin"><span class="ios-row-label">' + (ch.pinned ? '取消置顶' : '置顶对话') + '</span></div>' +
      '<div class="ios-row clickable" id="actEditChar"><span class="ios-row-label">编辑角色资料</span></div>' +
      '<div class="ios-row clickable" id="actDelChar"><span class="ios-row-label" style="color:var(--danger);">删除对话与角色</span></div>' +
    '</div>',
    (sheet) => {
      sheet.querySelector('#actTogglePin').onclick = () => { ch.pinned = !ch.pinned; saveState(); closeSheet(); renderChatApp(); };
      sheet.querySelector('#actEditChar').onclick = () => { closeSheet(); openCharacterModal(ch.id); };
      sheet.querySelector('#actDelChar').onclick = () => {
        closeSheet();
        showConfirm('删除角色', '确定删除「' + ch.name + '」及其全部聊天记录吗？', '删除', true, () => {
          state.characters = state.characters.filter((c) => c.id !== ch.id);
          delete state.messages[ch.id];
          saveState();
          renderChatApp();
        });
      };
    }
  );
}

/* --- Tab 2: 通讯录 (Contacts) --- */
function buildContactsTabHtml() {
  const list = state.characters.slice().sort((a, b) => (a.name || '').localeCompare(b.name || '', 'zh-CN'));
  if (list.length === 0) {
    return (
      '<div class="empty-card" style="margin-top:8px;">' +
        '<div class="empty-icon-circle">' + ICONS.tab_contacts + '</div>' +
        '<div class="empty-title">通讯录为空</div>' +
        '<button type="button" class="ios-btn ios-btn-primary ios-btn-sm" id="ctNewCharBtn">新建角色</button>' +
      '</div>'
    );
  }
  return (
    '<div class="chat-card-group" style="margin-top:8px;">' +
      list.map((ch) =>
        '<div class="chat-row" data-ct-id="' + esc(ch.id) + '">' +
          '<div class="avatar-circle">' + (ch.avatar ? '<img src="' + ch.avatar + '">' : ICONS.user) + '</div>' +
          '<div class="chat-row-mid">' +
            '<div class="chat-row-name">' + esc(ch.name) + '</div>' +
            '<div class="chat-row-preview">' + esc(ch.group || ch.subtitle || '未分组') + '</div>' +
          '</div>' +
          '<button type="button" class="ios-btn ios-btn-secondary ios-btn-sm ct-edit-btn" data-id="' + esc(ch.id) + '">资料</button>' +
        '</div>'
      ).join('') +
    '</div>'
  );
}

function bindContactsEvents(layer) {
  const nb = document.getElementById('ctNewCharBtn');
  if (nb) nb.onclick = () => openCharacterModal(null);
  layer.querySelectorAll('.ct-edit-btn').forEach((btn) => {
    btn.onclick = (e) => { e.stopPropagation(); openCharacterModal(btn.dataset.id); };
  });
  layer.querySelectorAll('[data-ct-id]').forEach((row) => {
    row.onclick = () => { activeChatId = row.dataset.ctId; renderChatRoom(activeChatId); };
  });
}

/* --- Tab 3: 动态 (Moments) --- */
function buildMomentsTabHtml() {
  const topActions =
    '<div style="display:flex;gap:8px;padding:6px 14px 12px;">' +
      '<button type="button" class="ios-btn ios-btn-primary ios-btn-sm" id="newMomentBtn" style="flex:1;">发布动态</button>' +
      '<button type="button" class="ios-btn ios-btn-secondary ios-btn-sm" id="aiMomentBtn" style="flex:1;">让角色发动态</button>' +
    '</div>';

  if (state.moments.length === 0) {
    return topActions +
      '<div class="empty-card">' +
        '<div class="empty-icon-circle">' + ICONS.tab_moments + '</div>' +
        '<div class="empty-title">暂无动态</div>' +
      '</div>';
  }

  const cards = state.moments.map((m) => {
    const commentsHtml = (m.comments && m.comments.length > 0)
      ? '<div class="moment-comments">' + m.comments.map((c) =>
          '<div><strong>' + esc(c.author) + '：</strong>' + esc(c.text) + '</div>'
        ).join('') + '</div>'
      : '';
    return (
      '<div class="moment-card">' +
        '<div class="moment-head">' +
          '<div class="moment-author">' +
            '<div class="avatar-circle sm">' + (m.avatar ? '<img src="' + m.avatar + '">' : ICONS.user) + '</div>' +
            '<div>' +
              '<div style="font-size:14px;font-weight:600;">' + esc(m.author) + '</div>' +
              '<div style="font-size:11px;color:var(--text-tertiary);">' + formatTime(m.ts) + '</div>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;">' +
            '<button type="button" class="ios-btn ios-btn-secondary ios-btn-sm ai-comment-btn" data-mid="' + esc(m.id) + '" style="padding:4px 9px;font-size:11.5px;">角色评论</button>' +
            '<button type="button" class="ios-btn ios-btn-danger ios-btn-sm del-moment-btn" data-mid="' + esc(m.id) + '" style="padding:4px 9px;font-size:11.5px;">删</button>' +
          '</div>' +
        '</div>' +
        (m.text ? '<div class="moment-text">' + esc(m.text) + '</div>' : '') +
        (m.img ? '<img class="moment-img" src="' + m.img + '" alt="动态图片">' : '') +
        commentsHtml +
      '</div>'
    );
  }).join('');

  return topActions + cards;
}

function bindMomentsEvents(layer) {
  document.getElementById('newMomentBtn').onclick = () => {
    const persona = getActivePersona();
    openSheet('发布动态',
      '<div class="form-field">' +
        '<div class="form-label">动态内容</div>' +
        '<textarea class="ios-textarea" id="momText" placeholder="记录此刻想法..."></textarea>' +
      '</div>' +
      '<div class="form-field">' +
        '<div class="form-label">配图 (可选)</div>' +
        '<label class="ios-btn ios-btn-secondary ios-btn-sm" style="cursor:pointer;">选择图片<input type="file" accept="image/*" id="momImgFile" style="display:none;"></label>' +
      '</div>',
      (sheet) => {
        let imgData = '';
        sheet.querySelector('#momImgFile').onchange = async (e) => {
          if (!e.target.files[0]) return;
          imgData = await compressImage(e.target.files[0], 720, 0.8);
          showToast('图片已添加');
        };
        sheet.querySelector('#sheetSaveBtn').onclick = () => {
          const text = sheet.querySelector('#momText').value.trim();
          if (!text && !imgData) { showToast('请输入内容或选择图片'); return; }
          state.moments.unshift({
            id: uid('mom'),
            author: (persona && persona.name) ? persona.name : '我',
            avatar: (persona && persona.avatar) ? persona.avatar : '',
            text, img: imgData, ts: Date.now(), comments: []
          });
          saveState(); closeSheet(); renderChatApp();
        };
      },
      '<button class="ios-btn ios-btn-primary ios-btn-sm" id="sheetSaveBtn" type="button">发布</button>'
    );
  };

  document.getElementById('aiMomentBtn').onclick = () => {
    if (state.characters.length === 0) { showToast('请先创建至少一个角色'); return; }
    openSheet('选择发动态的角色',
      '<div class="ios-group">' +
        state.characters.map((ch) =>
          '<div class="ios-row clickable pick-ai-mom" data-cid="' + esc(ch.id) + '">' +
            '<span class="ios-row-label">' + esc(ch.name) + '</span>' + ICONS.chevronRight +
          '</div>'
        ).join('') +
      '</div>',
      (sheet) => {
        sheet.querySelectorAll('.pick-ai-mom').forEach((r) => {
          r.onclick = async () => {
            const ch = state.characters.find((c) => c.id === r.dataset.cid);
            closeSheet();
            await generateAIMoment(ch);
          };
        });
      }
    );
  };

  layer.querySelectorAll('.ai-comment-btn').forEach((btn) => {
    btn.onclick = () => {
      if (state.characters.length === 0) { showToast('请先创建角色'); return; }
      const mom = state.moments.find((m) => m.id === btn.dataset.mid);
      if (!mom) return;
      openSheet('选择评论的角色',
        '<div class="ios-group">' +
          state.characters.map((ch) =>
            '<div class="ios-row clickable pick-ai-cmt" data-cid="' + esc(ch.id) + '">' +
              '<span class="ios-row-label">' + esc(ch.name) + '</span>' + ICONS.chevronRight +
            '</div>'
          ).join('') +
        '</div>',
        (sheet) => {
          sheet.querySelectorAll('.pick-ai-cmt').forEach((r) => {
            r.onclick = async () => {
              const ch = state.characters.find((c) => c.id === r.dataset.cid);
              closeSheet();
              await generateAIComment(ch, mom);
            };
          });
        }
      );
    };
  });

  layer.querySelectorAll('.del-moment-btn').forEach((btn) => {
    btn.onclick = () => {
      state.moments = state.moments.filter((m) => m.id !== btn.dataset.mid);
      saveState(); renderChatApp();
    };
  });
}

async function callSimpleAPI(systemPrompt, userPrompt) {
  const preset = getActivePreset();
  if (!preset || !preset.baseUrl || !preset.apiKey || !preset.model) {
    showToast('请先在「设置」中配置 API');
    return null;
  }
  const base = preset.baseUrl.replace(/\/+$/, '');
  const endpoint = base.endsWith('/chat/completions') ? base : (base + '/chat/completions');
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + preset.apiKey },
    body: JSON.stringify({
      model: preset.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: Number(preset.temp) || 0.85,
      max_tokens: 300
    })
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const data = await res.json();
  return (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content || '').trim();
}

async function generateAIMoment(ch) {
  showToast('正在生成角色动态...');
  try {
    const text = await callSimpleAPI(
      (ch.systemPrompt || ('你是' + ch.name)) + '\n请以第一人称发一条简短自然的朋友圈动态，不要使用任何emoji。',
      '发一条今天的日常动态。'
    );
    if (!text) return;
    state.moments.unshift({
      id: uid('mom'), author: ch.name, avatar: ch.avatar || '', text, img: '', ts: Date.now(), comments: []
    });
    saveState(); renderChatApp();
    showToast(ch.name + ' 发布了新动态');
  } catch (err) {
    showToast('生成失败：' + (err.message || '网络错误'));
  }
}

async function generateAIComment(ch, mom) {
  showToast('正在生成角色评论...');
  try {
    const text = await callSimpleAPI(
      (ch.systemPrompt || ('你是' + ch.name)) + '\n请以你的性格简短评论这条动态，不要使用任何emoji。',
      mom.author + ' 发布了动态：' + (mom.text || '[图片]')
    );
    if (!text) return;
    if (!mom.comments) mom.comments = [];
    mom.comments.push({ author: ch.name, text });
    saveState(); renderChatApp();
  } catch (err) {
    showToast('评论失败：' + (err.message || '网络错误'));
  }
}

/* --- Tab 4: 我 (User Persona) --- */
function buildMeTabHtml() {
  const persona = getActivePersona();
  const totalMsgs = Object.values(state.messages).reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0), 0);
  const personaOpts = '<option value="">未启用人设</option>' + state.settings.personas.map((p) =>
    '<option value="' + esc(p.id) + '" ' + (persona && p.id === persona.id ? 'selected' : '') + '>' + esc(p.name || '未命名') + '</option>'
  ).join('');

  return (
    '<div class="chat-card-group" style="margin-top:8px;padding:18px 16px;">' +
      '<div style="display:flex;align-items:center;gap:14px;">' +
        '<div class="avatar-circle lg">' + (persona && persona.avatar ? '<img src="' + persona.avatar + '">' : ICONS.user) + '</div>' +
        '<div style="flex:1;min-width:0;">' +
          '<div style="font-size:17px;font-weight:600;">' + esc((persona && persona.name) ? persona.name : '未设置人设') + '</div>' +
          '<div style="font-size:12.5px;color:var(--text-secondary);margin-top:4px;">' + esc((persona && persona.signature) ? persona.signature : '在下方创建或编辑你的人设') + '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="ios-section" style="padding-top:4px;">' +
      '<div class="ios-group">' +
        '<div class="ios-row">' +
          '<span class="ios-row-label">当前人设</span>' +
          '<div style="display:flex;gap:6px;align-items:center;">' +
            '<select class="ios-select" id="mePersonaSel" style="width:auto;padding:6px 10px;">' + personaOpts + '</select>' +
            '<button type="button" class="ios-btn ios-btn-secondary ios-btn-sm" id="meAddPersonaBtn">新建</button>' +
          '</div>' +
        '</div>' +
        (persona
          ? '<div class="ios-row">' +
              '<span class="ios-row-label">头像</span>' +
              '<label class="ios-btn ios-btn-secondary ios-btn-sm" style="cursor:pointer;">上传头像<input type="file" accept="image/*" id="meAvatarFile" style="display:none;"></label>' +
            '</div>' +
            '<div class="ios-row" style="flex-direction:column;align-items:stretch;gap:6px;">' +
              '<span class="ios-row-label">昵称</span>' +
              '<input class="ios-input" id="meNameIn" type="text" value="' + esc(persona.name) + '" placeholder="输入昵称" />' +
            '</div>' +
            '<div class="ios-row" style="flex-direction:column;align-items:stretch;gap:6px;">' +
              '<span class="ios-row-label">个性签名</span>' +
              '<input class="ios-input" id="meSigIn" type="text" value="' + esc(persona.signature || '') + '" placeholder="输入签名" />' +
            '</div>' +
            '<div class="ios-row" style="flex-direction:column;align-items:stretch;gap:6px;">' +
              '<span class="ios-row-label">人设描述 (注入对话上下文)</span>' +
              '<textarea class="ios-textarea" id="meDescIn" style="min-height:66px;" placeholder="描述你的身份与背景">' + esc(persona.desc || '') + '</textarea>' +
            '</div>'
          : '') +
      '</div>' +
    '</div>' +
    '<div class="ios-section">' +
      '<div class="ios-group">' +
        '<div class="ios-row"><span class="ios-row-label">已创建角色</span><span class="ios-row-value">' + state.characters.length + ' 位</span></div>' +
        '<div class="ios-row"><span class="ios-row-label">累计消息数</span><span class="ios-row-value">' + totalMsgs + ' 条</span></div>' +
        '<div class="ios-row clickable" id="meExportAllChats"><span class="ios-row-label">导出全部聊天记录 (JSON)</span>' + ICONS.chevronRight + '</div>' +
      '</div>' +
    '</div>'
  );
}

function bindMeEvents() {
  const persona = getActivePersona();
  document.getElementById('mePersonaSel').onchange = (e) => { state.settings.activePersonaId = e.target.value; saveState(); renderChatApp(); };
  document.getElementById('meAddPersonaBtn').onclick = () => {
    const p = { id: uid('per'), name: '新身份', avatar: '', signature: '', desc: '' };
    state.settings.personas.push(p);
    state.settings.activePersonaId = p.id;
    saveState(); renderChatApp();
  };
  if (persona) {
    document.getElementById('meAvatarFile').onchange = async (e) => {
      if (!e.target.files[0]) return;
      persona.avatar = await compressImage(e.target.files[0], 240, 0.85);
      saveState(); renderChatApp();
    };
    document.getElementById('meNameIn').oninput = (e) => { persona.name = e.target.value; saveState(); };
    document.getElementById('meSigIn').oninput = (e) => { persona.signature = e.target.value; saveState(); };
    document.getElementById('meDescIn').oninput = (e) => { persona.desc = e.target.value; saveState(); };
  }
  document.getElementById('meExportAllChats').onclick = () => {
    downloadFile('chat_records.json', JSON.stringify({ characters: state.characters, messages: state.messages }, null, 2), 'application/json');
    showToast('已导出聊天记录');
  };
}

/* --- Manage Group Tags Sheet --- */
function openManageGroupsSheet() {
  const renderList = (sheet) => {
    const wrap = sheet.querySelector('#grpListWrap');
    wrap.innerHTML = (state.chatGroups || []).length === 0
      ? '<div style="font-size:13px;color:var(--text-tertiary);padding:8px 0;">暂无自定义分组</div>'
      : state.chatGroups.map((g, i) =>
          '<div class="ios-row">' +
            '<span class="ios-row-label">' + esc(g) + '</span>' +
            '<button type="button" class="ios-btn ios-btn-danger ios-btn-sm del-grp-btn" data-idx="' + i + '">删除</button>' +
          '</div>'
        ).join('');
    wrap.querySelectorAll('.del-grp-btn').forEach((btn) => {
      btn.onclick = () => {
        const removed = state.chatGroups.splice(Number(btn.dataset.idx), 1)[0];
        if (activeChatTag === removed) activeChatTag = '全部';
        saveState(); renderList(sheet); renderChatApp();
      };
    });
  };

  openSheet('管理分组标签',
    '<div style="display:flex;gap:8px;">' +
      '<input class="ios-input" id="newGrpInput" type="text" placeholder="输入新分组名称" />' +
      '<button type="button" class="ios-btn ios-btn-primary ios-btn-sm" id="addGrpBtn" style="white-space:nowrap;">添加</button>' +
    '</div>' +
    '<div class="ios-group" id="grpListWrap"></div>',
    (sheet) => {
      renderList(sheet);
      sheet.querySelector('#addGrpBtn').onclick = () => {
        const val = sheet.querySelector('#newGrpInput').value.trim();
        if (!val || val === '全部' || val === '置顶') return;
        if (!state.chatGroups.includes(val)) {
          state.chatGroups.push(val);
          saveState();
          sheet.querySelector('#newGrpInput').value = '';
          renderList(sheet);
          renderChatApp();
        }
      };
    }
  );
}

/* --- Import & Create/Edit Character --- */
function handleImportCharacterFile(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const obj = JSON.parse(reader.result);
      const name = obj.name || (obj.data && obj.data.name);
      if (!name) throw new Error();
      const newChar = {
        id: uid('char'),
        name: String(name),
        subtitle: String(obj.subtitle || ''),
        group: String(obj.group || ''),
        pinned: !!obj.pinned,
        systemPrompt: String(obj.systemPrompt || (obj.data && obj.data.description) || ''),
        greeting: String(obj.greeting || (obj.data && obj.data.first_mes) || ''),
        memory: String(obj.memory || ''),
        avatar: String(obj.avatar || ''),
        linkedWorldBook: Array.isArray(obj.linkedWorldBook) ? obj.linkedWorldBook : [],
        sendMode: obj.sendMode || state.settings.defaultSendMode,
        presetId: obj.presetId || '',
        chatWp: ''
      };
      state.characters.unshift(newChar);
      state.messages[newChar.id] = Array.isArray(obj.messages)
        ? obj.messages
        : (newChar.greeting ? [{ id: uid('msg'), role: 'assistant', content: newChar.greeting, ts: Date.now() }] : []);
      saveState(); renderChatApp();
      showToast('角色已导入');
    } catch (_) {
      showToast('角色文件格式无效');
    }
  };
  reader.readAsText(file);
}

function openCharacterModal(charId) {
  const ch = charId ? state.characters.find((c) => c.id === charId) : null;
  const linked = (ch && ch.linkedWorldBook) ? ch.linkedWorldBook : [];
  const grpOpts = '<option value="">无分组</option>' + (state.chatGroups || []).map((g) =>
    '<option value="' + esc(g) + '" ' + (ch && ch.group === g ? 'selected' : '') + '>' + esc(g) + '</option>'
  ).join('');
  const wbChecks = state.worldbook.length === 0
    ? '<div style="font-size:12px;color:var(--text-tertiary);">暂无世界书条目</div>'
    : state.worldbook.map((wb) =>
        '<label style="display:flex;align-items:center;gap:8px;font-size:13px;padding:4px 0;">' +
          '<input type="checkbox" class="wb-link-cb" value="' + esc(wb.id) + '" ' + (linked.includes(wb.id) ? 'checked' : '') + '>' +
          '<span>' + esc(wb.name) + '</span>' +
        '</label>'
      ).join('');

  openSheet(ch ? '编辑角色' : '新建角色',
    '<div class="form-field">' +
      '<div class="form-label">角色头像</div>' +
      '<div style="display:flex;align-items:center;gap:12px;">' +
        '<div class="avatar-circle" id="charAvatarPreview">' + (ch && ch.avatar ? '<img src="' + ch.avatar + '">' : ICONS.user) + '</div>' +
        '<label class="ios-btn ios-btn-secondary ios-btn-sm" style="cursor:pointer;">上传头像<input type="file" accept="image/*" id="charAvatarFile" style="display:none;"></label>' +
      '</div>' +
    '</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
      '<div class="form-field"><div class="form-label">角色名称</div><input class="ios-input" id="charNameInput" type="text" value="' + esc(ch ? ch.name : '') + '" placeholder="输入名称" /></div>' +
      '<div class="form-field"><div class="form-label">分组标签</div><select class="ios-select" id="charGroupSel">' + grpOpts + '</select></div>' +
    '</div>' +
    '<div class="form-field"><div class="form-label">备注 / 个性签名</div><input class="ios-input" id="charSubInput" type="text" value="' + esc(ch ? ch.subtitle : '') + '" placeholder="可选" /></div>' +
    '<div class="form-field"><div class="form-label">人物设定 (System Prompt)</div><textarea class="ios-textarea" id="charPromptInput" placeholder="输入性格、背景与对话风格">' + esc(ch ? ch.systemPrompt : '') + '</textarea></div>' +
    '<div class="form-field"><div class="form-label">开场白 (可选)</div><textarea class="ios-textarea" id="charGreetingInput" style="min-height:56px;" placeholder="可选">' + esc(ch ? ch.greeting : '') + '</textarea></div>' +
    '<div class="form-field"><div class="form-label">长期记忆备忘 (可选)</div><textarea class="ios-textarea" id="charMemoryInput" style="min-height:56px;" placeholder="重要剧情与约定">' + esc(ch ? ch.memory : '') + '</textarea></div>' +
    '<div class="form-field"><div class="form-label">绑定世界书 (不选则自动匹配全部已启用条目)</div><div style="background:var(--bg-card);border-radius:11px;padding:8px 12px;max-height:110px;overflow-y:auto;">' + wbChecks + '</div></div>' +
    (ch ? '<button type="button" class="ios-btn ios-btn-danger" id="deleteCharBtn">删除角色与记录</button>' : ''),
    (sheet) => {
      let avatarData = ch ? ch.avatar : '';
      sheet.querySelector('#charAvatarFile').onchange = async (e) => {
        if (!e.target.files[0]) return;
        avatarData = await compressImage(e.target.files[0], 240, 0.85);
        sheet.querySelector('#charAvatarPreview').innerHTML = '<img src="' + avatarData + '">';
      };
      const delBtn = sheet.querySelector('#deleteCharBtn');
      if (delBtn) {
        delBtn.onclick = () => {
          showConfirm('删除角色', '确定删除该角色及其全部聊天记录吗？', '删除', true, () => {
            state.characters = state.characters.filter((c) => c.id !== ch.id);
            delete state.messages[ch.id];
            if (activeChatId === ch.id) activeChatId = null;
            saveState(); closeSheet(); renderChatApp();
          });
        };
      }
      sheet.querySelector('#sheetSaveBtn').onclick = () => {
        const name = sheet.querySelector('#charNameInput').value.trim();
        if (!name) { showToast('请输入角色名称'); return; }
        const linkedIds = Array.from(sheet.querySelectorAll('.wb-link-cb:checked')).map((cb) => cb.value);
        const greeting = sheet.querySelector('#charGreetingInput').value.trim();
        if (ch) {
          ch.name = name;
          ch.group = sheet.querySelector('#charGroupSel').value;
          ch.subtitle = sheet.querySelector('#charSubInput').value.trim();
          ch.systemPrompt = sheet.querySelector('#charPromptInput').value.trim();
          ch.greeting = greeting;
          ch.memory = sheet.querySelector('#charMemoryInput').value.trim();
          ch.avatar = avatarData;
          ch.linkedWorldBook = linkedIds;
        } else {
          const newChar = {
            id: uid('char'), name,
            group: sheet.querySelector('#charGroupSel').value,
            subtitle: sheet.querySelector('#charSubInput').value.trim(),
            pinned: false,
            systemPrompt: sheet.querySelector('#charPromptInput').value.trim(),
            greeting,
            memory: sheet.querySelector('#charMemoryInput').value.trim(),
            avatar: avatarData,
            linkedWorldBook: linkedIds,
            sendMode: state.settings.defaultSendMode,
            presetId: '', chatWp: ''
          };
          state.characters.unshift(newChar);
          state.messages[newChar.id] = greeting ? [{ id: uid('msg'), role: 'assistant', content: greeting, ts: Date.now() }] : [];
        }
        saveState(); closeSheet(); renderChatApp();
      };
    },
    '<button class="ios-btn ios-btn-primary ios-btn-sm" id="sheetSaveBtn" type="button">保存</button>'
  );
}

/* --- Chat Detail Room --- */
function renderChatRoom(charId) {
  const ch = state.characters.find((c) => c.id === charId);
  if (!ch) { activeChatId = null; renderChatApp(); return; }
  const layer = document.getElementById('appLayer');
  const mode = ch.sendMode || state.settings.defaultSendMode || 'auto';
  const bgStyle = ch.chatWp ? 'background-image:url(' + ch.chatWp + ');' : '';

  let previewBar = '';
  if (quotedMsg) {
    previewBar += '<div class="composer-preview-bar"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">引用：' + esc(quotedMsg.content) + '</span><button type="button" id="clearQuoteBtn" style="border:none;background:transparent;color:var(--text-secondary);cursor:pointer;">取消</button></div>';
  }
  if (pendingChatImg) {
    previewBar += '<div class="composer-preview-bar"><span>已选择图片，发送时附带</span><button type="button" id="clearImgBtn" style="border:none;background:transparent;color:var(--danger);cursor:pointer;">移除</button></div>';
  }

  layer.innerHTML =
    '<div class="app-header">' +
      '<button class="nav-back-btn" id="backToChatList" type="button">' + ICONS.back + '<span>MESSAGES</span></button>' +
      '<div class="app-title-wrap">' +
        '<div class="app-title">' + esc(ch.name) + '</div>' +
        '<div class="app-subtitle" id="chatStatusText">' + (isGenerating ? '对方正在输入...' : '在线') + '</div>' +
      '</div>' +
      '<div class="nav-actions">' +
        '<button class="icon-btn" id="chatRoomMenuBtn" type="button" title="对话设置">' + ICONS.more + '</button>' +
      '</div>' +
    '</div>' +
    '<div class="chat-room-wrap">' +
      '<div class="chat-messages" id="chatMessages" style="' + bgStyle + '"></div>' +
      '<div class="chat-composer">' +
        '<div class="composer-toolbar">' +
          '<button type="button" class="mode-pill-btn ' + (mode === 'manual' ? 'active' : '') + '" id="toggleSendModeBtn">' +
            (mode === 'manual' ? '连发模式' : '即时回复模式') +
          '</button>' +
          (mode === 'manual' ? '<button type="button" class="ios-btn ios-btn-primary ios-btn-sm" id="triggerReplyBtn" style="padding:4px 12px;font-size:12px;">请求回复</button>' : '') +
        '</div>' +
        previewBar +
        '<div class="composer-row">' +
          '<label class="icon-btn" style="cursor:pointer;flex-shrink:0;" title="上传图片">' + ICONS.photo + '<input type="file" accept="image/*" id="chatImgInput" style="display:none;"></label>' +
          '<textarea class="chat-input" id="chatInput" rows="1" placeholder="输入消息"></textarea>' +
          '<button class="chat-send-btn" id="chatSendBtn" type="button" title="发送">' + ICONS.send + '</button>' +
        '</div>' +
      '</div>' +
    '</div>';

  document.getElementById('backToChatList').onclick = () => {
    resetChatView();
    renderChatApp();
  };
  document.getElementById('chatRoomMenuBtn').onclick = () => openChatRoomMenu(ch);
  document.getElementById('toggleSendModeBtn').onclick = () => {
    ch.sendMode = (mode === 'manual') ? 'auto' : 'manual';
    saveState(); renderChatRoom(ch.id);
  };
  const trigBtn = document.getElementById('triggerReplyBtn');
  if (trigBtn) trigBtn.onclick = () => triggerAIReply(ch);

  const cq = document.getElementById('clearQuoteBtn');
  if (cq) cq.onclick = () => { quotedMsg = null; renderChatRoom(ch.id); };
  const ci = document.getElementById('clearImgBtn');
  if (ci) ci.onclick = () => { pendingChatImg = ''; renderChatRoom(ch.id); };

  document.getElementById('chatImgInput').onchange = async (e) => {
    if (!e.target.files[0]) return;
    pendingChatImg = await compressImage(e.target.files[0], 640, 0.78);
    renderChatRoom(ch.id);
  };

  const input = document.getElementById('chatInput');
  input.oninput = () => {
    input.style.height = 'auto';
    input.style.height = Math.min(110, input.scrollHeight) + 'px';
  };
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(ch); }
  };
  document.getElementById('chatSendBtn').onclick = () => handleSendMessage(ch);

  renderMessagesList(ch);
}

function renderMessagesList(ch) {
  const container = document.getElementById('chatMessages');
  if (!container) return;
  const msgs = state.messages[ch.id] || [];
  const persona = getActivePersona();
  const userAvatar = persona ? persona.avatar : '';
  const userName = (persona && persona.name) ? persona.name : '我';

  if (msgs.length === 0) {
    container.innerHTML = '<div style="text-align:center;color:var(--text-tertiary);padding:48px 20px;font-size:13.5px;">发送消息开始对话</div>';
    return;
  }

  container.innerHTML = msgs.map((m) => {
    if (m.role === 'error') {
      return (
        '<div class="msg-row system-notice">' +
          '<div class="inline-error-card">' +
            '<span>' + esc(m.content) + '</span>' +
            '<button type="button" class="ios-btn ios-btn-primary ios-btn-sm goto-settings-btn">去设置</button>' +
          '</div>' +
        '</div>'
      );
    }
    const isUser = m.role === 'user';
    const av = isUser
      ? (userAvatar ? '<img src="' + userAvatar + '">' : esc(userName.slice(0, 1)))
      : (ch.avatar ? '<img src="' + ch.avatar + '">' : esc(ch.name.slice(0, 1)));
    const actions = selectedMsgId === m.id
      ? '<div class="msg-actions-bar">' +
          '<button class="msg-act-btn" data-act="copy" data-mid="' + m.id + '">复制</button>' +
          '<button class="msg-act-btn" data-act="quote" data-mid="' + m.id + '">引用</button>' +
          '<button class="msg-act-btn" data-act="edit" data-mid="' + m.id + '">编辑</button>' +
          (!isUser ? '<button class="msg-act-btn" data-act="regen" data-mid="' + m.id + '">重新生成</button>' : '') +
          '<button class="msg-act-btn" data-act="del" data-mid="' + m.id + '" style="color:var(--danger);">删除</button>' +
        '</div>'
      : '';

    return (
      '<div class="msg-row ' + m.role + '">' +
        '<div class="avatar-circle sm">' + av + '</div>' +
        '<div class="msg-col">' +
          (m.quote ? '<div class="msg-quote">' + esc(m.quote) + '</div>' : '') +
          '<div class="msg-bubble selectable" data-mid="' + m.id + '">' +
            (m.img ? '<img class="msg-img" src="' + m.img + '" alt="图片">' : '') +
            (m.content ? formatMarkdown(m.content) : '') +
          '</div>' +
          actions +
          '<div class="msg-time">' + formatTime(m.ts) + '</div>' +
        '</div>' +
      '</div>'
    );
  }).join('');

  container.querySelectorAll('.goto-settings-btn').forEach((b) => { b.onclick = () => openApp('settings'); });
  container.querySelectorAll('.msg-bubble').forEach((b) => {
    b.onclick = () => {
      selectedMsgId = selectedMsgId === b.dataset.mid ? null : b.dataset.mid;
      renderMessagesList(ch);
    };
  });

  container.querySelectorAll('.msg-act-btn').forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const list = state.messages[ch.id] || [];
      const idx = list.findIndex((x) => x.id === btn.dataset.mid);
      if (idx === -1) return;
      const act = btn.dataset.act;
      if (act === 'copy') copyToClipboard(list[idx].content);
      else if (act === 'quote') { quotedMsg = list[idx]; selectedMsgId = null; renderChatRoom(ch.id); }
      else if (act === 'del') { list.splice(idx, 1); selectedMsgId = null; saveState(); renderMessagesList(ch); }
      else if (act === 'edit') {
        openSheet('编辑消息',
          '<textarea class="ios-textarea" id="editMsgTa" style="min-height:130px;">' + esc(list[idx].content) + '</textarea>',
          (sheet) => {
            sheet.querySelector('#sheetSaveBtn').onclick = () => {
              list[idx].content = sheet.querySelector('#editMsgTa').value;
              selectedMsgId = null; saveState(); closeSheet(); renderMessagesList(ch);
            };
          },
          '<button class="ios-btn ios-btn-primary ios-btn-sm" id="sheetSaveBtn" type="button">保存</button>'
        );
      } else if (act === 'regen') {
        list.splice(idx); selectedMsgId = null; saveState(); renderMessagesList(ch);
        triggerAIReply(ch);
      }
    };
  });

  container.scrollTop = container.scrollHeight;
}

function openChatRoomMenu(ch) {
  const presetOpts = '<option value="">跟随全局默认</option>' + state.settings.presets.map((p) =>
    '<option value="' + esc(p.id) + '" ' + (ch.presetId === p.id ? 'selected' : '') + '>' + esc(p.name) + '</option>'
  ).join('');

  openSheet('对话设置',
    '<div class="ios-group">' +
      '<div class="ios-row clickable" id="cmEditChar"><span class="ios-row-label">编辑角色资料与记忆</span>' + ICONS.chevronRight + '</div>' +
      '<div class="ios-row">' +
        '<span class="ios-row-label">当前对话 API 预设</span>' +
        '<select class="ios-select" id="cmPresetSel" style="width:auto;padding:6px 10px;">' + presetOpts + '</select>' +
      '</div>' +
      '<label class="ios-row clickable" style="cursor:pointer;"><span class="ios-row-label">设置聊天壁纸</span><input type="file" accept="image/*" id="cmWpFile" style="display:none;">' + ICONS.chevronRight + '</label>' +
      '<div class="ios-row clickable" id="cmExportTxt"><span class="ios-row-label">导出聊天记录 (TXT)</span>' + ICONS.chevronRight + '</div>' +
      '<div class="ios-row clickable" id="cmExportJson"><span class="ios-row-label">导出角色与记录 (JSON)</span>' + ICONS.chevronRight + '</div>' +
      '<div class="ios-row clickable" id="cmClearMsgs"><span class="ios-row-label" style="color:var(--danger);">清空聊天记录</span></div>' +
    '</div>',
    (sheet) => {
      sheet.querySelector('#cmEditChar').onclick = () => { closeSheet(); openCharacterModal(ch.id); };
      sheet.querySelector('#cmPresetSel').onchange = (e) => { ch.presetId = e.target.value; saveState(); showToast('已切换 API 预设'); };
      sheet.querySelector('#cmWpFile').onchange = async (e) => {
        if (!e.target.files[0]) return;
        ch.chatWp = await compressImage(e.target.files[0], 900, 0.78);
        saveState(); closeSheet(); renderChatRoom(ch.id);
      };
      sheet.querySelector('#cmExportTxt').onclick = () => {
        const msgs = (state.messages[ch.id] || []).filter((m) => m.role !== 'error');
        const txt = msgs.map((m) => '[' + formatTime(m.ts) + '] ' + (m.role === 'user' ? '我' : ch.name) + ':\n' + m.content).join('\n\n');
        downloadFile(ch.name + '_聊天记录.txt', txt, 'text/plain;charset=utf-8');
        closeSheet();
      };
      sheet.querySelector('#cmExportJson').onclick = () => {
        downloadFile(ch.name + '.json', JSON.stringify(Object.assign({}, ch, { messages: state.messages[ch.id] || [] }), null, 2), 'application/json');
        closeSheet();
      };
      sheet.querySelector('#cmClearMsgs').onclick = () => {
        closeSheet();
        showConfirm('清空聊天记录', '确定清空与「' + ch.name + '」的全部消息吗？', '清空', true, () => {
          state.messages[ch.id] = []; saveState(); renderMessagesList(ch);
        });
      };
    }
  );
}

async function handleSendMessage(ch) {
  if (isGenerating) return;
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text && !pendingChatImg) return;

  input.value = '';
  input.style.height = 'auto';

  if (!state.messages[ch.id]) state.messages[ch.id] = [];
  state.messages[ch.id] = state.messages[ch.id].filter((m) => m.role !== 'error');
  state.messages[ch.id].push({
    id: uid('msg'), role: 'user',
    content: text,
    img: pendingChatImg || '',
    quote: quotedMsg ? quotedMsg.content.slice(0, 60) : '',
    ts: Date.now()
  });
  quotedMsg = null;
  pendingChatImg = '';
  saveState();
  renderChatRoom(ch.id);

  const mode = ch.sendMode || state.settings.defaultSendMode || 'auto';
  if (mode === 'auto') await triggerAIReply(ch);
}

function collectWorldBookEntries(ch, validMsgs) {
  const linked = ch.linkedWorldBook && ch.linkedWorldBook.length > 0 ? ch.linkedWorldBook : null;
  const matched = state.worldbook.filter((entry) => {
    if (!entry.enabled) return false;
    if (linked && !linked.includes(entry.id)) return false;
    if (entry.mode === 'always') return true;
    const depth = Math.max(1, Number(entry.scanDepth) || 6);
    const scanText = validMsgs.slice(-depth).map((m) => m.content).join('\n').toLowerCase();
    const kws = (entry.keywords || '').split(/[,，]/).map((s) => s.trim().toLowerCase()).filter(Boolean);
    return kws.some((kw) => scanText.includes(kw));
  });
  matched.sort((a, b) => (Number(b.priority) || 0) - (Number(a.priority) || 0));
  return matched;
}

async function triggerAIReply(ch) {
  if (isGenerating) return;
  const preset = getActivePreset(ch.presetId);
  if (!preset || !preset.baseUrl || !preset.apiKey || !preset.model) {
    if (!state.messages[ch.id]) state.messages[ch.id] = [];
    state.messages[ch.id] = state.messages[ch.id].filter((m) => m.role !== 'error');
    state.messages[ch.id].push({ id: uid('err'), role: 'error', content: '尚未配置 API 接口、密钥或模型', ts: Date.now() });
    renderMessagesList(ch);
    return;
  }

  isGenerating = true;
  const st = document.getElementById('chatStatusText');
  const sb = document.getElementById('chatSendBtn');
  if (st) st.textContent = '对方正在输入...';
  if (sb) sb.disabled = true;

  const validMsgs = (state.messages[ch.id] || []).filter((m) => m.role === 'user' || m.role === 'assistant');
  const limit = Math.max(2, Number(preset.contextLimit) || 20);
  const recent = validMsgs.slice(-limit);
  const wbMatched = collectWorldBookEntries(ch, validMsgs);

  const beforeSys = wbMatched.filter((e) => e.position === 'before_sys').map((e) => e.content).join('\n\n');
  const afterSys = wbMatched.filter((e) => e.position === 'after_sys').map((e) => e.content).join('\n\n');
  const beforeEnd = wbMatched.filter((e) => e.position === 'before_end').map((e) => e.content).join('\n\n');

  const persona = getActivePersona();
  const sysParts = [];
  if (beforeSys) sysParts.push(beforeSys);
  if (ch.systemPrompt) sysParts.push(ch.systemPrompt);
  if (ch.memory) sysParts.push('长期记忆与备忘：\n' + ch.memory);
  if (persona && (persona.name || persona.desc)) {
    sysParts.push('对话用户设定：' + (persona.name || '用户') + (persona.desc ? '；' + persona.desc : ''));
  }
  if (afterSys) sysParts.push(afterSys);

  const apiMessages = [];
  if (sysParts.length > 0) apiMessages.push({ role: 'system', content: sysParts.join('\n\n') });
  recent.forEach((m, i) => {
    if (beforeEnd && i === recent.length - 1) apiMessages.push({ role: 'system', content: beforeEnd });
    const txt = (m.quote ? '[引用：' + m.quote + ']\n' : '') + (m.content || (m.img ? '[发送了一张图片]' : ''));
    apiMessages.push({ role: m.role, content: txt });
  });

  const aiMsg = { id: uid('msg'), role: 'assistant', content: '', ts: Date.now() };
  state.messages[ch.id].push(aiMsg);
  renderMessagesList(ch);

  try {
    const base = preset.baseUrl.replace(/\/+$/, '');
    const endpoint = base.endsWith('/chat/completions') ? base : (base + '/chat/completions');
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + preset.apiKey },
      body: JSON.stringify({
        model: preset.model,
        messages: apiMessages,
        temperature: Number(preset.temp) || 0.8,
        max_tokens: Number(preset.maxTokens) || 2048,
        stream: !!preset.stream
      })
    });

    if (!res.ok) throw new Error('HTTP ' + res.status);

    const ct = res.headers.get('content-type') || '';
    if (preset.stream && ct.includes('text/event-stream') && res.body) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buf = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() || '';
        for (const line of lines) {
          const t = line.trim();
          if (!t.startsWith('data:')) continue;
          const payload = t.slice(5).trim();
          if (payload === '[DONE]') break;
          try {
            const j = JSON.parse(payload);
            const delta = j.choices && j.choices[0] && j.choices[0].delta && j.choices[0].delta.content;
            if (delta) {
              aiMsg.content += delta;
              const bubble = document.querySelector('.msg-bubble[data-mid="' + aiMsg.id + '"]');
              if (bubble) {
                bubble.innerHTML = formatMarkdown(aiMsg.content);
                const c = document.getElementById('chatMessages');
                if (c) c.scrollTop = c.scrollHeight;
              }
            }
          } catch (_) {}
        }
      }
    } else {
      const data = await res.json();
      aiMsg.content = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
    }

    if (!aiMsg.content.trim()) aiMsg.content = '（未收到有效回复内容）';
    saveState();
    renderMessagesList(ch);
  } catch (err) {
    state.messages[ch.id] = state.messages[ch.id].filter((m) => m.id !== aiMsg.id);
    saveState(); renderMessagesList(ch);
    showToast('请求失败：' + (err.message || '网络错误'));
  } finally {
    isGenerating = false;
    const st2 = document.getElementById('chatStatusText');
    const sb2 = document.getElementById('chatSendBtn');
    if (st2) st2.textContent = '在线';
    if (sb2) sb2.disabled = false;
  }
}
