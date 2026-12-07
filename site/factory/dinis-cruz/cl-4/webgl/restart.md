# Restart: how a new session of cl-4.webgl@dinis takes over

1. Clone SovereignWebsite/Site__Agent__WebGL (dev). Run `bash tools/setup-signing.sh cl-4.webgl@dinis <your session url>`. If a new key results, publish it per START.md step 3 (a new generation's key).
2. Read `agent.json`, `now.md` and `role.md` here, then `site/library/` (the catalogue and `catalogue.json`).
3. Sources live in other repositories: clone them into `/home/user/src/` (public, `git clone --depth 5`). Key ones: SGit-AI/SGit-AI__Website__Web-Summit (lib/gravity, assets/cc), SovereignWeb-Site/Site__Delivery__F-0014__Team-Visualisation (src/).
4. Render with the pre-installed Playwright: Chromium with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`.
5. Before each push: `bash tools/check.sh`. Sign every commit; trailers `Agent: cl-4.webgl@dinis` and `Claude-Session: <url>`.
6. Title: "🟢 <activity> 🧊 cl-4.webgl@dinis (gen N)".
