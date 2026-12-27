# manifested 

A white shop grid. Each photo opens a product page, and the strap pocket pants open in live 3D: they hang in the air with real-time cloth physics, so you can pull them, tug them off, let them drop and pick them back up.

No build step. Serve the folder with any static host, for example:

    python3 -m http.server 8000

Opening `index.html` straight from disk won't work, because the browser blocks loading the model files that way.

| File | What it is |
| --- | --- |
| `index.html` | Shop, product pages, controls and three.js viewer |
| `cloth.js` | Cloth solver (XPBD): gravity, seams, self collision, laces, body shape, grabbing |
| `black.bin`, `grey.bin` | Model, baked light and physics cage for each wash (gzip) |
| `t_*.webp`, `f_*.webp`, `concrete.jpg` | Knit stitches (6 cm tiles), fabric grain measured from photos of the real pairs, and the floor |
| `m/` | The other 3D pieces: model (gzip) plus front and back photo used as the cloth |
| `shop/` | Product photos, 1000 x 1250 |

Things to change in `index.html`: products and photo names (`ITEMS`), sizes (`SZ`), camera positions (`VIEWS`), brightness per wash (`EX`). In `cloth.js`, `drop()` runs when a pull passes the limits at the end of `step()`.

Names, prices and sizes are placeholders, and the bag doesn't check out.

Pattern drafted with [GarmentCode](https://github.com/maria-korosteleva/GarmentCode), built and lit in Blender, shown with [three.js](https://threejs.org).

## v6

`v6/` is its own page (`/v6/`): the pixelvault.fit design, whose code is used with the owners' permission, in grey, with all eight pieces. It keeps its own copies of the models, textures and cloth code, and gets new ones from the live page by itself (see below). Nothing in v5.1 changes with it.

Every piece starts as its real product photo, cut out of the white background, and turns into live 3D once the model has loaded. Home is a slider with a scan window that shows the simulated threads. Shop is an endless wall you drag, with a product page per piece (`#shop-<piece>`). Playground is a wheel or row of photos. The live 3D page shows a piece empty on its rail, filled out, or on concrete: there an invisible person drops from the rail wearing it, lands, walks a few steps and spins once (and jumps back up when you leave), legs for the bottoms, chest and arms for the tops, and stands still. Nothing can fall; a hard pull only stretches the cloth.

| File | What it is |
| --- | --- |
| `v6/index.html` | Markup, styles, title and share tags |
| `v6/pieces.js` | Names, prices, sizes, specs, stock, photos and close-ups. Change the shop here |
| `v6/models.js` | Where each model hangs, file sizes, cloth numbers and versions. Written by the sync, don't edit |
| `v6/main.js` | Renderer, photos, home slider, live piece, routes, sound |
| `v6/pages.js` | Shop and Playground. Size guide numbers are in `cm` |
| `v6/live.js` | The v5.1 3D engine, drawing into this page's canvas. Built from `engine.js` by the sync, don't edit |
| `v6/walk.js` | The invisible person: joints and height for each piece (`WORN`), the drop, the steps, the spin and the jump, and how the cloth rides along |
| `v6/shaders.js` | Slider, wall, photo cards, blur, colour split, dither, glitch, ripple, curtain |
| `v6/p/` | Product photos without background |
| `v6/dotgothic16-latin.woff2` | DotGothic16 (SIL Open Font License) |

### New models reach v6 by themselves

When a model, a texture, `cloth.js`, `ring.js`, `engine.js` or the cloth numbers in `story.js` change on `main`, the job in `.github/workflows/v6-models.yml` starts. It copies what changed into `v6/`, rebuilds `v6/live.js`, measures the new model, clicks through every page, commits and rebuilds the site. If any step fails, v6 stays as it was and the run shows red under Actions, with the reason in one line.

Names, prices, texts and photos in `v6/pieces.js` are not touched. A completely new piece needs cut-out photos in `v6/p/` and an entry there first; the job says so.

Files listed in `tools/v6/keep.json` stay as they are in v6. Right now that is both Slayr Sweats (`black.bin`, `grey.bin`), until the rebuilt pants are approved; empty the list to let the live ones in.

By hand: `node tools/v6/sync.js`, then `node tools/v6/test.js` (needs Node, Python 3 and Playwright).
