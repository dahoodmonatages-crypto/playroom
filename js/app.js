/** PLAYROOM boot */
(function () {
  // Tiny silent click buffer (generated)
  const clickAudio = document.getElementById('sfx-click');
  if (clickAudio) {
    // short data URI click
    clickAudio.src =
      'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdH2Onp2KdW1xg4yWlId2bXR7h5ORhXNrdn6HkI+DdWx1foeQj4N1bHV+h5CPg3VsdX6HkI+DdWx1foeQj4N1bHV+h5CPg3VsdX6HkI+DdWx1foeQj4N1bHV+h5CPg3VsdX6HkI+DdWx1foeQj4M=';
  }

  function renderTabStrip() {
    const { tabs, activeId } = Tabs.getState();
    const el = document.getElementById('tabs');
    el.innerHTML = tabs
      .map(
        (t) => `
      <div class="tab ${t.id === activeId ? 'active' : ''}" data-id="${t.id}" title="${t.title}">
        <span class="tab-title">${escapeHtml(t.title)}</span>
        <button type="button" class="tab-close" data-close="${t.id}" aria-label="Close">×</button>
      </div>`
      )
      .join('');

    el.querySelectorAll('.tab').forEach((node) => {
      node.addEventListener('click', (e) => {
        if (e.target.closest('.tab-close')) return;
        Tabs.activate(node.dataset.id);
      });
    });
    el.querySelectorAll('.tab-close').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeTab(btn.dataset.close);
      });
    });

    updateChrome();
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function updateChrome() {
    const tab = Tabs.getActive();
    const back = document.getElementById('btn-back');
    const fwd = document.getElementById('btn-forward');
    back.disabled = !Tabs.canBack();
    fwd.disabled = !Tabs.canForward();

    const address = document.getElementById('address-bar');
    const title = document.getElementById('page-title');
    if (tab) {
      address.value = tab.url || '';
      title.textContent = tab.title || '';
    } else {
      address.value = 'playroom://home';
      title.textContent = 'Home';
    }

    if (!tab || tab.kind === 'view') {
      Launcher.showViews();
      if (tab && tab.viewId) showView(tab.viewId);
    } else {
      Launcher.showPlayerFor(tab.id);
      if (!document.querySelector(`.player-frame[data-tab-id="${tab.id}"]`)) {
        Launcher.mountPlayer(tab);
      }
    }
  }

  function showView(viewId) {
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    const el = document.getElementById('view-' + viewId);
    if (el) el.classList.add('active');

    document.querySelectorAll('.nav-item').forEach((n) => {
      n.classList.toggle('active', n.dataset.view === viewId);
    });
  }

  function navigateToView(viewId) {
    const titles = {
      home: 'Home',
      games: 'Games',
      apps: 'Apps',
      streaming: 'Streaming',
      favorites: 'Favorites',
      recent: 'Recent',
      settings: 'Settings',
      customize: 'Customize'
    };
    const tab = Tabs.getActive();
    if (tab && tab.kind === 'view') {
      Tabs.updateTab(tab.id, {
        viewId,
        title: titles[viewId] || viewId,
        url: 'playroom://' + viewId
      });
      Tabs.pushHistory('playroom://' + viewId);
    } else {
      Tabs.createViewTab(viewId, titles[viewId] || viewId);
    }
    showView(viewId);
    if (viewId === 'favorites') Library.renderFavorites();
    if (viewId === 'recent') Library.renderRecent();
    if (viewId === 'customize') Library.renderCustomShortcuts();
  }

  function closeTab(id) {
    const removed = Tabs.close(id);
    if (removed && removed.kind === 'content') {
      Launcher.removePlayer(id);
    }
    if (Tabs.getState().tabs.length === 0) {
      Tabs.createViewTab('home', 'Home');
    }
  }

  function refreshLists() {
    Library.renderHomeQuick();
    Library.renderGames({
      category: document.getElementById('category-filter')?.value,
      q: document.getElementById('games-search')?.value
    });
    Library.renderApps();
    Library.renderStreaming();
    Library.renderFavorites();
    Library.renderRecent();
    Library.renderCustomShortcuts();
  }

  window.Playroom = {
    closeTab,
    refreshLists
  };

  async function init() {
    SettingsUI.apply();
    SettingsUI.bind();

    await Library.load();
    Library.fillCategorySelect();
    refreshLists();

    Tabs.onChange(() => {
      renderTabStrip();
    });
    Tabs.createViewTab('home', 'Home');

    // Sidebar nav
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        Launcher.playClick();
        navigateToView(btn.dataset.view);
      });
    });

    document.getElementById('sidebar-toggle')?.addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('collapsed');
    });

    document.getElementById('btn-home')?.addEventListener('click', () => {
      navigateToView('home');
    });

    document.getElementById('btn-back')?.addEventListener('click', () => {
      Tabs.goBack();
      const tab = Tabs.getActive();
      if (tab?.kind === 'view' && tab.url.startsWith('playroom://')) {
        showView(tab.url.replace('playroom://', ''));
      } else if (tab?.kind === 'content') {
        Launcher.refreshActive();
      }
    });

    document.getElementById('btn-forward')?.addEventListener('click', () => {
      Tabs.goForward();
      const tab = Tabs.getActive();
      if (tab?.kind === 'view' && tab.url.startsWith('playroom://')) {
        showView(tab.url.replace('playroom://', ''));
      } else if (tab?.kind === 'content') {
        Launcher.refreshActive();
      }
    });

    document.getElementById('btn-refresh')?.addEventListener('click', () => {
      const tab = Tabs.getActive();
      if (tab?.kind === 'content') Launcher.refreshActive();
      else refreshLists();
    });

    document.getElementById('btn-new-tab')?.addEventListener('click', () => {
      Launcher.openExternalActive();
    });

    document.getElementById('btn-fullscreen')?.addEventListener('click', () => {
      const tab = Tabs.getActive();
      const target =
        tab?.kind === 'content'
          ? document.querySelector(`.player-frame[data-tab-id="${tab.id}"]`) || document.getElementById('player-root')
          : document.documentElement;
      if (!document.fullscreenElement) {
        target.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.();
      }
    });

    document.getElementById('btn-add-tab')?.addEventListener('click', () => {
      Tabs.createViewTab('home', 'Home');
    });

    document.getElementById('category-filter')?.addEventListener('change', (e) => {
      Library.renderGames({
        category: e.target.value,
        q: document.getElementById('games-search')?.value
      });
    });

    document.getElementById('games-search')?.addEventListener('input', (e) => {
      Library.renderGames({
        category: document.getElementById('category-filter')?.value,
        q: e.target.value
      });
    });

    document.getElementById('global-search')?.addEventListener('input', (e) => {
      const q = e.target.value.trim();
      if (q.length >= 1) {
        navigateToView('games');
        document.getElementById('games-search').value = q;
        Library.renderGames({ category: 'all', q });
      }
    });

    document.getElementById('clear-recent')?.addEventListener('click', () => {
      Storage.update({ recent: [] });
      refreshLists();
    });

    // Keyboard
    document.addEventListener('keydown', (e) => {
      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        document.getElementById('btn-back')?.click();
      }
      if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        document.getElementById('btn-forward')?.click();
      }
      if (e.key === 'F11') {
        e.preventDefault();
        document.getElementById('btn-fullscreen')?.click();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
