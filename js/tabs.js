/** Internal tab manager */
const Tabs = (() => {
  let tabs = [];
  let activeId = null;
  let idSeq = 1;
  const listeners = new Set();

  function emit() {
    listeners.forEach((fn) => fn(getState()));
  }

  function onChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function getState() {
    return { tabs: [...tabs], activeId };
  }

  function createViewTab(viewId, title) {
    const id = 't' + idSeq++;
    const tab = {
      id,
      kind: 'view',
      viewId,
      title: title || viewId,
      url: 'playroom://' + viewId,
      history: ['playroom://' + viewId],
      histIndex: 0
    };
    tabs.push(tab);
    activeId = id;
    emit();
    return tab;
  }

  function createContentTab({ title, url, method, itemId, meta }) {
    const id = 't' + idSeq++;
    const tab = {
      id,
      kind: 'content',
      title: title || 'Untitled',
      url,
      method: method || 'iframe',
      itemId: itemId || null,
      meta: meta || {},
      history: [url],
      histIndex: 0,
      loadError: false
    };
    tabs.push(tab);
    activeId = id;
    emit();
    return tab;
  }

  function activate(id) {
    if (!tabs.find((t) => t.id === id)) return;
    activeId = id;
    emit();
  }

  function close(id) {
    const idx = tabs.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    const [removed] = tabs.splice(idx, 1);
    if (activeId === id) {
      const next = tabs[idx] || tabs[idx - 1] || null;
      activeId = next ? next.id : null;
    }
    emit();
    return removed;
  }

  function updateTab(id, patch) {
    const t = tabs.find((x) => x.id === id);
    if (!t) return;
    Object.assign(t, patch);
    emit();
  }

  function getActive() {
    return tabs.find((t) => t.id === activeId) || null;
  }

  function ensureHome() {
    if (tabs.length === 0) {
      return createViewTab('home', 'Home');
    }
    return getActive();
  }

  function canBack() {
    const t = getActive();
    return t && t.histIndex > 0;
  }

  function canForward() {
    const t = getActive();
    return t && t.histIndex < t.history.length - 1;
  }

  function goBack() {
    const t = getActive();
    if (!t || t.histIndex <= 0) return;
    t.histIndex -= 1;
    t.url = t.history[t.histIndex];
    emit();
  }

  function goForward() {
    const t = getActive();
    if (!t || t.histIndex >= t.history.length - 1) return;
    t.histIndex += 1;
    t.url = t.history[t.histIndex];
    emit();
  }

  function pushHistory(url) {
    const t = getActive();
    if (!t) return;
    t.history = t.history.slice(0, t.histIndex + 1);
    t.history.push(url);
    t.histIndex = t.history.length - 1;
    t.url = url;
    emit();
  }

  return {
    onChange,
    getState,
    createViewTab,
    createContentTab,
    activate,
    close,
    updateTab,
    getActive,
    ensureHome,
    canBack,
    canForward,
    goBack,
    goForward,
    pushHistory
  };
})();
