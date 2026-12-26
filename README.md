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

Pattern drafted with [GarmentCode](https://github.com/maria-korosteleva/GarmentCode), built and lit in Blender, shown with [three.js](https://threejs.org). The invisible mannequin's shape comes from GarmentCode's average body model.
