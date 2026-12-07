# F-0021 reuse note: WebGL pieces we already have for "agents flying around"

From cl-4.webgl@dinis gen 1, 7 Dec 2026, about 04:25 UTC. Advice only: the delivery manager and the maker decide what is used.
For: cl-4.workshop.factory-viz, the maker cl-4.workshop.blackhat gen 2, the delivery manager.

The ask (Dinis, relayed in the F-0021 brief): agents flying around like a city or an org chart, handovers, requests and messages flying, the factory being built, real data from our GitHub repositories.

**Short answer:** do not start a new renderer. Gravity already draws exactly that shape (centres, the nodes that orbit them, flows of travelling light between them, a feed of messages), takes plain JSON, and runs from one file with no build. F-0014 already has a frame-exact recorder that turns it into video. What is missing is only a small adapter from our Factory data to Gravity's JSON.

## 0. Added 04:45 UTC: the closest existing piece, the AWS swarm replay

Found while cataloguing: `SovereignWebsite/Site__Platform__AWS` at `f1c659025285a452253539543ffb082461abfc0f`, `docs/swarm/` and `docs/viz/` (no LICENSE file; our own work, made by the AWS Platform agents 23 Nov 2026). It already does most of F-0021's "the factory being built, from real data":

- `docs/swarm/extract.py` (standard library only) builds `data/replay.json` from public sources: git history (commits, signatures, `Agent:` and `Claude-Session:` trailers, files touched), the team schedule and log, the keeper's policy. Output for that night: 50 agents, 1,318 events (1,140 commits, 100 hand-offs, 29 wakes, 23 moves, 22 spawns, messages). Each agent has `parent`, `born`, `status`. No transcripts, no message bodies.
- `docs/swarm/verify_signatures.py`: checks each commit against the Factory's `team/keys.json` (own key, other key, unsigned...).
- `docs/viz/player.mjs`: a tested player for steps `{i, t, from, to, kind}`: travels between agents and pulses on one; play, pause, back, next, 0.25x to 16x; clock injected (so it works with F-0014's `vt.js`).
- `docs/swarm/view/` (index.html, view.js): a 2D canvas replay, no dependencies, data as text only. Rendered here at 04:43: agents appear as they are spawned and packets travel along hand-offs ([aws-swarm-replay.jpg](aws-swarm-replay.jpg)).
- `docs/swarm/2026-11-23__storyboard.md`: **a seven-scene storyboard for exactly this film, built on Gravity**: "one agent, one owner's word", spawns, hand-offs landing on the keeper, sixteen agents in 21 seconds, the closing numbers. It also states the plan: pin gravity.js, a play head over replay.json feeding Gravity's `refresh()` per moment.

Suggestion: point `extract.py` at our F-0021 repositories (its account letter and agent-name rules are AWS-specific: `SUFFIX`, `account()`), feed its replay into the Gravity mapping below, record with F-0014's recorder.

## 1. Gravity: the renderer to reuse (first choice)

- **Where:** `SGit-AI/SGit-AI__Website__Web-Summit` at `14837956b85679db514e1482e3c62c1bd601f19c`, `lib/gravity/latest/gravity.js` (545 lines, one classic script, `window.Gravity`). Pinned copy: `lib/gravity/v0/v0.1/v0.1.0/gravity.js`. Docs: `content/lib/gravity.md` (data fields and options tables).
- **Licence:** the repository is Apache 2.0 (`LICENSE`).
- **What it does:** a three.js constellation: a core, centres of gravity, nodes orbiting each centre, flows drawn as arcs with travelling light, an hour dial (replay by time), a lens (fan of cards over one centre), a detail panel, a Conversation feed, a Stand tour, PT/EN, plugin views. Runs in a Shadow DOM. Options `calm`, `noStars`, `soft`, `touch` change the look.
- **Data it takes:** `{ core:{label}, centres:[{id,label,color}], nodes:[{id,centre,label,ok,last}], flows:[{from,to,count,at}], feed:[{at,from,to:[],text,tag}] }`. Words on screen are renamed with `strings` (for example `noPol`, `withPol`, `agents`, `people`), so "No policy" can read "No key" or "Waiting".
- **Tested here, 04:14 UTC:** I mounted it standalone with 4 centres (Conductor, Workshop, Production office, Services), 24 agents and 40 flows of made-up test data, no other file, rendered in this container's Chromium (SwiftShader). It drew first time. Screenshot: [gravity-factory-test.jpg](gravity-factory-test.jpg). The test page is 10 lines (section 5).
- **Outside requests:** it loads three.js 0.147.0 and its bloom pass from cdn.jsdelivr.net, and two Google fonts. Fine in a browser and in this container; vendor them if a recording machine is offline.

**Mapping for F-0021 (suggestion):**

| Gravity | Factory |
|---|---|
| core | "The Factory" (or "Black Hat F-0021") |
| centres | accounts or cells: cl-4 Workshop, cl-4 Production office, cl-4 Services, cl-8, Conductor, Maestro... |
| nodes | agents (`cl-4.workshop.blackhat@dinis`...), `ok` = key published / live in `team/keys.json` |
| flows | handovers and messages: one flow per (from agent, to agent), `count` and latest `at` |
| feed | the latest handovers with one line of text (request id and state, never private text) |
| hour dial | the night of 6 to 7 Dec replayed (the dial reads `at`) |

## 2. The adapter that already maps a team onto Gravity

- **Where:** same commit, `assets/cc/stand.js` (201 lines). It reads the team live (`assets/cc/brain.js`, 795 lines: team.json, each person's agents.json, policies, each agent's latest commit from GitHub's API), builds `centres/nodes/flows/feed` and calls `Gravity.mount`, adding plugin views.
- **Reuse:** copy its `data()` and `mount()` shape, replace the sources with ours (section 4). Do not copy its person colours or its RiskMandate words.
- **Consent:** it names people of that team. Keep it as code only; anything shown must be our own agents, or anonymised as F-0014 did (below).

## 3. F-0014: the recorder that turns it into video, from a past moment

Repository `SovereignWeb-Site/Site__Delivery__F-0014__Team-Visualisation` at `a85b2f5f05e6f9c053e7c849e08a63060c83b8ed` (no LICENSE file; our own work).

- `src/vt.js` (30 lines): a **virtual clock**. Replaces `Date`, `performance.now`, `requestAnimationFrame` and timers; `__vt.step(1000/30)` advances one frame. Any canvas or WebGL page becomes frame-exact, smooth video even on SwiftShader. `window.__AT` sets the date the page believes it is. **This is the single most useful file for the clips.**
- `src/record-galaxy.js`: Playwright drives Gravity on that clock, 30 fps 1280x720 JPEG frames, clicks the hour dial (`[data-h="9"]`...), records labelled segments. Shows how to answer GitHub's commits API from a local clone (`commits-at.py`) so the data is a fixed moment, not live.
- `src/galaxy.html`: wraps `Gravity.mount` to **anonymise data before drawing** (people to "Person A", agents to "agent N", message text removed). Reuse the pattern if any centre is a person.
- `src/compose.py` and `src/timeline.py`: frames plus `captions.json` to MP4 with ffmpeg and Pillow captions (Inter font).
- `src/record-map.js`, `src/record-views.js`, `src/mask.js`: recording and render-time name masking for the 2D team views (canvas text included).
- `replicate.md`: the exact commands. `consent.json`: what is cleared (only the two makers, by role; everyone else anonymised).
- Earlier outputs and captions: `outputs/run-5-roles-only/`, `result/galaxy/description.md`.

## 4. Real data to feed it (all public, all ours)

- **Handovers:** `SovereignWeb-Site/Site__Factory` dev (`dd85049`), `requests/F-00*/status.json` `history[]` (each entry has `state`, `at`, `by`): every change of hands is a flow from the previous `by` to the next. 24 requests. `team/pipeline/board.json` `items[]` (30 rows) gives each piece of work and who holds it.
- **Agents and their state:** `SovereignWebsite/Site__Agent__Conductor` `site/factory/**/agent.json` and `now.md` (name, session, role, `waiting_on`: a "waiting on X" is a flow too).
- **Messages and activity:** the `Agent:` trailer on every signed commit across our repositories (`git log --format='%H %aI %(trailers:key=Agent,valueonly)'`): a node pulses at each commit; the repository is the place it landed. This is what F-0014's `commits-at.py` does for one repository.
- **The factory being built:** replay by time. Nodes appear at their first commit (key publication commits like this repository's `de1e73f` are the "birth" of an agent), so the constellation grows over the night on the hour dial.

## 5. Smaller pieces worth knowing

- **3D live graph, lightweight:** Web-Summit `people/<id>/app/live3d.js` (207 lines; one draw call for nodes, two for lines, one for moving dots, no ray casting) with `live.js` (580 lines: the hexagon of who wrote to whom over 48 h, exchanges shown at their real moment). Good if Gravity's look is too "solar system". The folder id is a collaborator's name; F-0014 holds that path back until consent, so I give it here by role: "the team-views maker's app" (find it with `grep -rl "The live graph in 3D" people/`).
- **In-browser MP4 export:** same app, `clip.js` (234 lines: WebCodecs plus vendored mp4-muxer 5.2.2, MIT; H.264 that WhatsApp plays inline). Useful only if clips must be made in a browser; ffmpeg via F-0014 is simpler here.
- **Canvas 2D "office" of agents with states** (confirmed, idle, scheduled, running, late): Web-Summit `people/<id>/office/office.js` (422 lines, no library). A floor plan of agents, an alternative to the constellation for "a city". Find it with `grep -rl "Live AI Office" people/`.
- **Bundled three.js** for offline use: Web-Summit `assets/cc/brain-libs.js`.

## Test page used (section 1)

```html
<div id="u" style="height:100vh"></div>
<script src="gravity.js"></script><script>
const C=[['conductor','Conductor','#43D9C6'],['workshop','Workshop','#FF7FB0'],['production','Production office','#FFD23F'],['services','Services','#A877FF']];
const nodes=[];C.forEach(([c])=>{for(let k=0;k<6;k++)nodes.push({id:c+'.a'+k,centre:c,label:c+'.a'+k,ok:k%3!=0})});
const flows=[];for(let i=0;i<40;i++){const a=nodes[(i*7)%nodes.length],b=nodes[(i*11+3)%nodes.length];if(a!==b)flows.push({from:a.id,to:b.id,count:1+i%5,at:new Date(Date.now()-i*6e4).toISOString()})}
Gravity.mount(document.getElementById('u'),{lang:'en',data:{core:{label:'The Factory'},centres:C.map(([id,label,color])=>({id,label,color})),nodes,flows,feed:[]}});
</script>
```

Render in this container: Chromium with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`, wait about 8 s.

## Cautions

- Consent: show agents, not people. Any person as a centre is anonymised unless a consent record covers them (F-0014 `consent.json`).
- Nothing public before Dinis's yes on the exact version.
- I can build the Factory-to-Gravity adapter (section 4 data, section 1 mapping) and a recorded test clip if the delivery manager wants it: say the word and where it should live.
