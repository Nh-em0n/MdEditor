const STORAGE_KEY = 'mdeditor.v1';

const DEFAULT_SETTINGS = {
  theme: 'light',
  uiFont: 'Inter',
  editorFont: 'JetBrains Mono',
  fontSize: 15,
  lineHeight: 1.7,
  previewWidth: 'comfortable',
  syncScroll: true,
  autoRender: true,
  autoSnippets: true,
  html: true,
  breaks: true,
  viewMode: 'split',
  splitLayout: 'horizontal',
  docTitle: 'Untitled document',
};

export function getDefaultSettings() {
  return { ...DEFAULT_SETTINGS };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch (err) {
    console.warn('Failed to load saved state:', err);
    return null;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    console.warn('Failed to save state:', err);
    return false;
  }
}

export function clearState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (err) {
    console.warn('Failed to clear state:', err);
    return false;
  }
}

export function mergeSettings(savedSettings) {
  return {
    ...DEFAULT_SETTINGS,
    ...(savedSettings && typeof savedSettings === 'object' ? savedSettings : {}),
  };
}

export function debounce(fn, delay = 250) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}
