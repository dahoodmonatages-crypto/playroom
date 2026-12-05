/** Theme, wallpaper, music, import/export */
const SettingsUI = (() => {
  function apply(settings) {
    const s = settings || Storage.read().settings;
    document.documentElement.style.setProperty('--accent', s.accent || '#7c5cfc');
    document.documentElement.style.setProperty(
      '--accent-dim',
      hexToRgba(s.accent || '#7c5cfc', 0.2)
    );

    const name = s.siteName || 'PLAYROOM';
    document.getElementById('site-name').textContent = name;
    document.getElementById('hero-name').textContent = name;
    document.title = name;
    document.getElementById('set-sitename').value = name;
    document.getElementById('set-accent').value = s.accent || '#7c5cfc';
    document.getElementById('set-click-sound').checked = !!s.clickSound;
    document.getElementById('set-hover-sound').checked = !!s.hoverSound;
    document.getElementById('set-particles').checked = !!s.particles;
    document.getElementById('set-tile-shape').value = s.tileShape || 'rounded';

    document.body.classList.remove('tiles-rounded', 'tiles-square', 'tiles-compact');
    document.body.classList.add('tiles-' + (s.tileShape || 'rounded'));

    if (s.wallpaper) {
      document.documentElement.style.setProperty('--wallpaper', `url("${s.wallpaper}")`);
    } else {
      document.documentElement.style.setProperty('--wallpaper', 'none');
    }

    const music = document.getElementById('bg-music');
    const vol = document.getElementById('music-volume');
    if (vol) vol.value = s.volume ?? 0.3;
    if (music) {
      music.volume = s.muted ? 0 : Number(s.volume ?? 0.3);
      if (s.musicDataUrl) {
        if (music.src !== s.musicDataUrl) music.src = s.musicDataUrl;
      }
    }
    updateMuteIcon(s.muted);
  }

  function hexToRgba(hex, a) {
    const h = hex.replace('#', '');
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const n = parseInt(full, 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return `rgba(${r},${g},${b},${a})`;
  }

  function updateMuteIcon(muted) {
    const btn = document.getElementById('music-mute');
    if (btn) btn.textContent = muted ? '🔇' : '🔊';
  }

  function bind() {
    document.getElementById('set-accent')?.addEventListener('input', (e) => {
      Storage.update({ settings: { accent: e.target.value } });
      apply();
    });
    document.getElementById('set-sitename')?.addEventListener('change', (e) => {
      const v = e.target.value.trim() || 'PLAYROOM';
      Storage.update({ settings: { siteName: v } });
      apply();
    });
    document.getElementById('set-tile-shape')?.addEventListener('change', (e) => {
      Storage.update({ settings: { tileShape: e.target.value } });
      apply();
    });
    ['set-click-sound', 'set-hover-sound', 'set-particles'].forEach((id) => {
      document.getElementById(id)?.addEventListener('change', (e) => {
        const map = {
          'set-click-sound': 'clickSound',
          'set-hover-sound': 'hoverSound',
          'set-particles': 'particles'
        };
        Storage.update({ settings: { [map[id]]: e.target.checked } });
      });
    });

    document.getElementById('set-wallpaper')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 2.5 * 1024 * 1024) {
        Launcher.toast('Image too large (max ~2.5MB for localStorage).');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        try {
          Storage.update({ settings: { wallpaper: reader.result } });
          apply();
        } catch {
          Launcher.toast('Could not save wallpaper (storage full).');
        }
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('clear-wallpaper')?.addEventListener('click', () => {
      Storage.update({ settings: { wallpaper: null } });
      apply();
    });

    document.getElementById('set-music')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 4 * 1024 * 1024) {
        Launcher.toast('Audio too large (max ~4MB).');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        try {
          Storage.update({ settings: { musicDataUrl: reader.result } });
          apply();
          Launcher.toast('Music saved. Press play in the sidebar.');
        } catch {
          Launcher.toast('Could not save music (storage full).');
        }
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('music-toggle')?.addEventListener('click', () => {
      const music = document.getElementById('bg-music');
      const s = Storage.read().settings;
      if (!s.musicDataUrl && !music.src) {
        Launcher.toast('Upload custom music in Customize first.');
        return;
      }
      if (music.paused) {
        music.play().catch(() => Launcher.toast('Playback blocked until you interact with the page.'));
        document.getElementById('music-toggle').textContent = '❚❚';
      } else {
        music.pause();
        document.getElementById('music-toggle').textContent = '▶';
      }
    });

    document.getElementById('music-volume')?.addEventListener('input', (e) => {
      const v = Number(e.target.value);
      Storage.update({ settings: { volume: v, muted: false } });
      const music = document.getElementById('bg-music');
      music.volume = v;
      updateMuteIcon(false);
    });

    document.getElementById('music-mute')?.addEventListener('click', () => {
      const s = Storage.read().settings;
      const muted = !s.muted;
      Storage.update({ settings: { muted } });
      document.getElementById('bg-music').volume = muted ? 0 : s.volume ?? 0.3;
      updateMuteIcon(muted);
    });

    document.getElementById('btn-export')?.addEventListener('click', () => {
      const blob = new Blob([Storage.exportJson()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'playroom-setup.json';
      a.click();
      URL.revokeObjectURL(a.href);
    });

    document.getElementById('btn-import')?.addEventListener('click', () => {
      document.getElementById('import-file').click();
    });

    document.getElementById('import-file')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        Storage.importJson(text);
        apply();
        if (window.Playroom?.refreshLists) window.Playroom.refreshLists();
        Launcher.toast('Setup imported.');
      } catch {
        Launcher.toast('Import failed — invalid JSON.');
      }
      e.target.value = '';
    });

    document.getElementById('btn-reset')?.addEventListener('click', () => {
      if (!confirm('Reset all PLAYROOM settings, favorites, and recent items?')) return;
      Storage.reset();
      apply();
      if (window.Playroom?.refreshLists) window.Playroom.refreshLists();
      Launcher.toast('Reset complete.');
    });

    document.getElementById('cs-add')?.addEventListener('click', () => {
      const name = document.getElementById('cs-name').value.trim();
      const url = document.getElementById('cs-url').value.trim();
      const method = document.getElementById('cs-method').value;
      if (!name || !url) {
        Launcher.toast('Name and URL required.');
        return;
      }
      try {
        new URL(url);
      } catch {
        Launcher.toast('Invalid URL.');
        return;
      }
      const data = Storage.read();
      const id = 'custom-' + Date.now();
      data.customShortcuts.push({ id, name, url, method, category: 'Custom' });
      Storage.write(data);
      document.getElementById('cs-name').value = '';
      document.getElementById('cs-url').value = '';
      Library.renderCustomShortcuts();
      Launcher.toast('Shortcut added.');
    });
  }

  return { apply, bind };
})();
