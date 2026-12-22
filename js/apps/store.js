import { showToast } from './utils.js';

export const STORAGE_KEY = 'ai_little_phone_v3';

export function getDefaultLayout() {
  return {
    pageCount: 1,
    apps: {
      chat: { zone: 'grid', page: 0, col: 1, row: 1 },
      worldbook: { zone: 'grid', page: 0, col: 2, row: 1 },
      appearance: { zone: 'grid', page: 0, col: 3, row: 1 },
      settings: { zone: 'dock', index: 0 }
    }
  };
}

export function getDefaultState() {
  return {
    layout: getDefaultLayout(),
    appearance: {
      customHomeWp: '',
      wpBlur: 0,
      wpDim: 0,
      iconStyle: 'card',
      customIcons: {},
      showLabels: true,
      dockOpacity: 70
    },
    settings: {
      presets: [
        {
          id: 'preset_default',
          name: '默认配置',
          baseUrl: '',
          apiKey: '',
          model: '',
          temp: 0.8,
          maxTokens: 2048,
          contextLimit: 20,
          stream: true
        }
      ],
      activePresetId: 'preset_default',
      defaultSendMode: 'auto',
      personas: [],
      activePersonaId: ''
    },
    chatGroups: ['特别关心'],
    characters: [],
    messages: {},
    moments: [],
    worldbook: []
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw);
    const def = getDefaultState();
    return {
      layout: Object.assign(def.layout, parsed.layout || {}),
      appearance: Object.assign(def.appearance, parsed.appearance || {}),
      settings: Object.assign(def.settings, parsed.settings || {}),
      chatGroups: Array.isArray(parsed.chatGroups) ? parsed.chatGroups : def.chatGroups,
      characters: Array.isArray(parsed.characters) ? parsed.characters : [],
      messages: parsed.messages && typeof parsed.messages === 'object' ? parsed.messages : {},
      moments: Array.isArray(parsed.moments) ? parsed.moments : [],
      worldbook: Array.isArray(parsed.worldbook) ? parsed.worldbook : []
    };
  } catch (e) {
    return getDefaultState();
  }
}

export const state = loadState();

export function replaceState(nextState) {
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, nextState);
}

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    showToast('存储空间不足，请清理部分图片或记录');
  }
}

export function getActivePreset(overrideId) {
  const list = state.settings.presets || [];
  const id = overrideId || state.settings.activePresetId;
  return list.find((p) => p.id === id) || list[0];
}

export function getActivePersona() {
  const list = state.settings.personas || [];
  return list.find((p) => p.id === state.settings.activePersonaId) || null;
}
