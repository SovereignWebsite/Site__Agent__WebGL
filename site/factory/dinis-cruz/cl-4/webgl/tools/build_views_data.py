#!/usr/bin/env python3
"""Build site/views/data.json (the management views) from one timeline.json.

cl-4.webgl@dinis, F-0024 deliverable 5. Input: the JSON written by the researcher's extractor
(SovereignWebsite/AgileCell__Studio__Workshop productions/black-hat/research/tools/extract-timeline.py, run with --paths).
Usage: python3 -I build_views_data.py timeline.json site/views/data.json
Standard library only. Keeps no commit subjects and no message text: agent ids, times, repositories, paths, kinds.

What it computes
- galaxy: every agent id with commits (account, commits, repositories, share of commits carrying a signature header),
  and the flows between agents: now.md mentions (an agent's dated now.md line naming another agent), Factory hand-overs
  (a phase step recorded by a different agent from the step before), outbox letters between accounts.
- deliveries: for each F-number found in commit paths (and the folder aliases below), the commits that touch it, from its
  first commit to its last: per agent, the repositories and top folders written (the blast radius), files also written by
  another agent of the same delivery, and writes into another account's area (site/factory/<owner>/<account>/...).
- co-writes: pairs of agents of a delivery that wrote the same file (the hand-over you can see in git).
- decisions in each delivery's window (decided by Dinis Cruz, or by an agent on his behalf; checked by; status).
Signatures: the extractor records whether a commit carries a signature header; it does not verify it (each repository's
CI does). The page says "carries a signature", never "verified".
"""
import json, re, sys, collections

ALIASES = {"black-hat": "F-0021", "delivery-sites": "F-0024"}   # production folders named by slug, not by F-number
FNUM = re.compile(r"(?i)\bf-?(00\d\d)\b")
AREA = re.compile(r"site/factory/([^/]+)/([^/]+)/")
# Agent ids left out or masked: another owner's agents (the extractor masks them as owner-N; there is no consent record,
# so they are left out, as Factory City does), malformed trailers, and ids that carry what may be a private person's name.
WITHHELD_NAMES = ["donna-freed"]
def safe_path(p):
    """Folders only, never file names (some carry people's names), and the folder after people/ masked."""
    return re.sub(r"(^|/)people/[^/]+", r"\1people/<id>", p)
def keep(agent):
    return bool(agent) and "owner-" not in agent and "(masked)" not in agent and ("." in agent or "@" in agent)
def clean(agent):
    for n in WITHHELD_NAMES:
        if n in (agent or ""): return agent.replace(n, "client-name-withheld")
    return agent

def acct(agent):
    """cl-4.workshop.blackhat@dinis -> cl-4; maestro.b@account-b.dinis -> account-b; conductor.b@SovereignWebsite.dinis -> b"""
    if not agent: return "unknown"
    local, _, dom = agent.partition("@")
    if re.match(r"cl-\d+\.", local): return local.split(".")[0]
    if re.match(r"[a-z]\.", local): return "account-" + local[0]
    m = re.match(r"(account-[a-z])\.", dom)
    if m: return m.group(1)
    tail = local.split(".")[-1]
    return "account-" + tail if len(tail) == 1 else local.split(".")[0]

def role(agent):
    local = (agent or "").partition("@")[0]
    parts = local.split(".")
    return ".".join(parts[1:]) if re.match(r"cl-\d+$", parts[0]) else local

def deliveries_of(paths):
    out = set()
    for p in paths:
        for m in FNUM.finditer(p): out.add("F-" + m.group(1))
        for k, v in ALIASES.items():
            if "/" + k + "/" in "/" + p: out.add(v)
    return out

# Sign-offs as recorded (one line each, with the record): shown as a marker on the delivery's timeline.
SIGNOFF = {"F-0021": {"t": "2026-12-07T12:26:59Z", "what": "RC4 chosen by Dinis", "label": "RC4 chosen by Dinis, ~12:26 UTC",
                      "recorded_by": "cl-4.services.conductor@dinis", "repo": "SovereignWebsite/Site__Agent__Conductor", "ref": "ced3acf",
                      "note": "typed before 12:26:59 UTC by the server clock (time corrected in 6f5733c); his choice of version, not yet the recorded sign-off: the board records phase 6 once RC4 is pinned, rebuilt and verified in the vault"}}

