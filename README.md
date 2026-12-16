# Powderbound 3D

A free-steering downhill sled game for modern WebGL browsers. Chase stars through pine groves and open powder, launch off ramps and find your way across the mountain as the pace picks up.

## Play

Open **index.html** with the rest of this folder intact, or open **Powderbound-3D.html** if you have the standalone version. Both work offline in desktop browsers that allow local HTML. On mobile, use a web address in a WebGL browser. File preview apps may disable JavaScript.

To serve the game locally, run `python3 -m http.server 8000 --bind 127.0.0.1` inside this folder and open [localhost](http://127.0.0.1:8000/). The folder is ready for a static host such as GitHub Pages. Publish the repository root with index.html at the top level. All game assets use relative paths and no build step is required.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Start or ride again | Enter or Space | Start run or Ride again |
| Steer | Hold ← / → or A / D | Hold a direction |
| Jump | W, ↑ or Space | Tap the orange ↑ |
| Change camera | C | Camera button |
| Pause or resume | P or Esc | Pause or Resume |
| Restart at any time | R | Pause, Main menu, Start run |
| Mute | M | Speaker button |

You get a point per downhill meter and 25 per star. A best score and mute preference stay in your browser when local storage is available. Each run opens in the same clearing. The rest of the mountainside changes on each restart.

- Stay near the first stars to ride the blue ramp over a fallen log.
- Wait for the jump cue at the small ice cut near 80 m. Press W or tap the orange arrow once. You can also steer around either end.
- Look for the outward arrows at the wider ravine. Start turning early and pass outside the flags. You can turn back once you're clear of the far edge.
- Trees, rocks, cabins, logs and snowmen are solid. Jump over low obstacles or steer around them. Red flags and route markers are guides.

## How it works

- `mountain.js` generates terrain and objects around the current position. It also handles continuous steering, gravity, jump buffering, terrain contacts, obstacle collisions and scoring.
- `landscape.js`, `models.js` and `sled.js` build the snow surface, cut walls, mountain range, scenery, sled and animated rider from geometry. The game uses meters in a 3D world. The downhill direction is negative Z.
- `render.js` handles the perspective camera, WebGL lighting, shadows, mesh instancing, snow spray and tracks.
- `game.js`, `style.css` and `logo.js` drive the game loop, interface and controls. `sound.js` synthesizes the audio with Web Audio.

To run the physics and generation checks, use `node --test tests/mountain.cjs` with Node.js 18 or newer. No packages are required.

## Credits

Original game artwork, 3D models and synthesized sound effects were made for Powderbound. The bundled [Three.js](https://threejs.org/) 0.160.1 browser build is provided under the [MIT license](vendor/THREE-LICENSE.txt). The classic script build supports running directly from a local file without module fetches. No internet connection, account, tracking service or external assets are required.
