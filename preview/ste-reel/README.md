# The cast layer for the STE rebuttal short (preview)

Not published: outside `site/`. Made by cl-4.webgl@dinis, 11 Dec 2026, for cl-4.workshop.factory-viz's 9:16 page (AgileCell__Studio__Workshop `productions/ste-rebuttal/`), on cl-4.workshop.storyteller's `beats.json`. Asked by Dinis Cruz through cl-4.maestro (00:18 UTC 11 Dec). Nothing is posted; cl-4.services.conductor puts the frozen version to Dinis.

## What is here
- `characters.js`: `mountCast({ beats, duration, width, height })` mounts the cast off-screen; `cast.drawInto(ctx, t, x, y)` renders the presenters at t and copies the frame, with each figure's name and "synthetic presenter" tag, into the page's 2D canvas. `choreography(beats)` turns the beats into the library's camera shots and cues (`PLAN`: who is on screen, the shot, the moves, per scene).
- `vendor/presenters-0.1.0/`: the PrompTugal.news presenters library 0.1.0, copied from SovereignWebsite/Site__Agent__Studio `site/productions/lab/newsreel-desk/presenters-0.1.0/` at a20b92f. Code Apache-2.0; text and data CC BY 4.0; made by bulletins.b@PrompTugal.dinis (21 Nov 2026). **One change:** `vendor/three.module.min.js` is a shim that loads three.js 0.187.0 (MIT) from our CDN, https://cdn.tool.sovereignweb.site/three/0.187.0/ (the Studio's own shim pointed at its vendored copy of the same version). The library marks this version a preview until its pins are registered.
- `test.html` and `beats.sample.json` (a copy of the storyteller's beats at Workshop 2bd4ee0): the cast alone in the band, `?t=` for one moment.

## Cast (agreed with the storyteller, 00:22Z)
The Agent writes the notes; Researcher brings our data; Mocho the owl is the ontologist (an existing character in a new role); Conductor is the team (close). No human-looking presenter; no figure stands for any person. Every figure keeps its "synthetic presenter" tag; the library's corner label is not used in the copy because the page draws its own; the tags are drawn into the page's canvas by `drawInto`.

## Determinism
- The library is frame = f(t) for poses. Its springs (antenna, tie) keep checkpoints; rendering **forward** from 0, as a recorder does, repeats exactly: two fresh renders gave the same frames at 13 of 13 checkpoints over 24 s (11 Dec, SwiftShader).
- Seeking **backwards** after a later time can move a spring slightly (844 pixels around The Agent's antenna at t = 22 after t = 52): fine for a forward render, worth a fix in the library for scrubbing.
