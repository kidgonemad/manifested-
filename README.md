# manifested: strap pocket pants

Product page with a live 3D model. The pants hang in the air on an invisible mannequin with real-time cloth physics: pull them, tug them off, let them drop, pick them back up.

No build step. Serve the folder with any static host, for example:

    python3 -m http.server 8000

Opening `index.html` straight from disk won't work, because the browser blocks loading the model files that way.

| File | What it is |
| --- | --- |
| `index.html` | Page, controls and three.js viewer |
| `cloth.js` | Cloth solver (XPBD): gravity, seams, self collision, mannequin, grabbing |
| `black.bin`, `grey.bin` | Model, baked light and physics cage for each wash (gzip) |
| `t_*.jpg`, `concrete.jpg` | Tiling fabric and floor textures |

Things to change in `index.html`: name and price (`#buy`), sizes (last lines of the script), camera positions (`VIEWS`), brightness per wash (`EX`). In `cloth.js`, `drop()` runs when a pull passes the limits at the end of `step()`.

Name, price and sizes are placeholders, and the bag doesn't check out.

## Grey version

`grey.html` shows the same pants in grey heather on the pixelvault.fit home page design, whose code is used with the owners' permission. Home is a slider (strap on, strap off) with a scan window that shows the cloth mesh. Shop is an endless wall you drag, and a product page with photos, size guide and materials. Playground is a wheel or row of photos, plus the live cloth to pull and drop. Every photo is a still the page takes of the 3D pants while it loads, so a new model file updates all of them. It shares `cloth.js`, `grey.bin` and the fabric textures with `index.html`.

| File | What it is |
| --- | --- |
| `grey.html` | Markup, styles and all text |
| `grey.js` | Renderer, pants, home slider, live cloth, routes, sound |
| `grey-pages.js` | Shop and Playground. Photo cameras are in `PHOTOS` and `SLIDES`, measurements in `cm` |
| `grey-shaders.js` | Shaders: pants, slider, wall, photo cards, edge blur, colour split, dither, glitch, ripple, curtain |
| `dotgothic16-latin.woff2` | DotGothic16 (SIL Open Font License) |

Pattern drafted with [GarmentCode](https://github.com/maria-korosteleva/GarmentCode), built and lit in Blender, shown with [three.js](https://threejs.org). The invisible mannequin's shape comes from GarmentCode's average body model.
