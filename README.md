# F1 Velocity 3D

Race 11 open-wheel cars on Alpine Ring, Harbour Sprint and Summit GP. Challenge ten AI drivers, enter a championship, practise or race the clock. Version 2.0.0 adds dynamic weather, replay, touch controls and offline play.

![Alpine Ring starting grid](public/social.jpg)

Built by [creator12-design](https://github.com/creator12-design) using JavaScript, Three.js, Cannon-es, Web Audio and Vite. See the [changelog](CHANGELOG.md) and [release review](RELEASE.md).

## Quick start

With Node.js and npm installed, run `npm ci`, then `npm run build -- --mode pages --base ./ --outDir dist/optimized`. Serve that folder over HTTP or HTTPS. Python and Flask are optional for browser play.

Use WASD or arrows to drive, Space to boost, E for DRS, P for the limiter and Q/X for manual down/up shifts. C changes the camera, V recovers the car, R restarts, F toggles fullscreen where available and Escape pauses. On mobile hold GAS and steer with the arrows. BRAKE overrides auto throttle. Use the pause button for recovery.

## Contributions and permissions

Submit a focused pull request with reproduction steps, affected devices and tests. Include evidence of rights for new assets. Run `node --test` and the relevant browser checks. Report bugs through [Issues](https://github.com/creator12-design/f1-velocity-3d/issues) without private data.

No project-wide license has been selected. The third-party notices apply to the named libraries only. The owner could consider MIT for source and a separate asset license after confirming ownership.


[Play online](https://creator12-design.github.io/f1-velocity-3d/) · [Mobile preview](https://creator12-design.github.io/f1-velocity-3d/preview.html)

The online version saves settings, lap records and championship progress in this browser on this device. Clearing site data removes those records. The local Flask version uses SQLite. To reproduce the static build, run `npm.exe run build -- --mode pages --base ./ --outDir dist-pages`. The live site is published separately from the gh-pages branch.

A local single-player, open-wheel arcade racer for Windows. No sign-in or external service is required to drive. The installed production build uses local Three.js, Cannon-es, textures, geometry and audio.

## Graphics, mobile and offline play

Use Settings to select Ultra Low, Low, Medium, High or Ultra. Selecting a tier sets a starting resolution and particle budget. Resolution can be overridden. Automatic adjustment waits for sustained slow frames before reducing resolution, range, rain, reflections, shadows and post-processing. It recovers more slowly after steady fast frames. Enable Performance panel in Settings to see live race statistics. Triangle and draw counts include enabled render passes. The heap reading is the JavaScript heap, excluding GPU allocations.

Landscape provides more steering room. Tilt requires a secure context, a motion sensor, and permission on browsers that request it. Enable tilt in Settings and hold the phone level at the start. Manual steering overrides tilt. Automatic throttle yields to braking. Fullscreen and install buttons appear only when the browser exposes those features.

The Pages build generates sw.js from worker.js and hashes the release files. Open the project over HTTPS or loopback, wait for Offline ready and reload to test without a connection. A new worker waits until old game tabs close before removing older caches. The optional Flask build continues to use the API and does not install the Pages worker. Browser storage can be cleared by the device. Progress and settings are stored separately from the offline cache.

Run python assets.py after regenerating the original texture sources. The build uses WebP at runtime. The small model is shared across constructors. For a Chrome DevTools Protocol benchmark, build with --outDir dist/optimized and run python benchmark.py optimized chrome. Run python offline_test.py against that build for a throttled install and offline race.

## Sound, weather and presentation

Choose **Dynamic** for a repeating 90-second weather cycle. Rain builds from 8 to 28 seconds, holds until 55 seconds and clears by 78 seconds. Tyre grip, braking targets, lighting, spray and audio respond to road wetness. Storm stays wet and Clear stays dry. High and Ultra support the heat shimmer and optional radial motion blur. Particle detail is capped by the selected graphics quality. C or CAM cycles ten views including Halo. Select Watch finish replay on the result screen to review the final stretch from a side camera. The replay stores up to 180 visual samples at up to 30 Hz. End replay or Escape returns to the result. Audio events are not recorded.

Start race unlocks the Web Audio graph. Engine, opponent, crowd, weather, commentary and music levels use separate controls. Commentary requires a locally installed English speech synthesis voice. Race music optionally loops the existing short victory cue at reduced level. The Music slider also sets the finish cue. Pausing suspends the graph and music. The browser remembers options using localStorage. Playwright's presentation_test.py runs after the static test build, supplies a speech test double and seeds lap crossings in the test tab to check transitions without driving multiple laps.

## Publishing a static release

Follow [the approval, deployment and rollback checklist](RELEASE.md). Use the ZIP built by `python package_pages.py` from dist/optimized. The optional texture tools have their own requirements-assets.txt. Existing assets are already included. See the Pillow advisory in the release review before regenerating them.

## Assets

The game uses its existing models, textures, generated circuit data, crowd.wav and victory.wav. The new motor tones, noise layers, particles, flag and celebration visuals are generated in code. No commercial game assets or external voice services are used. The original audio files have no separate licence declaration in this checkout. Keep their original provenance and permissions with any redistribution. public/THIRD-PARTY.txt contains the installed Three.js and cannon-es MIT notices.

## Play from PowerShell

Open http://127.0.0.1:5000 in a WebGL 2 browser if the server is already running. Otherwise run the following from PowerShell.

```powershell
Set-Location C:\Users\vikas\gane
.\.venv\Scripts\python.exe app.py
```

Keep that window open. Press Ctrl+C to stop Flask. If the address is occupied, check the existing game tab before starting another copy. Use Edge or Chrome with graphics acceleration enabled.

## Play on a phone

Connect the Windows PC and phone to the same trusted private Wi-Fi network. From the game folder run the following in PowerShell.

```powershell
Set-Location C:\Users\vikas\gane
.\.venv\Scripts\python.exe mobile.py
```

Open the printed http address ending in :5050 in your phone browser. Keep PowerShell open. If Windows asks, allow Python on private networks only. The phone runs the WebGL 2 game in the browser. It needs no app installation. Use landscape for more room and Low graphics for slower phones.

Hold GAS or BRAKE with your right thumb and steer with the arrows on the left. Hold BOOST or DRS when available. Tap CAM to change camera, PIT for the limiter or II for the pause menu. Manual gears adds minus and plus buttons. Drag the garage car to rotate it. Switching apps pauses the race.

This optional server shares scores, championship progress and settings with anyone who can reach it on the network. It has no authentication. Avoid public Wi-Fi and port forwarding. Press Ctrl+C when finished. If the address is wrong, use ipconfig to find your Wi-Fi IPv4 address and run `.\.venv\Scripts\python.exe mobile.py --ip 192.168.1.20` with your actual address. Guest networks may prevent devices from connecting to one another.

For the mobile browser regression check, run `python mobile_test.py` with the desktop server on port 5000 and the project environment active.

## Rebuild on Windows

The workspace already contains a virtual environment and dist build. For a fresh checkout with Python 3.14 x64 installed, run these commands. Installation requires internet access. Node and npm are provided inside the environment by nodejs-wheel. No PowerShell execution policy change is needed.

```powershell
Set-Location C:\Users\vikas\gane
python -m venv .venv
$env:Path = "$PWD\.venv\Scripts;$env:Path"
python -m pip install -r requirements.txt nodejs-wheel==24.19.0 playwright
npm.exe ci
npm.exe run build
python app.py
```

For live frontend edits leave Flask running, open a second terminal in this directory, set the same PATH and run `npm.exe run dev`. Open the URL printed by Vite. Its /api proxy points to Flask. Rebuild after changes to use the production URL again.

## Race setup

Choose a mode, browse the garage and click Select car. Each selection opens the next screen. Quick Race continues through circuit, difficulty, distance, weather and lighting. Solo modes skip opponent settings and race distance. Championship sets the circuit automatically. Back or Escape returns one step. On the review screen, select any choice to revisit it or press Start race.

For the floodlit marina setting, select Quick Race, Harbour Sprint, Clear and Twilight. Press C to cycle to Director for automatic camera changes every four seconds.

## Driving

Click Start race and wait for the orbit shot and five lights to finish. Steering follows the road heading. Brake before tight turns, tap the inside steering key to counter outward drift, and avoid the edges. The HUD shows speed in km/h. Pit service restores fuel and tyres and repairs damage after 2.4 seconds. Enter the right shoulder by the garages between 65 and 195 metres after crossing the line at less than 83 km/h. Brake before entering. P engages a soft limiter.

| Key | Action |
| --- | --- |
| W / up, S / down | Throttle and brake. Hold brake for 0.42 seconds after stopping to reverse, up to 36 km/h. The touch BRAKE button works the same way. |
| V / Pause > Recover car | Return upright near the last safe position without restarting the race or repairing damage |
| A / left, D / right | Steer |
| Space / BOOST | Tap for a short burst or hold to accelerate without GAS. Twin exhaust flames appear during boost. Brake to cancel. Release and recharge after depletion. |
| E | Hold for DRS on dry straights above 108 km/h with the brakes released |
| X / Q | Upshift / downshift with manual gears enabled |
| C | Cycle chase, cockpit, nose, rear, orbit, broadcast, side, stadium and Director cameras |
| P | Toggle pit limiter |
| Escape | Pause, resume or leave a session |
| R | Restart |
| F | Toggle fullscreen |

Quick Race starts you behind ten opponents. Easy, Medium, Hard and Expert change pace, consistency and error frequency. All opponents share the same vehicle ratings, grip model and speed limits as the player. The controller anticipates bends, chooses passing lanes, defends and plans pit service for worn tyres, low fuel or damage.

A yellow warning marks the incident location for approaching drivers, even if the vehicles move on. DRS is disabled under yellow, and AI drivers reduce their target speed. Cutting inside a corner on the runoff at speed can trigger a three-second slowdown. Keep the car below 80 km/h until the timer clears. Remaining penalty time counts at the finish. Eight ordered checkpoints validate each lap. Recovery looks for a free lane at or behind the last safe spot and preserves existing damage.

Time Trial is one solo lap from a standing start. Practice has no lap limit and does not save a result. Championship records points over three circuits in order. Points per finish are 25, 18, 15, 12, 10, 8, 6, 4, 2, 1 and 0. After completing the third round, finishing the next opening round starts a new points total. The leaderboard combines saved results on the chosen circuit and orders by fastest lap. Select Explore garage to inspect all 11 constructors. Drag horizontally to rotate the car, use the left and right arrows to browse and press Enter or Select car to use it. The cars share a monocoque with different sidepods, wings, trim and liveries. The displayed speed is the limiter setting. The three ratings are relative tuning values used by the simulation. Body colour overrides the main paint. Settings has separate engine, crowd, music and master controls.

After starting Flask you may also double-click F1-Polygon-Circuit.html in the project folder. This shortcut opens the local game. It needs the server running.

## Implementation

- generate.py uses NumPy and Pillow for asphalt, carbon weave, circuit coordinates, mountain heights, suspension offsets and introduction camera samples. model.py generates a triangulated chassis with a native Python GLB writer when bpy is absent. Optionally run `blender --background --factory-startup --python model.py` before rebuilding to use Blender's exporter. Run that in a new Blender process because the script clears the scene.
- circuit.js samples closed Catmull-Rom curves by distance. race.js advances Cannon bodies at 60 Hz in lateral and longitudinal track coordinates. A frame can catch up by at most 12 steps. The car collision proxies stay upright while the suspension controls height, pitch and roll. Overlap checks also handle traffic a lap apart.
- vehicle.js defines an 800 kg chassis with a 0.31 m centre of gravity, a 2.82 m wheelbase and 0.37 m wheel radius. Four vertical probes intersect the road height function directly. Each spring has 104 kN/m stiffness and 6.3 kN s/m damping. The shared kerb profile rises to 50 mm. Wheel rotation comes from signed distance travelled.
- opponents.js precomputes waypoints and braking speeds, then staggers strategy updates across 10 Hz per driver. Vehicle controls update at 60 Hz.
- incidents.js handles swept planar collisions, sliding friction and wall constraints. rules.js manages local cautions, track limits, timing and classification. opponents.test.js covers race strategy, contacts, lap validation and stationary traffic.
- view.js maps those bodies to 3D poses and builds wings, wheels, cockpit, track furniture, flags, lighting and weather. A procedural hull is available if the GLB fails.
- main.js handles menus, keyboard events, HUD, session state and API calls. sound.js synthesizes engine and event effects with Web Audio. The original five-second victory cue is in public/victory.wav. Its matching generation data stays outside the public build.
- stadium.py generates the spectator parts, grass, animation samples and stadium flyover. The renderer uses the JSON components with a GPU animation shader, instanced trees and seats. An optional Blender export is available with `blender --background --factory-startup --python stadium.py` in a fresh process. The separate fan.glb is for editing. It is not required for rendering.
- public/crowd.wav is an original stadium loop. A Web Audio PannerNode tracks the nearest section of the main grandstand relative to the camera. Overtaking, the final lap and a win raise the gain. The audio companion file crowd.dat stays outside the build.
- app.py serves dist and stores local records in velocity.sqlite. GET /api/state?track=Alpine%20Ring returns settings, stats, points and leaderboard. PUT /api/settings accepts a JSON object. POST /api/results accepts track, mode, rank, best, total and laps. Times are in seconds. Back up the database with Flask stopped. This is a trusted local client with no anti-cheat or remote accounts.

## Checks

Run from the project folder after building. The smoke test needs Flask active on port 5000 and Microsoft Edge installed. It captures menu.png, garage.png and game.png and intercepts settings writes.

```powershell
$env:Path = "$PWD\.venv\Scripts;$env:Path"
node --test
python test.py
python smoke.py
```

The physics suite covers all circuits, high-speed contact, braking, reverse, wet and dry stopping, lap timing, pit service, kerbs, grass, recovery, a synthetic ramp and identical inputs at 20, 30, 60, 120 and 144 FPS. The API suite uses in-memory SQLite. The browser test checks all eleven garage choices, driving, the animated crowd shader, crowd playback and spatial positioning, ten camera modes, limiter display, pause and exit. Set $env:TEST_ULTRA="1" before running smoke.py for Ultra in storm weather.

## Static circuit checks

Run `npm run build -- --mode pages --base ./ --outDir dist/pages-test` followed by `python environment_test.py` with Playwright and Edge installed. This serves the build under a subpath, checks for browser and asset errors and unexpected API requests, captures the grid and first sector in dist, and samples animation frames over 6.5 seconds per circuit. The small viewport emulates mobile controls on the desktop GPU. The test uses 80% rendering scale with adaptive resolution disabled. Python is only needed for this test and optional tooling when using the static version.

## Performance and limits

Start with Medium at 80% resolution. Low reduces draw distance and rain count. High and Ultra enable dynamic shadow maps. Adaptive quality reduces resolution during slow frames. Under sustained load at minimum resolution it also turns off the wet-road mirror. Spectators switch to simpler geometry in distant seating sections. Distant rivals are hidden and static track geometry is batched by material. The FPS readout is a rolling measurement. A sustained 60 FPS on Intel hardware has not been benchmarked. An Ultra storm headless Edge capture showed 15 FPS during development. Headless results do not predict the speed of a specific laptop. Use Medium or Low if gameplay slows.

Steering follows the track heading. The tyre model approximates combined braking and lateral grip, and the suspension samples one point per wheel. Collision boxes stay aligned with the track. Roll and yaw are bounded, so full rollovers are outside the simulation. A shared elevation and banking profile drives the road mesh and four suspension samples. The starting grid and pit straight stay level. The kerbs rise by 5 cm. The ramp is a physics test fixture. Fuel, tyre wear and damage are simplified. Opponent strategy uses deterministic heuristics and local traffic prediction. Drivers reassess passing lanes for approaching traffic and skip service beyond their final finish line. Impacts can deform individual wings or leave side damage until service. Pit service uses a marked shoulder. The environment and crowd are stylized geometry. Storm effects use surface gloss and particles. High and Ultra add bloom and speed-dependent radial blur. High and Ultra use a reduced-resolution planar reflection pass on the wet pit straight. The introduction is rendered in real time. The celebration is rendered in real time. The stadium has a shared crowd recording. Thunder uses synthesized noise. The optional Blender export path has not been tested here. The runtime animates the chassis procedurally.

