# Where we are

Last updated: 2 January 2027. Read this first when you come back to the project. It says what is live, what still needs fixing and what would make it better. How everything is built is in [README.md](README.md).

## Live now

| Page | What it is | State |
| --- | --- | --- |
| [v5.1](https://kidgonemad.github.io/manifested-/) | The first shop | Finished. Stays exactly as it is |
| [v5.2](https://kidgonemad.github.io/manifested-/v5.2/) | v5.1 plus everything we try out | Folds that move, woman or man inside, view from above, Lay flat, Flash |
| [v6](https://kidgonemad.github.io/manifested-/v6/) | The new shop design | Same clothes as v5.2, and the woman or man walks on concrete |
| [v7](https://kidgonemad.github.io/manifested-/v7/) | A real man in our clothes, as a full 3D character | First version, still being worked on. Nothing links to it yet |

| | v6 | v5.2 |
| --- | --- | --- |
| Filled out | Woman or man | Woman or man |
| On the concrete | Woman or man walks, each with their own walk | Nobody walks. The piece lies there, with Lay flat and Flash |
| Bracelet | Drops and lies there. No person, no walk, no spin | As in v5.1 |

Done on 30 December: the laces of the shorts always lie on top, fabric layers no longer glitch in Lay flat, all clothes in v6 have the fixed look of v5.2, no speckles on the leather top.

## v7: what needs fixing

The long hoodie in grey is v7's own version. The hoodie in v5.1, v5.2 and v6 stays as it is.

| # | What you see | How much | Where to start |
| --- | --- | --- | --- |
| 1 | At the hem of the sweats, where it folds over the boot, a few threads stretch when he is down in the lunge or the push-up | 5 to 30 of 7,350 threads get more than twice as long, right at the floor | `share` in `v7/wear/wear.js`, the boots in `v7/wear/touch.js` |
| 2 | Soft picture on slow phones while he moves | Smearing and torn edges are fixed (1 Jan 2027): clothes and boots now tell the blending of pictures where they were, and old outlines are dropped. Phones no longer go below 0.9 points of the screen. Not tried on a real phone yet | `LADDER` in `v7/app.js`, `TAA` in `v7/engine/src/core/post.glsl.js` |
| 3 | His hair is darker and duller than in the approved picture | Light on the page | `v7/light.js` |
| 4 | The edge of the shoulder cap is a little crumpled at the back, near the armpit | Close up, from behind | The end of the hem in `v7/wear/edges.js` |
| 5 | Dark patches at the hip and on a pouch when an arm or a leg moves away | Best seen in the push-up and the lunge | The shade of the hanging arm is calculated into the fabric, files in `v7/wear/pack/` |
| 6 | A strip of calf shows beside the sole when one looks up his trouser leg from behind | Lunge, low from behind | `v7/wear/boots.js` |
| 7 | His raised palm is as dark as the back of his hand. A real palm is lighter | Wave and hand signs, close up. Was like this before the new nails too | `palm` in `v7/engine/src/materials/skin.js`, and how much light reaches the hand |

How it works since 1 January: his whole body stays under the clothes, nothing is cut away, and the cloth rests on his skin and his boots in every move (`v7/wear/touch.js`). Over all 13 moves fewer than 3 of 6,300 cloth points are more than 2 mm inside him.

Fixed on 2 January: over a bent knee the sweats were stretched up to five times and the mesh under the rips turned into stripes. Now the cloth slides along his leg like real trousers, each leg of them goes with one leg of his, and the pull is shared out (`knees` and `share` in `v7/wear/wear.js`). The curls in the push-up are complete. The hoodie has a longer hem, so no skin shows at the waist in any move looked at so far. His boots: the shaft goes with the shin and no longer sticks out of the heel rip, and the floor is at the height of the soles (it was 3.4 cm too high, which turned boots and hem black). The drawstrings come out from under the hoodie's hem in every move.

Also on 2 January, live since then: with the arm overhead the hoodie's shoulder goes up with it and no longer leaves him bare (`shoulders` and `leash` in `v7/wear/wear.js`). The hem sits on his hips (`hem`). In both curls the elbow bends up to 119 degrees instead of 132 and the upper arm comes forward: before, the forearm went into the sleeve of the upper arm and the fist into his chest. At a bent elbow the sleeve keeps more distance, so no skin looks out at its tip (`bend` in `v7/wear/touch.js`). New tabs on the page: **Face** with ten expressions and **Hands** with eight signs. The signs also work while he walks. On a machine so slow that he freezes while he stands, a new expression still arrives (`felt` in `v7/app.js`).

Live since 2 January, second push (the owner's "push 7"):
- Pose "Thumbs in pants" (tab Hands): he wears the sweats low, plain white boxers show above them, both thumbs are in the waistband, the other fingers outside. Leaving the pose pulls the sweats up again. Boxers: `v7/wear/boxers.js`, made from his own skin when the page loads. Their fabric is a real cotton knit with a woven elastic band, flat seams and folds, painted when the page loads (`cloth` in the same file). Low sweats: `sag` and `thumbs` in `v7/wear/wear.js`. Hands: `hook` in `v7/move/move.js`, they stay fixed to his hips.
- Three expressions after photos of him (tab Face): "Look down", "Show teeth" with his left forefinger at the corner of his mouth, "Chin up" with both hands at the collar, which goes along. Only the expressions come from those photos: **hair and hairline stay as they are, on both characters**. Faces: `v7/engine/src/acting/feelings.js`. Hands: `lip` and `collar` in `v7/move/move.js`. Collar: `pinch` in `v7/wear/wear.js`.
- The dark notch on the wrist above the cuff is gone (peace sign, wave), and the cuff goes along when he bends his hand.
- Hoodie: the hole at the end of the zip and the black slit at the cuff are closed, the edge of the shoulder cap is one even line.
- On computer windows narrower than about 1,180 points the "Less / More" slider stuck out of the screen. It has its own line there now.
- Raised brows (Sad, Surprised, Raised brow) give him faint lines on the forehead, no longer the long red ones (`uExprA` in `v7/engine/src/core/renderer.js`).

Done on 2 January, live since 2 January:
- Hands: real nails and folds over the finger joints, taken over from Photohuman's newer version (`NAILS`, `KNUCKLES`, `placeAt` in `v7/engine/src/materials/skin.js`). Nail tips and moons are paler than there, otherwise they look manicured.
- Wave: it looked like British royalty, because the upper arm turned and so the hand twisted on the spot. Now the forearm swings from the elbow, the palm faces the front, the fingers are loose and the hand comes a little late (`wave` in `v7/move/move.js`). In "Upper body" the camera makes room for the hand (`upper` in `ROOM`, `v7/camera.js`).
- Hoodie edges: a soft roll round the neck and on along the whole opening of the hood, so the torn ends and holes at the back (circled by the owner) are gone. What is hidden in the roll hangs on the same cloth points and cannot poke out in a move (`RIM`, `swallow` in `v7/wear/edges.js`). Smooth shoulder caps with a narrow hem, cuffs that end at the wrist.
- Folds: deeper ones, and creases at the elbow when the arm bends (`v7/wear/shop.js`). The cloth moves about 30 % more while he moves and is still when he stands (`awake` in `v7/wear/wear.js`).
- Hair: only its movement is new, two springs so that locks do not all swing together (`sway` in `v7/move/move.js`, `swing` in `hair.glsl.js`). Hair and hairline are unchanged.
- Goatee: about 1,700 real short hairs (`CHIN` in `v7/engine/src/hair/groom.js`, `beard` in `v7/head/him/head.json`) over a cleaned-up shade in `skin.webp`. Before it was only painted.
- Waist (the owner's "check waist"): the tear below the zip, the brown patches at the sides of the gathered waistband, the brown inside-out loop of the pouch belt at its clip, the cord that lay outside on the hem when he walks, and a torn scrap behind the right clip are gone. (`v7/wear/edges.js`, `v7/wear/shop.js`, `tuck` in `v7/wear/shopph.js`.) In the run a cord can still show its upper end at the hem for a moment.
- Eyes (the owner's picture with six expressions): a closed lid is his own warm skin, without the pale smear (repainted in `v7/head/him/skin.webp`) and without the blue-grey at the lashes (`root` in `v7/engine/src/materials/skin.js`). The fold of the open eye, which ran across the closed lid in an S, is gone: closed lids have their own picture in the two upper corners of `skin.webp` and it fades in as the lid comes down (`uShut` in `skin.js`, `shut` in `v7/engine/src/acting/face.js`). The open eye keeps its fold. The wink is squeezed shut, with the brow down and creases at the corner (`wink` in `v7/engine/src/acting/acting.js`).
- Metal clips (the owner's "why is floating not clipped"): each hook hangs in a loop on the inner waistband, clips and belt ends lie close to it, and the hoodie lies over them in every movement (`v7/wear/clips.js`, `sink` in `v7/wear/shopph.js`). When he bends, the tip of the left loop shows a little at his side.
- Full tests (`phone`, `desk`, `calm`, `slow`, `nogl`, `broken`) were still running when it went live (the owner's wish), `files` had passed.

Also live since 2 January:

- Sweats worn low ("Thumbs in pants"): the white boxers cut through the sweats since the metal clips went live, because the waist of the sweats is drawn 22 mm further in there. Not when they are worn low now (`low` in `v7/wear/shopph.js`), and the boxers go in with them while they slide (`uBack` in `v7/wear/boxers.js`). All 13 moves, all hand signs, the pose itself with walk, tiptoe and one leg, and the slide down and up looked through.

Also live since 2 January:

- Clips, loops and belt ends now go where the waistband goes (`spot` in `v7/wear/clips.js`), so no hook shows in the lunge and no clip dangles in the push-up. The folded belt ends move with the belt under them.
- Belt, waistband and sweats are grey on the back too. It was brown and showed as specks wherever cloth folds over (`back`, same file).

The look with the white boxers is the owner's wish (2 January). No name on the waistband.

Still to come: a second version of him to switch to, then the other clothes.

The second version (MetaHuman) is saved in `backup/metahuman/`: settings, scripts and his own hair, with how to build him again. Every better state is a commit there, so older ones can be brought back.

## What needs fixing in v5.2 and v6

Most noticeable first. "Check" is the test that shows it.

| # | Piece | What you see | How much | Where to start | Check |
| --- | --- | --- | --- | --- | --- |
| 1 | Long hoodie | The person inside is too slim at the hips, so less curvy than in the other clothes | Hips 88 cm on her (should be 96), 90 cm on him (101). The hoodie has room for 110 | Body sizes in `body.js`, made by `tools/v6/fit.js` | `body` |
| 2 | Grey sweats | A small dark spot between two pouches comes and goes while the man walks in v6 | Seen by eye, last on 30 December, about 3 to 4 seconds into the walk | How the pouches move along in `v6/walk.js`, and which layer is drawn on top | none yet |
| 3 | Long hoodie | Stretches too far when you press all the buttons fast one after the other | 2.4 to 2.8 times its length, 1.8 is the limit | What happens when it is picked up again | `break` |
| 4 | Both sweats, sweater | Sway slightly when they hang empty, although nobody touches them | 8 mm a second, 5 is the limit | How the cloth comes to rest. `cloth.js` belongs to v5.1, so solve it in `body.js` | `body` |
| 5 | Clothes with several layers | Close up, layers shift against each other when pulled hard. Now and then one shows through | Up to 2 % of the points shift, up to 0.7 % show through | `v5.2/folds.js`, `layers` in `tools/v5.2/nedo/fabrics.json` | `page` |
| 6 | Leather top, sweats, sweater, hoodies | A few tiny spots stretch into a spike when pulled or dropped | Up to 6.6 times their length, 3 is the limit. The spots are 0.3 to 4 mm small | Same as 5 | `page` |
| 7 | Long hoodie, Lay flat | Tiny dark dots at the shoulders | Only visible zoomed in | `v5.2/flat.js` | `flat` |
| 8 | Grey sweats, Lay flat | A few hairline creases on the side pocket | Only visible zoomed in | `v5.2/flat.js` | `flat` |
| 9 | Leather pants, sweater, both hoodies, shorts | Need more computing time than allowed in v5.2. Whether you notice it, only a real phone can tell | A frame takes longer than in v5.1: leather pants 57 %, sweater 42 %, hoodies 36 to 38 %, shorts 33 %. A quarter is the limit. Both sweats are fine with 7 % | `v5.2/folds.js` | `page` |

**Fails, but is no fault you can see**

- Sweater: the sleeves reach about 15 cm past the wrist. The real sweater has the same extra-long double cuffs, so this is most likely right. Only change it if it should look different.
- Long hoodie on the woman: different pulls give folds that are a little too similar (just under the limit).
- Shorts hanging empty keep 70 % of their photo creases, the check wants 90 %.
- Leather pants without their folds file look different from v5.1. That is on purpose, they have one side seam now.
- Leather top on the man, lying on the floor: sometimes passes the limit for cloth going through itself, sometimes not. It depends on how it lands, and older versions do the same. Run it several times before you believe it.
- `page.js thorn-cuff`: the bracelet has no folds, so this check doesn't fit it.

## How we can improve

**What helps visitors most**

1. **Show pieces sooner on a phone.** The sweats are the heaviest: about 10 MB each (7.8 MB model, 2.3 MB folds). v6 waits for the folds before it shows a piece. v5.2 shows it first and lets the folds follow, and v6 could do the same. After that, make `black.bin` and `grey.bin` smaller.
2. **Test on real phones.** Everything so far was tested in a browser without a graphics card. How smooth the walk, the pulling and Lay flat run on a real phone, only a real phone can tell.
3. **New still pictures for v5.2.** While a piece loads, v5.2 shows the old still from v5.1 and then jumps to the new look. `tools/v5.2/stills.js` takes new ones, then run `tools/v5.2/build.js`.

**What makes the clothes look better**

4. **More visible folds on the sweats and shorts.** They got the new folds too, but you hardly notice a difference, not even when pulling. Stronger folds would make the extra 2 MB worth it.
5. **Lay flat and Flash in v6.** So far only v5.2 has them.

**What makes our work safer**

6. **A test for speckles and dark patches.** The speckles on the leather top and the spot on the grey sweats were found by eye, no test noticed them.
7. **One command for before and after pictures.** So far the script for that is written again every time.

**Before this becomes a real shop**

8. Nobody can pay yet: there is no checkout. Prices, sizes and texts need a last look (`v6/pieces.js`), and the Cropped Strap Hoodie has no price.

## Decided, don't ask again

- v7: he stays in the studio. Photohuman's ten places were tried on 2 January and dropped by the owner.
- v5.1 never changes. Not `engine.js`, `ui.js`, `index.html`, `cloth.js` or `folds.js` in the root folder.
- Nothing goes live without a "push".
- v7 lives in this repo, in `v7/`. No second repo.
- His photos never go into the repo.
- v7: no "Made with" line on the page. The licence texts stay as files in `v7/licenses/`.
- The woman is curvy, the man is clearly a different body. Tasteful and clothed, no body details showing through.
- The Woman | Man switch is small, starts on Woman and keeps the choice.
- Leather pants: one seam down the side, not three.
- Hoodies: the side is the same fabric folded over by the strap, not an extra strip.
- Shorts: the laces always lie on top of the fabric.
- The page that compared three versions in v5.2 is gone.

## Picking it up again

**Written by a script, never by hand**

| Files | Made by |
| --- | --- |
| `v5.2/engine.js`, `v5.2/ui.js`, `v5.2/index.html` | `node tools/v5.2/build.js` |
| `v6/live.js`, `v6/models.js`, `v6/worn.js`, `v6/body.js`, `v6/cloth.js`, the version numbers in `v6/index.html` | `node tools/v6/sync.js` |

By hand: `body.js`, `v5.2/folds.js`, `v5.2/flat.js`, `v6/walk.js`, `v6/main.js`, `v6/pages.js`, `v6/pieces.js`. After a change to `body.js`, `v5.2/folds.js` or `v5.2/m/` run **both** scripts, build first.

**Testing**

- `node tools/check/run.js <lane> <piece>`, the lanes are in the README. A single part: `node tools/check/page.js leather-tee folds:w`.
- If the test machine can't reach cdn.jsdelivr.net: get `three@0.160.0` from npm and set `THREE_JS=<path>/build/three.min.js`.
- Run three browsers at once at most on 4 processor cores (`JOBS=3`). With more, tests stop halfway and look like failures.
- A new failure? Run the same test on the version before. Most of the ones above are old.
- Look at pictures close up as well, front, back and pulled.
- v7: `node tools/v7/test.js`, or one part of it: `files phone desk calm slow nogl broken`.

**Going live**

1. `node tools/v5.2/build.js`, then `node tools/v6/sync.js` until it says "Nothing new on the live page."
2. Run the tests for the pieces that changed.
3. Push to `main`. GitHub then runs "v6 models" and "pages build and deployment", and both have to be green.

## Keeping this note right

When something from the list is fixed, take it out. When a new flaw turns up, put it in with a number and the test that shows it. Change the date at the top.

## Three versions of him

The owner's plan (2 January 2027): build him three ways, compare, then blend what is best.

1. Photohuman: `v7/`, live.
2. Human in Motion: `v8/`, on the work branch, not live. Their page with his body, face, skin and hair, in their tank top and shorts cut to him (source and permission: `v8/PERMISSION.md`).
3. The blend of both.

The MetaHuman version is worked on in another session.

To fix in `v8/`: posture and shoulders (narrow, rounded), Muscles and Bones still show her body, a faint line under the collarbone and a shiny patch by the strap. He is 10 % smaller than in v7 so that his legs fit their walk. Not checked closely yet: run, squat, lunge, jump rope, curls, talking.
