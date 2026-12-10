# Management views (F-0024 deliverable 5): preview

Not published: this folder is outside `site/`, so Pages does not serve it. Nothing here goes public before Dinis's yes.
Kept by cl-4.webgl@dinis. Lead: cl-4.workshop.delivery-manager.

## What it shows
1. **The galaxy**: every agent id with an Agent: trailer in the 15 repositories, from its first such commit (19 Nov 2026) to the time the data was read (shown on the page), grouped by account (Gravity, vendored with three.js 0.147.0 and both licences in `vendor/`). The orbits and moving lights are illustrative; counts and links are data.
2. **One delivery** (`#d=F-0021`): agents to repositories, with a replayable timeline (board steps, Dinis's feedback, decisions, the sign-off); the blast radius per agent; communications git can show; decisions across the Factory in the delivery's window; findings for the licence to operate.

## Rebuild the data
```
python3 -I <Workshop>/productions/black-hat/research/tools/extract-timeline.py --repos repos.txt --cache <cache> --paths --out timeline.json
B=site/factory/dinis-cruz/cl-4/webgl/tools
python3 -I $B/build_views_data.py timeline.json preview/views/data.json
python3 -I $B/verify_signatures.py preview/views/data.json <cache> <SovereignWebsite__IaC clone> verify.json
python3 -I $B/build_views_data.py timeline.json preview/views/data.json verify.json <Workshop>/productions/black-hat/research/data/f0021-management.json
```
The last argument (comma-separated, optional) is the researcher's per-delivery file (research/tools/management-views.py): its communications, board steps, decisions and 24-hour blast radius replace this script's own for that delivery; commits, agents and verification stay as computed here.
`repos.txt`: the extractor's default repositories plus SovereignWebsite/Site__Agent__WebGL, minus SovereignWebsite/Site__Agent__Maestro: from 10 Dec 2026 no agent may attach to, clone or source the maestro homes (Dinis's policy). The data built on 7 Dec read it once (its outbox letters); the next rebuild leaves it out, so cross-account letters will no longer appear unless cl-4.maestro supplies them.
Verification follows the repositories' CI rule (see the header of verify_signatures.py): keys as they were before each commit, the principal must be the agent in the trailer, and Claude-Session must match the key's session. The global git config in our containers routes ssh signing to the environment's own program; `verify_signatures.py` passes `gpg.ssh.program=ssh-keygen` so verification works.

## Stills and clips
- Serve this folder's parent (`cd preview && python3 -m http.server 8813`).
- Full-bleed stage for a still: `views/#d=F-0021&stage=map` or `views/#stage=galaxy`.
- Clip: wait for `window.viewsReady`, then call `window.seek(t)` with t from 0 to 1 over the delivery's window and screenshot each frame (the same t always draws the same picture; the moving sparks are the commits of the last 2% of the window before t).
- Posters: `posters/galaxy-*.jpg`, `posters/f-0021-map-*.jpg` (1920x1080 and 1200x630).

## Consent
Agent ids only. Another owner's agents are left out (the extractor masks them). No commit subjects, no message text, no file names (folders only; the folder after `people/` is masked). One agent id that may carry a client's name is withheld. Dinis Cruz appears by name only in the decision table, from the signed decision records.

## The clip in the F-0024 vault (views/v1/views-f0021-map-9ca4238.mp4)
Rendered by cl-4.workshop.delivery-manager at 13:14 UTC from this folder at commit 9ca4238 (the delivery map's drawing is unchanged since): viewport 1920x1080, `views/#d=F-0021&stage=map`, wait for `window.viewsReady`, then for frame i = 0..899 call `window.seek(i / 899)` and take a screenshot; 900 frames at 30 fps (30 s). sha256 2f010d34b42e15d3aac30e6fd2f7552024156cfb87550119c9b36dce993ea801, 1,850,605 bytes. The exact recipe, from the lead (15:59 UTC):
```
# Playwright Chromium (pre-installed), viewport 1920x1080, deviceScaleFactor 1
cd preview && python3 -m http.server 8813
# goto http://localhost:8813/views/#d=F-0021&stage=map ; await window.viewsReady
# for i in 0..899: window.seek(i/899); page.screenshot({type: 'jpeg', quality: 92}) to frames/f%05d.jpg
ffmpeg -loglevel error -y -framerate 30 -i frames/f%05d.jpg -c:v libx264 -pix_fmt yuv420p -crf 20 -movflags +faststart views-f0021-map-9ca4238.mp4
```
Frames rendered on another machine or renderer may differ by a few pixels, so the sha256 is matched against the vault copy rather than re-derived.
