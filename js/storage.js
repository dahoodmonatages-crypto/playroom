/** PLAYROOM localStorage helpers */
const Storage = (() => {
  const KEY = 'playroom_v1';

  const defaults = {
    favorites: [],
    recent: [],
    customShortcuts: [],
    settings: {
      clickSound: true,
      hoverSound: false,
      particles: false,
      accent: '#7c5cfc',
      siteName: 'PLAYROOM',
      tileShape: 'rounded',
      wallpaper: null,
      musicDataUrl: null,
      volume: 0.3,
      muted: false
    },
    closedTabs: []
  };

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return structuredClone(defaults);
      const data = JSON.parse(raw);
      return {
        ...structuredClone(defaults),
        ...data,
        settings: { ...defaults.settings, ...(data.settings || {}) }
      };
    } catch {
      return structuredClone(defaults);
    }
  }

  function write(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  function update(partial) {
    const cur = read();
    const next = { ...cur, ...partial };
    if (partial.settings) {
      next.settings = { ...cur.settings, ...partial.settings };
    }
    write(next);
    return next;
  }

  function exportJson() {
    return JSON.stringify(read(), null, 2);
  }

  function importJson(text) {
    const data = JSON.parse(text);
    if (typeof data !== 'object' || data === null) throw new Error('Invalid file');
    const merged = {
      ...structuredClone(defaults),
      favorites: Array.isArray(data.favorites) ? data.favorites : [],
      recent: Array.isArray(data.recent) ? data.recent : [],
      customShortcuts: Array.isArray(data.customShortcuts) ? data.customShortcuts : [],
      settings: { ...defaults.settings, ...(data.settings && typeof data.settings === 'object' ? data.settings : {}) },
      closedTabs: Array.isArray(data.closedTabs) ? data.closedTabs : []
    };
    write(merged);
    return merged;
  }

  function reset() {
    localStorage.removeItem(KEY);
    return structuredClone(defaults);
  }

  return { read, write, update, exportJson, importJson, reset, defaults };
})();
