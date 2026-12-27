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
