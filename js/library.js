/** Catalog rendering and search */
const Library = (() => {
  let games = [];
  let apps = [];
  let streaming = [];

  async function load() {
    const [g, a] = await Promise.all([
      fetch('data/games.json').then((r) => r.json()),
      fetch('data/apps.json').then((r) => r.json())
    ]);
    games = g.games || g;
    apps = a.apps || [];
    streaming = a.streaming || [];
    return { games, apps, streaming };
  }

  function categories() {
    const set = new Set();
    games.forEach((g) => {
      if (g.category) set.add(g.category);
    });
    return [...set].sort();
  }

  function isFavorite(id) {
    return Storage.read().favorites.includes(id);
  }

  function toggleFavorite(id) {
    const data = Storage.read();
    if (data.favorites.includes(id)) {
      data.favorites = data.favorites.filter((x) => x !== id);
    } else {
      data.favorites.push(id);
    }
    Storage.write(data);
    return data.favorites.includes(id);
  }

  function tileHtml(item, opts = {}) {
    const fav = item.id && isFavorite(item.id);
    const methodBadge = item.method === 'external' ? 'ext' : '';
    const icon = item.icon
      ? `<img src="${escapeAttr(item.icon)}" alt="" loading="lazy" onerror="this.parentElement.textContent='▶'" />`
      : '▶';
    return `
      <div class="tile" data-id="${escapeAttr(item.id || '')}" data-url="${escapeAttr(item.url || '')}" role="button" tabindex="0">
        ${methodBadge ? `<span class="tile-badge">${methodBadge}</span>` : ''}
        ${item.id ? `<button type="button" class="tile-fav ${fav ? 'on' : ''}" data-fav="${escapeAttr(item.id)}" title="Favorite">${fav ? '★' : '☆'}</button>` : ''}
        <div class="tile-icon">${icon}</div>
        <div class="tile-name">${escapeHtml(item.name || item.title || 'Untitled')}</div>
      </div>
    `;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(s) {
    return escapeHtml(s).replace(/'/g, '&#39;');
  }

  function bindGrid(container, items) {
    if (!container) return;
    container.innerHTML = items.map((i) => tileHtml(i)).join('') || '';
    container.querySelectorAll('.tile').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('.tile-fav')) return;
        const id = el.dataset.id;
        const item =
          games.find((g) => g.id === id) ||
          apps.find((g) => g.id === id) ||
          streaming.find((g) => g.id === id) ||
          Storage.read().customShortcuts.find((g) => g.id === id) ||
          Storage.read().recent.find((g) => g.id === id) ||
          { id, name: el.querySelector('.tile-name')?.textContent, url: el.dataset.url, method: 'iframe' };
        Launcher.openItem(item);
      });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          el.click();
        }
      });
    });
    container.querySelectorAll('.tile-fav').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const on = toggleFavorite(btn.dataset.fav);
        btn.classList.toggle('on', on);
        btn.textContent = on ? '★' : '☆';
        if (window.Playroom && window.Playroom.refreshLists) window.Playroom.refreshLists();
      });
    });
  }

  function renderGames(filter = {}) {
    let list = [...games];
    const q = (filter.q || '').trim().toLowerCase();
    const cat = filter.category || 'all';
    if (cat && cat !== 'all') list = list.filter((g) => g.category === cat);
    if (q) {
      list = list.filter(
        (g) =>
          (g.name || '').toLowerCase().includes(q) ||
          (g.category || '').toLowerCase().includes(q)
      );
    }
    bindGrid(document.getElementById('games-grid'), list);
  }

  function renderApps() {
    bindGrid(document.getElementById('apps-grid'), apps);
  }

  function renderStreaming() {
    bindGrid(document.getElementById('streaming-grid'), streaming);
  }

  function renderFavorites() {
    const ids = Storage.read().favorites;
    const list = ids
      .map((id) => games.find((g) => g.id === id) || apps.find((g) => g.id === id))
      .filter(Boolean);
    bindGrid(document.getElementById('favorites-grid'), list);
    const empty = document.getElementById('favorites-empty');
    if (empty) empty.hidden = list.length > 0;
  }

  function renderRecent() {
    bindGrid(document.getElementById('recent-grid'), Storage.read().recent);
    bindGrid(document.getElementById('home-recent'), Storage.read().recent.slice(0, 12));
  }

  function renderHomeQuick() {
    const featured = games.slice(0, 12);
    bindGrid(document.getElementById('home-quick'), featured);
    const chips = document.getElementById('home-categories');
    if (chips) {
      chips.innerHTML = categories()
        .map((c) => `<button type="button" class="chip" data-cat="${escapeAttr(c)}">${escapeHtml(c)}</button>`)
        .join('');
      chips.querySelectorAll('.chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelector('.nav-item[data-view="games"]')?.click();
          const sel = document.getElementById('category-filter');
          if (sel) {
            sel.value = btn.dataset.cat;
            renderGames({ category: btn.dataset.cat, q: document.getElementById('games-search')?.value });
          }
        });
      });
    }
  }

  function fillCategorySelect() {
    const sel = document.getElementById('category-filter');
    if (!sel) return;
    const current = sel.value;
    sel.innerHTML =
      '<option value="all">All categories</option>' +
      categories()
        .map((c) => `<option value="${escapeAttr(c)}">${escapeHtml(c)}</option>`)
        .join('');
    sel.value = current || 'all';
  }

  function renderCustomShortcuts() {
    const list = Storage.read().customShortcuts;
    bindGrid(document.getElementById('custom-shortcuts-grid'), list);
  }

  function getGames() {
    return games;
  }

  function findById(id) {
    return (
      games.find((g) => g.id === id) ||
      apps.find((g) => g.id === id) ||
      streaming.find((g) => g.id === id)
    );
  }

  return {
    load,
    categories,
    renderGames,
    renderApps,
    renderStreaming,
    renderFavorites,
    renderRecent,
    renderHomeQuick,
    fillCategorySelect,
    renderCustomShortcuts,
    getGames,
    findById,
    toggleFavorite,
    isFavorite
  };
})();