def merge_research(dels, R):
    """The researcher's per-delivery file (AgileCell__Studio__Workshop productions/black-hat/research/data/<f>-management.json,
    made by research/tools/management-views.py): its communications, board steps, decisions and per-commit blast radius
    replace this script's own for that delivery; commits, agents and verification stay as computed here."""
    f = R.get("delivery"); v = dels.get(f)
    if not v: return
    v["research"] = {"made_by": R.get("made_by"), "sources": R.get("sources"), "window": R.get("window")}
    v["comms_ext"] = [{"t": c["t"], "from": c.get("from"), "to": c.get("to"), "kind": c.get("kind"), "repo": c.get("repo"), "ref": c.get("ref")} for c in R.get("comms", [])]
    v["steps"] = [{"t": b["t"], "kind": {"state": "request-state"}.get(b["kind"], b["kind"]), "by": b.get("by"), "phase": b.get("phase"), "state": b.get("state")} for b in R.get("board", [])]
    v["decisions"] = [{"t": d["t"], "requested_by": d.get("requested_by"), "decided_by": d.get("decided_by"), "recorded_by": d.get("recorded_by"),
                       "on_dinis_behalf": d.get("on_dinis_behalf"), "checked_by": d.get("checked_by"), "kind": d.get("kind"), "status": d.get("status"),
                       "repo": d.get("repo"), "ref": d.get("ref")} for d in R.get("decisions", [])]
    near = collections.defaultdict(set)
    for b in R.get("blast", []):
        for o in b.get("agents_also_in_dirs_24h", []): near[b["agent"]].add(o)
    for a, x in v["agents"].items(): x["near_24h"] = sorted(near.get(a, ()))

