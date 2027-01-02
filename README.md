# manifested 

Where the project stands, what needs fixing and what comes next: [STATUS.md](STATUS.md).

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

## Folds

The creases of the Crop Tee used to be part of the photo on the cloth, so they sat in the same place whatever you did. Now they only stay where nobody touches the leather, so at rest it still looks like the product photo. Where it is pulled, bent or dropped they dissolve into real folds that come and go with the movement.

The folds were calculated beforehand with [NeDO](https://github.com/zhojyu/nedo) (Neural Deformable Optimizer, Apache 2.0): the tee as a sheet of 28,806 points, close to the cut size of its flat panels, in 32 positions (worn, hanging empty, pulled in many places, lying on the floor), with lasting kinks where the floor bent it hard. On the page `cloth.js` still moves the cloth. Every patch of leather then compares its stretch and bend with those positions and takes the folds that belong there.

| File | What it is |
| --- | --- |
| `folds.js` | Picks and draws the folds, and the light on the leather |
| `m/leather-tee-folds.bin` | The calculated folds (gzip) |
| `m/leather-tee-s.webp` | The leather sheet without the photographed creases. The one with them is `-a.webp` |
| `tools/v5.2/nedo/` | Calculates the folds again: `bake.sh`. NeDO itself is not in here |
| `tools/stamp.js` | Run it after changing a model, a picture, `folds.js` or `engine.js`, so browsers load the new one |

If the tee gets a new model, it keeps its photographed creases until the folds have been calculated again.

## v5.2

`v5.2/` is its own page (`/v5.2/`): v5.1 plus whatever is being tried out. Right now that is:

- folds that move with the cloth on every piece except the bracelet, calculated like the ones of the Crop Tee
- an invisible person inside when a piece is filled out, a woman (1.72 m) or a man (1.80 m), with a small Woman | Man switch that keeps its choice between pieces. Nobody walks here, that is v6
- the real flat photos of the Slayr Sweats in the buy section

Hanging, a piece keeps the creases of its photo. Filled out, the cloth is stretched over the body: the photographed creases let go and only the folds that belong to that pose are left. How far they let go is set per piece in `tools/v5.2/nedo/fabrics.json` (`page.wear`, 0 = completely, for both leathers). In the same file `layers` keeps folds small where two layers lie on top of each other (the edges of a zip, an armhole), so none of them is pushed away or through the other, and `spots` does the same for a single place.

Dropped on the concrete, a piece is seen from straight above, turned the right way up and as large as fits. **Lay flat** tips it back, spreads it out and presses it to about 3 cm, like a garment laid out for a photo; Front and Back turn it over. **Flash** darkens the room and lights it with one hard light next to the camera. It fires by itself after laying flat, and works on a dropped piece too. The bracelet can't be laid flat, but has the view from above and the flash.

| File | What it is |
| --- | --- |
| `v5.2/folds.js` | Picks and draws the folds of all pieces, and the light on worn leather. v5.1 keeps its own `folds.js`. v6 takes this one as `v6/worn.js`, for the pieces listed under `WORN` in `tools/v6/sync.js` (every piece but the bracelet); after a change here or in `v5.2/m/` run that script |
| `v5.2/flat.js` | What lies on the concrete: the view from above, Lay flat and the flash, and which layer is on top when a piece is pressed flat. Loaded before `engine.js` |
| `v5.2/m/` | Per piece the calculated folds (`-folds.bin`, gzip) and its fabric without photographed creases (`-s.webp`, `-sc.webp`) |
| `body.js` | The invisible woman and man as rounded cones, and how high each piece hangs on them. It also keeps the laces of the shorts on top of the cloth. Written by `tools/v6/fit.js`, used by v5.2 and v6 |
| `v5.2/shop/` | Photos of the pants, front and back, 1200 x 1500 |
| `v5.2/engine.js`, `ui.js`, `index.html` | Written by `tools/v5.2/build.js` out of v5.1's files, don't edit |

Everything else is read from v5.1's own files. After a change to v5.1's `engine.js`, `ui.js` or `index.html`, or to a file in `v5.2/`, run `node tools/v5.2/build.js`. `node tools/v5.2/test.js` opens every piece and pulls and drops the tee (`node tools/v5.2/test.js /` does that on v5.1). `ONLY=leather-tee,leather-leggings node tools/v5.2/build.js` builds a page on which only these pieces have folds and somebody inside, the others stay as in v5.1.

After a new model or a changed body, `tools/v5.2/nedo/bake.sh <piece>` calculates that piece's folds again (about 20 minutes on 4 processor cores, no graphics card). Until then the page notices that they belong to an older model and shows the piece as in v5.1.

### Checks

`node tools/check/run.js` checks v5.1, v5.2 and v6 piece by piece and writes a table: one line per check, `ok`, `FAIL` or `not ready`. A lane or a piece behind it runs only that part, for example `node tools/check/run.js body black`.

| Lane | What it looks at |
| --- | --- |
| `v51` | Every file v5.1 loads is the same as in git |
| `page` | v5.2 opens, works with mouse and finger, and moves the cloth like v5.1 |
| `flat` | What lies on the concrete in v5.2: seen from above and all of it in the picture, really flat, spread out and still, turned over, picked up again |
| `folds` | The calculated folds: no cloth pushed through itself, no spikes |
| `fabric` | The fabric pictures without photographed creases. `pants.py` then gives the Leather Pants their one side seam (the photos show two beside the side) and the crease under the seat |
| `body` | Sizes and heights of woman and man in v6, feet that don't slide or sink, cloth that comes to rest, the bracelet that only drops |
| `tell` | Woman and man can be told apart in the clothes: tops from the front, bottoms from the back |
| `zip` | The zip sliders of both hoodies stay on the teeth |
| `laces` | The laces of the shorts lie on top of the cloth, in v5.2 and v6 |
| `break` | Fast clicks in the wrong order |
| `old` | The older tests of v5.2 and v6 |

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

Files listed in `tools/v6/keep.json` stay as they are in v6. The list is empty now: v6 follows the live page with every piece.

By hand: `node tools/v6/sync.js`, then `node tools/v6/test.js` (needs Node, Python 3 and Playwright).

## v7

`v7/` is its own page (`/v7/`): a real man as a 3D character in the long hoodie in grey, the grey Slayr Sweats and black boots. Thirteen moves, thirteen expressions (two of them with his hands), nine hand signs (one is a pose with the sweats worn low), twelve cameras, drag to turn, pinch or wheel to come closer. Cloth, walk and fabrics come from `../v6/`, so `v6/` has to stay beside it.

| File | What it does |
| --- | --- |
| `v7/index.html`, `v7/app.js` | The page: buttons, touch, clock, how sharp he is drawn |
| `v7/him.js` | Puts him together: head, hair, clothes, movement |
| `v7/camera.js`, `v7/light.js` | The views and the studio light |
| `v7/move/` | The moves and the hand signs (`SIGNS` in `move.js`: each thumb is calculated on his own bones so that it lies on the fingers). Expressions: `v7/engine/src/acting/feelings.js` |
| `v7/wear/` | His clothes. `pack/full` for computers, `pack/light` for phones |
| `v7/wear/boxers.js` | White boxers under the sweats, made from his own skin when the page loads. Seen only while the sweats are worn low |
| `v7/wear/touch.js` | Lets the cloth rest on his real skin and his boots. Nothing of him is cut away under the clothes |
| `v7/wear/wear.js` | Carries the shop's cloth on his bones: elbows, shoulders, knees and crotch bend where he bends (`elbows`, `shoulders`, `knees`), the pull is shared out (`share`), nothing gets lost (`leash`, `keep`) |
| `v7/head/him/` | His head and skin |
| `v7/engine/` | The renderer, from Photohuman |
| `v7/licenses/` | Photohuman (MIT), Google's GNM head model (Apache 2.0) |

Test: `node tools/v7/test.js`. A phone loads about 19 MB, a computer about 37 MB.

## v8

`v8/` is the Human in Motion page with him in it. Open it over a local server (`python3 -m http.server`, then `/v8/`). The scripts that put him in are in `tools/v8/`: `decode.js` (unpacks the files of the original page), `shape.py` (his body in their pose), `build.py` (body, clothes, face, skin), `hair.py` (hair, brows, goatee), `look8.js` (pictures). They were written for a working folder with an unchanged copy of the page in `him_site/`; the paths at the top of `common.py` have to be set for another one.
