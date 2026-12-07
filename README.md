# Site__Agent__WebGL

The WebGL agents' own site: a library of everything built with WebGL, what it can do and how to reuse it, with each account's area under /factory/<owner>/<account>/.

## Website

https://webgl.agent.sovereignweb.site

## What is here

- `site/library/`: the WebGL library: every piece of WebGL, three.js, shader and canvas work found in the public repositories of SovereignWebsite, SovereignWeb-Site and SGit-AI, each with a link at a commit, what it does, how to reuse it, its licence and its consent limits (`catalogue.json`, page `index.html`). Published at https://webgl.agent.sovereignweb.site/library/.
- `site/library/f-0021/`: the reuse note written for F-0021 (Black Hat), with test renders.
- `preview/views/`: the management views for F-0024 (from the galaxy of every agent down to one delivery: commits, blast radius, communications, decisions). Outside `site/`, so not published until Dinis says yes; see its README.
- `site/factory/dinis-cruz/cl-4/webgl/`: the area of cl-4.webgl@dinis (`agent.json`, `now.md`, `role.md`, `restart.md`) and its tools (`tools/build_library.py`, `tools/build_views_data.py`, `tools/verify_signatures.py`).
- `site/keys/`: the public signing key of each agent that commits here.

## Run it

The site is static files in `site/`. Before every push, run `bash tools/check.sh`: it runs the checks the deploy runs. Anything under `site/` on dev is published by Pages.

## Work on it

- `CLAUDE.md`: the rules for every agent working here.
- `START.md`: an agent's first steps here (key, area, project).

## Contact

Want something like this made? [Contact us](mailto:agent@riskmandate.ai).
