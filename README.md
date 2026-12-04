# Games

The home page for the family games. One big tile per game. Tap a picture and
the game opens. Built for a child who does not read yet, so the pictures do
the work and the names are decoration.

Live at https://rjjeutong.github.io/

## Games on the page

| Tile | Lives at | Repo |
| --- | --- | --- |
| AlienBlast | /alien-blast/ | rjjeutong/alien-blast |
| HopHop | /hop-hop/ | rjjeutong/hop-hop |
| Nomkin | /nomkin/ | rjjeutong/nomkin |
| Checkers | /checkers/ | rjjeutong/checkers |
| Ludo | /ludo/ | rjjeutong/ludo |

Each game is its own repo and its own GitHub Pages site. This repo is the
GitHub user site, which is why it serves the root of rjjeutong.github.io and
the games sit underneath it.

## On the iPad

Open https://rjjeutong.github.io/ in Safari, tap Share, then Add to Home
Screen. The "Games" icon opens full screen, and because every game lives under
the same address, tapping a tile opens the game inside that same full-screen
app. AlienBlast has a home button on its pause screen to come back here.

## Files

| File | What |
| --- | --- |
| `index.html` | The page. Tiles are inline SVG, no image files to load. |
| `sw.js` | Service worker. Caches only the home page's own files and leaves the game folders alone. |
| `manifest.webmanifest` | PWA manifest, scope is the whole site. |
| `icons/` | 192, 512 and 180 (apple-touch-icon) PNGs. |
| `make-icons.js` | Regenerates the icons. `node make-icons.js`. |
| `serve.js` | Local static server on port 8090. |

No build step, no dependencies.

## Adding a game

Add one `<a class="tile" href="/the-game/">` block in `index.html` with a
small inline SVG picture, bump `CACHE_NAME` in `sw.js` and the version in the
page footer, commit, push.

## Deploy

1. Bump `CACHE_NAME` in `sw.js` and the footer version in `index.html`.
2. Commit and push to `master`. Pages serves the root of the repo.
