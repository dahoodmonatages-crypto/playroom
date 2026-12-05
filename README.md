# PLAYROOM

A browser-style gaming portal inspired by sites like Vaultedd. Dark UI, sidebar navigation, internal tabs, and an in-page player for embeddable games.

**Not affiliated with Vaultedd.** Built as a static site you can host yourself.

## Features

- Collapsible sidebar: Home, Games, Apps, Streaming, Favorites, Recent, Settings, Customize
- Browser chrome: back, forward, refresh, home, address bar, fullscreen, open external
- Multiple internal tabs (view tabs + content/iframe tabs)
- Game library with categories and search
- Favorites and recently opened (saved in `localStorage`)
- Custom shortcuts, accent color, site name, wallpaper, optional background music
- Import / export / reset setup JSON
- Honest handling of sites that block iframes (`method: "external"`)

## Quick start (local)

```bash
# from this folder
python3 -m http.server 8080
# open http://localhost:8080
```

Or open with any static file server (`npx serve .`).

## Deploy to Cloudflare Pages

1. Create a GitHub repository and upload **this entire folder** as the repo root (so `index.html` is at the root).
2. Log in to [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select the repo.
4. Build settings:
   - Framework preset: **None**
   - Build command: *(empty)*
   - Build output directory: `/` or leave default for static root
5. Deploy. You will get a `*.pages.dev` URL.

### GitHub Pages

Repo **Settings → Pages →** Deploy from branch `main` / folder `/ (root)`.

### Netlify

Drag the folder onto [https://app.netlify.com/drop](https://app.netlify.com/drop), or connect the Git repo (publish directory = repo root).

## Project structure

```
index.html
css/styles.css
js/storage.js
js/tabs.js
js/launcher.js
js/library.js
js/settings.js
js/app.js
data/games.json
data/apps.json
README.md
```

## Editing the library

Edit `data/games.json` and `data/apps.json`. Each game entry:

| Field | Meaning |
|--------|---------|
| `id` | Unique string |
| `name` | Display name |
| `category` | Action, Adventure, Arcade, Racing, Puzzle, Sports, Multiplayer, Strategy, Casual, … |
| `url` | Launch URL |
| `method` | `iframe` (try in portal) or `external` (new browser tab) |
| `icon` | Optional image URL |

Many commercial / school sites **block embedding**. Prefer `external` for those. Prefer official or clearly embeddable HTML5 URLs for `iframe`.

## Limitations (read this)

- Cross-origin iframes often hide load errors; some games still work, some show a blank frame — use **Open in new tab** (↗) or mark `method: "external"`.
- No reverse proxy is included. Proxying arbitrary sites can violate terms of service and still fail for many hosts.
- Wallpaper and custom music are stored as data URLs in `localStorage` (size limits apply).
- This is a front-end portal, not a full browser with unrestricted networking.

## License

Use and modify freely for personal projects. Game names and third-party sites belong to their respective owners. Link responsibly; do not rehost copyrighted game binaries without rights.
