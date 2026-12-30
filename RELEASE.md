# Version 2.0.0 release review

Local candidate on release/v2.0. The game source is at 94a2816. Publication requires owner approval. The draft GitHub release body is in CHANGELOG.md.

## What changed

- Vehicle, circuit, field and rules code now runs fixed-step racing with per-wheel support, traffic prediction, swept collisions, recovery and checkpoint validation.
- The renderer batches scenery, switches distant models, limits rain and shadows, and releases scene geometry, materials and post-processing resources. A smaller showroom defers race construction until review. WebP textures and a shared car model limit downloads.
- Saved settings now accept matching controls and allowed choices. Invalid lap rows are isolated. Broken JSON gets a first-copy backup under a key ending in :damaged when storage permits. Closing the controls and records dialogs no longer writes settings. Lap formatting carries rounded milliseconds into the next minute.
- Leaderboard entries and menu choices use text nodes. The main page limits resource origins and script execution with a content security policy. Test assertions run via DevTools without weakening that policy. The optional API rejects nested settings and non-integer ranks and lap counts.
- Added a branded loading screen, guide, privacy information, share action, social screenshot, structured data, canonical URL and sitemap. The project robots file is below the host root and cannot govern the whole domain. Search indexing and social previews require live verification.

## Security and rights

A pattern scan of current nonignored source and configuration files found no matching common private keys, tokens or assigned credentials. History, binary steganography and external accounts were outside the scan. npm audit reported zero known advisories and pip check reported no broken requirements. These checks give no guarantee of security.

PyPI returned advisories for the existing Pillow 12.3.0 asset tool. The separate optional requirements-assets.txt selects Pillow 13.0.0, tested as an isolated install. PyPI still listed GHSA-rr9w-vmjp-9cg9 for that version. Keep the tool isolated, avoid untrusted inputs and check for a patched version before regenerating assets. The user's existing environment was left intact. Neither Flask nor Pillow is in the browser ZIP. See [PyPI release data](https://pypi.org/pypi/Pillow/13.0.0/json).

Scores are editable browser data, unsuitable for prizes or competitive verification. Clearing browser data loses saves. Optional LAN Flask uses shared SQLite without authentication. Do not expose it publicly. No advertising, analytics or cloud accounts were added. Review [Pages privacy](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) and [OWASP DOM guidance](https://cheatsheetseries.owasp.org/cheatsheets/DOM_based_XSS_Prevention_Cheat_Sheet.html).

The bundled MIT notices cover Three.js and Cannon-es. No project license was assigned. Confirm ownership and redistribution rights for the existing model, graphics, crowd.wav and victory.wav before promotion. The eleven constructor names are fictional. Obtain brand clearance for the F1 title, team names and logos before commercial use. For itch.io use an HTML ZIP with index.html at root. For CrazyGames or GameDistribution test embedding, storage, fullscreen and audio policies separately. Keep any future host adapter at race start, pause and finish boundaries. No SDK or ad integration is enabled.

## Test evidence

- Node passed 62 of 62, including each car, all tracks, boost, DRS, braking, reverse, tyres, suspension, collision filtering, checkpoints, overtaking, four difficulty levels and a 15-minute simulated championship with ten rivals. This was a physics simulation, not a 15-minute GPU memory measurement.
- The Python in-memory API suite passed. Edge presentation checks passed with seeded lap crossings and a speech test double. The extracted archive passed Chrome tablet checks for invalid settings, leaderboard, controls, mocked sharing, championship, time trial, restart, recovery and exit.
- Edge garage, crowd, positional audio, cameras, driving and pause passed. Multi-touch, HUD separation, rotation, pit controls and exit passed at 390x844 and 844x390.
- Edge at 80% rendering scale with adaptive quality off sampled 59.1 FPS on Alpine Ring at 1280x720 Medium, 58.3 FPS on Harbour Sprint at 844x390 Low in a night storm, and 55.5 FPS on Summit GP at 960x540 High. Each sample lasted 6.5 seconds. Alpine impact warning and recovery passed.
- Chrome Alpine measured 49.9 FPS, 178 draws, 226,532 triangles per frame and 2.22 seconds to menu during concurrent testing. Chrome with 120 ms latency and 200 KB/s download showed the menu after 8.29 seconds, cached 25 files and reloaded offline with saved controls. The offline Ultra Low dashboard reported 51.8 average FPS during the brief storm test.
- Mobile figures are Windows browser emulation. Physical Android, iPhone, tablet, tilt hardware, OS installation, named GPU models, Brave, Firefox, Safari, long GPU soak, every visual alignment, subjective sound quality, live PageSpeed, search and publishing platform approval remain unverified. The main minified JS chunk is about 782 KB, about 218 KB gzip. No sustained hardware FPS guarantee.

## Approval and deployment checklist

1. Run npm ci, node --test and python test.py. Build with npm run build -- --mode pages --base ./ --outDir dist/optimized. Run python package_pages.py, python release_test.py and python offline_test.py. Keep only archive entries for publication. The candidate ZIP is 3,946,980 bytes, SHA256 591055A6718114B35A26EF7EADF9E64BFB06B75FA99B2F1784ADD78DE6363CF0.
2. Review rights, confirm physical-device usability and obtain explicit approval to merge, deploy and publish. Fetch origin and record the exact current main and gh-pages SHAs. Keep a copy of the previous site. Local tracking refs may be stale.
3. After approval merge reviewed source into main. In a separate clean gh-pages worktree stage the exact archive at root, including .nojekyll and sw.js. Review the diff before committing. Push normally and confirm Pages uses gh-pages root.
4. Check the live project URL, existing saves, clean and cached startup, offline readiness, racing, mobile preview, sharing and the bug link. Tag approved source v2.0.0 and publish the draft notes and verified artifact only after acceptance.

## Rollback

Revert the deployment commit on gh-pages and push the revert. If the previous build predates service workers, keep a recovery sw.js at the same URL that activates, removes only this scope's velocity caches and unregisters itself. Otherwise restore the previous worker and assets together. Close old tabs and reopen online to activate the change. Verify both an existing profile and a fresh browser. Avoid clearing localStorage. Revert the source merge separately if necessary, preserve release history and mark the release withdrawn.

## File inventory

Relative to the local main branch, including release documentation.

- CHANGELOG.md
- README.md
- app.py
- assets.py
- benchmark.py
- browser_checks.py
- circuit.js
- dependency_check.py
- environment.js
- environment_test.py
- generate.py
- incidents.js
- index.html
- main.js
- mobile.css
- mobile.js
- mobile_test.py
- offline_test.py
- opponents.js
- opponents.test.js
- package-lock.json
- package.json
- package_pages.py
- performance.js
- performance.test.js
- presentation.js
- presentation_test.py
- public/THIRD-PARTY.txt
- public/clouds-small.webp
- public/clouds.png
- public/clouds.webp
- public/game.webmanifest
- public/grass-small.webp
- public/grass.webp
- public/gravel-small.webp
- public/gravel.png
- public/gravel.webp
- public/preview.html
- public/road-small.webp
- public/road.png
- public/road.webp
- public/robots.txt
- public/sitemap.xml
- public/social.jpg
- public/velocity-192.png
- public/velocity-512.png
- race.js
- race.test.js
- release.test.js
- release_test.py
- replay.js
- requirements-assets.txt
- requirements.txt
- rules.js
- saves.js
- smoke.py
- sound.js
- stadium.js
- style.css
- test.py
- vehicle.js
- vehicle.test.js
- view.js
- vite.config.js
- worker.js
- CHANGELOG.md
- RELEASE.md
