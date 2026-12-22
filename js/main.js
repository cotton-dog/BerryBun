import { closeSheet } from './utils.js';
import { initSplash } from './splash.js';
import {
  updateClock, initBattery, applyAppearance, cleanupEmptyPages,
  renderHomeScreen, initPageSwipe, setEditMode, getEditMode,
  closeApp, registerAppRenderer
} from './desktop.js';
import { renderChatApp, resetChatView } from './apps/chat.js';
import { renderWorldBookApp } from './apps/worldbook.js';
import { renderAppearanceApp } from './apps/appearance.js';
import { renderSettingsApp } from './apps/settings.js';

// 1. Register App Renderers
registerAppRenderer('chat', renderChatApp, resetChatView);
registerAppRenderer('worldbook', renderWorldBookApp);
registerAppRenderer('appearance', renderAppearanceApp);
registerAppRenderer('settings', renderSettingsApp);

// 2. Bind Global Controls
const editDoneBtn = document.getElementById('editDoneBtn');
if (editDoneBtn) editDoneBtn.onclick = () => setEditMode(false);

const homeIndicator = document.getElementById('homeIndicator');
if (homeIndicator) {
  homeIndicator.onclick = () => {
    if (getEditMode()) setEditMode(false);
    closeSheet();
    closeApp();
  };
}

// 3. Initialize Desktop, Clock & Battery
applyAppearance();
cleanupEmptyPages();
renderHomeScreen();
initPageSwipe();
updateClock();
setInterval(updateClock, 10000);
initBattery();
initSplash();

// 4. Register PWA Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
