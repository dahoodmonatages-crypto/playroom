/** Launch items into internal tabs or external windows */
const Launcher = (() => {
  const EMBED_TIMEOUT_MS = 12000;

  function toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => {
      el.hidden = true;
    }, 3200);
  }

  function playClick() {
    const s = Storage.read().settings;
    if (!s.clickSound) return;
    const a = document.getElementById('sfx-click');
    if (!a) return;
    try {
      a.currentTime = 0;
      a.play().catch(() => {});
    } catch (_) {}
  }

  function openItem(item) {
    playClick();
    const method = item.method || 'iframe';
    const title = item.name || item.title || 'Page';
    const url = item.url;

    if (!url) {
      toast('No URL for this item.');
      return;
    }

    if (method === 'external') {
      window.open(url, '_blank', 'noopener,noreferrer');
      toast('Opened externally (embed not supported for this site).');
      addRecent(item);
      return;
    }

    // iframe attempt
    const tab = Tabs.createContentTab({
      title,
      url,
      method: 'iframe',
      itemId: item.id || null,
      meta: item
    });
    addRecent(item);
    mountPlayer(tab);
  }

  function addRecent(item) {
    const data = Storage.read();
    const entry = {
      id: item.id || item.url,
      name: item.name || item.title,
      url: item.url,
      method: item.method || 'iframe',
      category: item.category || '',
      icon: item.icon || ''
    };
    data.recent = [entry, ...data.recent.filter((r) => r.id !== entry.id)].slice(0, 40);
    Storage.write(data);
    if (window.Playroom && window.Playroom.refreshLists) {
      window.Playroom.refreshLists();
    }
  }

  function mountPlayer(tab) {
    const root = document.getElementById('player-root');
    let frame = root.querySelector(`[data-tab-id="${tab.id}"]`);
    if (!frame) {
      frame = document.createElement('div');
      frame.className = 'player-frame';
      frame.dataset.tabId = tab.id;

      const iframe = document.createElement('iframe');
      iframe.setAttribute('allow', 'fullscreen; gamepad; autoplay; clipboard-read; clipboard-write');
      iframe.setAttribute('allowfullscreen', '');
      iframe.referrerPolicy = 'no-referrer';
      iframe.loading = 'eager';
      iframe.src = tab.url;
      iframe.title = tab.title;

      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        // Can't reliably detect X-Frame-Options; show soft helper after timeout if still opaque
        // We don't force error — many games load fine without onload firing cross-origin
      }, EMBED_TIMEOUT_MS);

      iframe.addEventListener('load', () => {
        settled = true;
        clearTimeout(timer);
      });

      frame.appendChild(iframe);
      root.appendChild(frame);

      // Manual "having trouble?" is available via refresh / open external
    }
    showPlayerFor(tab.id);
  }

  function showPlayerFor(tabId) {
    const root = document.getElementById('player-root');
    const viewRoot = document.getElementById('view-root');
    root.hidden = false;
    viewRoot.style.display = 'none';
    root.querySelectorAll('.player-frame').forEach((f) => {
      f.classList.toggle('active', f.dataset.tabId === tabId);
    });
  }

  function showViews() {
    const root = document.getElementById('player-root');
    const viewRoot = document.getElementById('view-root');
    root.hidden = true;
    viewRoot.style.display = '';
    root.querySelectorAll('.player-frame').forEach((f) => f.classList.remove('active'));
  }

  function removePlayer(tabId) {
    const root = document.getElementById('player-root');
    const frame = root.querySelector(`[data-tab-id="${tabId}"]`);
    if (frame) frame.remove();
  }

  function refreshActive() {
    const tab = Tabs.getActive();
    if (!tab || tab.kind !== 'content') return;
    const root = document.getElementById('player-root');
    const frame = root.querySelector(`[data-tab-id="${tab.id}"]`);
    const iframe = frame && frame.querySelector('iframe');
    if (iframe) {
      iframe.src = tab.url;
      tab.loadError = false;
      // remove any error overlay
      const err = frame.querySelector('.embed-error');
      if (err) err.remove();
      iframe.hidden = false;
    }
  }

  function showEmbedError(tab, reason) {
    const root = document.getElementById('player-root');
    let frame = root.querySelector(`[data-tab-id="${tab.id}"]`);
    if (!frame) {
      frame = document.createElement('div');
      frame.className = 'player-frame active';
      frame.dataset.tabId = tab.id;
      root.appendChild(frame);
    }
    const iframe = frame.querySelector('iframe');
    if (iframe) iframe.hidden = true;
    let err = frame.querySelector('.embed-error');
    if (!err) {
      const tpl = document.getElementById('embed-error-tpl');
      err = tpl.content.cloneNode(true).querySelector('.embed-error');
      frame.appendChild(err);
    }
    err.querySelector('.embed-reason').textContent =
      reason || 'This website refuses to be embedded (X-Frame-Options / CSP) or failed to load.';
    err.querySelector('.open-external').onclick = () => {
      window.open(tab.url, '_blank', 'noopener,noreferrer');
    };
    err.querySelector('.close-tab').onclick = () => {
      window.Playroom.closeTab(tab.id);
    };
    Tabs.updateTab(tab.id, { loadError: true });
    showPlayerFor(tab.id);
  }

  function openExternalActive() {
    const tab = Tabs.getActive();
    if (tab && tab.url && !tab.url.startsWith('playroom://')) {
      window.open(tab.url, '_blank', 'noopener,noreferrer');
    }
  }

  return {
    openItem,
    mountPlayer,
    showPlayerFor,
    showViews,
    removePlayer,
    refreshActive,
    showEmbedError,
    openExternalActive,
    toast,
    playClick,
    addRecent
  };
})();
