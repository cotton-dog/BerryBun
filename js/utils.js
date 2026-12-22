export function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatMarkdown(text) {
  let s = esc(text);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  s = s.replace(/\n/g, '<br>');
  return s;
}

export function formatTime(ts) {
  const d = ts ? new Date(ts) : new Date();
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

export function uid(prefix) {
  return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
}

export function compressImage(file, maxSize, quality) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxSize || h > maxSize) {
          if (w > h) {
            h = Math.round((h * maxSize) / w);
            w = maxSize;
          } else {
            w = Math.round((w * maxSize) / h);
            h = maxSize;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality || 0.8));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function copyToClipboard(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast('已复制到剪贴板');
  } catch (e) {
    showToast('复制失败');
  }
}

export function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

let toastTimer = null;
export function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

export function openSheet(title, bodyHtml, onMount, rightActionHtml) {
  const backdrop = document.getElementById('modalBackdrop');
  const sheet = document.getElementById('modalSheet');
  sheet.innerHTML =
    '<div class="modal-header">' +
      '<button class="ios-btn ios-btn-secondary ios-btn-sm" id="sheetCancelBtn" type="button">关闭</button>' +
      '<div class="modal-title">' + esc(title) + '</div>' +
      (rightActionHtml || '<div style="width:52px;"></div>') +
    '</div>' +
    '<div class="modal-body" id="sheetBody">' + bodyHtml + '</div>';
  backdrop.classList.add('open');
  document.getElementById('sheetCancelBtn').onclick = closeSheet;
  backdrop.onclick = (e) => { if (e.target === backdrop) closeSheet(); };
  if (onMount) onMount(sheet);
}

export function closeSheet() {
  const backdrop = document.getElementById('modalBackdrop');
  if (backdrop) backdrop.classList.remove('open');
}

export function showConfirm(title, msg, confirmText, isDanger, onConfirm) {
  const backdrop = document.getElementById('dialogBackdrop');
  const card = document.getElementById('dialogCard');
  card.innerHTML =
    '<div class="dialog-content">' +
      '<div class="dialog-title">' + esc(title) + '</div>' +
      '<div class="dialog-msg">' + esc(msg) + '</div>' +
    '</div>' +
    '<div class="dialog-actions">' +
      '<button class="dialog-btn" id="dlgCancel" type="button">取消</button>' +
      '<button class="dialog-btn ' + (isDanger ? 'danger' : '') + '" id="dlgOk" type="button">' + esc(confirmText || '确定') + '</button>' +
    '</div>';
  backdrop.classList.add('open');
  document.getElementById('dlgCancel').onclick = () => backdrop.classList.remove('open');
  document.getElementById('dlgOk').onclick = () => {
    backdrop.classList.remove('open');
    if (onConfirm) onConfirm();
  };
}