def main(src, dst, verify=None, research=None):
    T = json.load(open(src))
    V = json.load(open(verify))["commits"] if verify else {}
    def vcode(x):   # 2 verified, 1 a signature that does not verify (reason kept in "unverified"), 0 none
        return 2 if x == "verified" else 0 if x == "none" else 1
    E = T["events"]
    for e in E:
        for k in ("from", "to", "decided_by", "checked_by"):
            if isinstance(e.get(k), str): e[k] = clean(e[k])
        if e.get("mentions"): e["mentions"] = [clean(m) for m in e["mentions"] if keep(m)]
    E = [e for e in E if e["kind"] != "commit" or keep(e.get("from"))]
    commits = [e for e in E if e["kind"] == "commit" and e.get("from")]
    # galaxy
    ag = collections.defaultdict(lambda: {"n": 0, "sig": 0, "repos": collections.Counter(), "first": None, "last": None})
    for c in commits:
        a = ag[c["from"]]; a["n"] += 1; a["sig"] += 1 if c.get("sig_header") else 0; a["repos"][c["repo"].split("/")[1]] += 1
        a["first"] = a["first"] or c["t"]; a["last"] = c["t"]
    agents = [{"id": k, "account": acct(k), "role": role(k), "n": v["n"], "sig": v["sig"], "repos": dict(v["repos"].most_common(6)),
               "first": v["first"], "last": v["last"]} for k, v in sorted(ag.items(), key=lambda x: -x[1]["n"])]
    known = set(ag)
    flows = collections.Counter(); flow_last = {}
    def flow(a, b, kind, t):
        if not a or not b or a == b: return
        flows[(a, b, kind)] += 1; flow_last[(a, b, kind)] = max(flow_last.get((a, b, kind), ""), t)
    for e in E:
        if e["kind"] == "now" and e.get("from"):
            for m in e.get("mentions", []): flow(e["from"], m, "mention", e["t"])
    by_req = collections.defaultdict(list)
    for e in E:
        if e["kind"] == "phase" and e.get("from"): by_req[e.get("request")].append(e)
    handovers = []
    for r, L in by_req.items():
        L.sort(key=lambda e: e["t"])
        for p, q in zip(L, L[1:]):
            if p["from"] != q["from"]:
                flow(p["from"], q["from"], "handover", q["t"]); handovers.append({"t": q["t"], "from": p["from"], "to": q["from"], "request": r, "phase": q.get("phase")})
    letters = [{"t": e["t"], "from": e.get("from"), "to": e.get("to")} for e in E if e["kind"] == "message"]
    gflows = [{"from": a, "to": b, "kind": k, "count": n, "at": flow_last[(a, b, k)]} for (a, b, k), n in flows.most_common()
              if a in known and b in known]
    # deliveries
    D = collections.defaultdict(list)
    for c in commits:
        for f in deliveries_of(c.get("paths", [])): D[f].append(c)
    decisions = [e for e in E if e["kind"] == "decision"]
    dels = {}
    for f, L in sorted(D.items()):
        if len(L) < 5: continue
        L.sort(key=lambda c: c["t"]); t0, t1 = L[0]["t"], L[-1]["t"]
        team = sorted({c["from"] for c in L})
        # all commits by the team inside the window (their whole footprint while the delivery ran), and the in-scope ones
        win = [c for c in commits if t0 <= c["t"] <= t1 and c["from"] in team]
        inscope = {id(c) for c in L}
        writers = collections.defaultdict(set)
        for c in L:
            for p in c.get("paths", []): writers[(c["repo"], p)].add(c["from"])
        per = {}
        for a in team:
            mine = [c for c in win if c["from"] == a]
            rep = collections.Counter(c["repo"].split("/")[1] for c in mine)
            tops = collections.Counter()
            cross = 0; shared = set()
            for c in mine:
                for p in c.get("paths", []):
                    parts = safe_path(p).split("/")[:-1] or ["(top folder)"]   # folders only: the file name is dropped
                    tops[c["repo"].split("/")[1] + ":" + "/".join(parts[:3 if parts[0] in ("site", "productions") else 2])] += 1
                    m = AREA.match(p)
                    if m and m.group(1) == "dinis-cruz" and acct(a).startswith("cl-") and m.group(2).startswith("cl-") and m.group(2) != acct(a): cross += 1
                    if len(writers.get((c["repo"], p), ())) > 1: shared.add((c["repo"].split("/")[1] + ":" + safe_path(p.rsplit("/", 1)[0] + "/" if "/" in p else "/"), p))
            per[a] = {"n": len(mine), "n_scope": sum(1 for c in mine if id(c) in inscope), "sig": sum(1 for c in mine if c.get("sig_header")),
                      "repos": dict(rep.most_common()), "tops": dict(tops.most_common(8)), "files": sum(c.get("n_paths", 0) for c in mine),
                      "cross_account_paths": cross, "shared_files": [f"{d} ({n} file{'s' if n > 1 else ''})" for d, n in collections.Counter(d for d, _ in shared).most_common(12)], "n_shared": len(shared),
                      "account": acct(a), "role": role(a)}
        ment = collections.Counter()
        for e in E:
            if e["kind"] == "now" and t0 <= e["t"] <= t1 and e.get("from") in team:
                for m in e.get("mentions", []):
                    if m != e["from"]: ment[(e["from"], m)] += 1
        decs = [{"t": d["t"], "decided_by": d.get("decided_by"), "recorded_by": d.get("to"), "on_dinis_behalf": d.get("on_dinis_behalf"),
                 "checked_by": d.get("checked_by"), "kind": d.get("decision_kind"), "status": d.get("status"), "repo": d.get("repo"), "ref": d.get("ref")}
                for d in decisions if t0 <= d["t"] <= t1]
        co = collections.Counter()
        for (rp, path), ws in writers.items():
            ws = sorted(ws)
            for i in range(len(ws)):
                for j in range(i + 1, len(ws)): co[(ws[i], ws[j])] += 1
        hand = [h for h in handovers if h["request"] == f]
        steps = [{"t": e["t"], "kind": e["kind"], "by": e.get("from"), "phase": e.get("phase"), "state": e.get("state")}
                 for e in E if e.get("request") == f and e["kind"] in ("phase", "request-state", "feedback")]
        dels[f] = {"from": t0, "to": t1, "team": team, "agents": per,
                   "commits": [[c["t"], c["from"], c["repo"].split("/")[1], c["ref"], c.get("n_paths", 0),
                                vcode(V.get(c["repo"].split("/")[1] + ":" + c["ref"])) if V else (1 if c.get("sig_header") else 0),
                                1 if id(c) in inscope else 0] for c in win],
                   "signoff": SIGNOFF.get(f),
                   "mentions": [{"from": a, "to": b, "count": n} for (a, b), n in ment.most_common()],
                   "cowrites": [{"a": a, "b": b, "files": n} for (a, b), n in co.most_common(60)],
                   "handovers": hand, "steps": sorted(steps, key=lambda s: s["t"]), "decisions": decs}
    for rp in (research or "").split(","):
        if rp: merge_research(dels, json.load(open(rp)))
    for f, v in dels.items():
        v["unverified"] = [{"repo": c[2], "ref": c[3], "agent": c[1], "t": c[0], "why": V.get(c[2] + ":" + c[3], "")} for c in v["commits"] if V and c[5] != 2]
        a = v["agents"]
        for x in a: a[x]["verified"] = sum(1 for c in v["commits"] if c[1] == x and c[5] == 2)
    out = {"verified": bool(V), "made_from": {"tool": "AgileCell__Studio__Workshop productions/black-hat/research/tools/extract-timeline.py --paths",
                         "generated_at": T.get("generated_at"), "since": T.get("since"), "sources": T.get("sources")},
           "window": {"from": min(c["t"] for c in commits), "to": max(c["t"] for c in commits)},
           "counts": {"agents": len(agents), "commits": len(commits), "flows": len(gflows), "decisions": len(decisions), "letters": len(letters)},
           "agents": agents, "flows": gflows, "letters": letters, "deliveries": dels}
    json.dump(out, open(dst, "w"), separators=(",", ":"))
    print(dst, {k: v for k, v in out["counts"].items()}, "deliveries:", {k: len(v["team"]) for k, v in dels.items()})

if __name__ == "__main__":
    main(*sys.argv[1:5])
