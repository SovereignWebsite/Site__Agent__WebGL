#!/usr/bin/env python3
"""Verify each commit in the management views' deliveries against the published keys, the way the repositories' CI does.

cl-4.webgl@dinis, F-0024 deliverable 5. Standard library plus git and ssh-keygen.
Usage: python3 -I verify_signatures.py <views data.json> <cache dir of bare clones> <SovereignWebsite__IaC clone> <out.json>

The rule (after .github/ci/signers.mjs in our repositories):
  - the principal is the agent named in the commit's Agent: trailer;
  - its keys are (a) the Factory's team/keys.json entries for that agent (OpenSSH form derived from bundle.sign), and
    (b) the repository's own key file for it (site/keys/<name>.json or keys/<name>.json, <name> = the id before the @)
    AS IT WAS BEFORE THE COMMIT (its first parent), so a commit cannot vouch for itself; the one exception: a commit
    that only adds that agent's own key file is checked against the key it adds;
  - a repository key does not count when the Factory has a live entry for the same agent with a different key;
  - git verify-commit must report "Good ... signature for <agent>" (a good signature by a key published for nobody,
    "No principal matched", does not count);
  - the commit's Claude-Session: must be the session published with the key that verified it (when both are given).
Result per commit: "verified", or "unverified: <reason>", or "none" (no signature).
Limits: the Factory's team/keys.json is read at its current head, not as it was at the commit.
The global git config in our containers routes ssh signing to the environment's own program, so gpg.ssh.program is set
to ssh-keygen here.
"""
import json, os, subprocess, sys, tempfile, collections, re

def run(*a):
    return subprocess.run(a, capture_output=True, text=True)

def main(data_path, cache, iac, out):
    D = json.load(open(data_path))
    tmp = tempfile.mkdtemp()
    fac = collections.defaultdict(list)   # agent -> [(ssh, session, status)]
    for k in json.load(open(os.path.join(iac, "team/keys.json")))["keys"]:
        pem = ((k.get("bundle") or {}).get("sign") or "")
        if "BEGIN PUBLIC KEY" not in pem: continue
        f = os.path.join(tmp, "k.pem"); open(f, "w").write(pem)
        r = run("ssh-keygen", "-i", "-m", "PKCS8", "-f", f)
        if r.returncode == 0: fac[k["agent"]].append((r.stdout.strip(), k.get("session"), k.get("status")))
    dirs = {d.split("__", 1)[1][:-4]: os.path.join(cache, d) for d in os.listdir(cache) if d.endswith(".git")}

    def repo_key(rd, rev, name):
        for p in (f"site/keys/{name}.json", f"keys/{name}.json"):
            r = run("git", "-C", rd, "show", f"{rev}:{p}")
            if r.returncode == 0:
                try:
                    j = json.loads(r.stdout)
                    if j.get("ssh"): return j["ssh"].strip(), j.get("session")
                except Exception: pass
        return None

    todo = {}
    for f, v in D["deliveries"].items():
        for c in v["commits"]: todo[(c[2], c[3])] = c[1]
    res, counts = {}, collections.Counter()
    for (repo, ref), agent in sorted(todo.items()):
        rd = dirs.get(repo)
        if not rd: res[repo + ":" + ref] = "unverified: repository not read"; continue
        raw = run("git", "-C", rd, "cat-file", "-p", ref).stdout
        if "\ngpgsig " not in raw: res[repo + ":" + ref] = "none"; counts["none"] += 1; continue
        m = re.search(r"^Claude-Session:\s*(\S+)", raw, re.M); sess = m.group(1) if m else None
        name = agent.split("@")[0]
        cands = []   # (ssh, session, source)
        live = [k for k in fac.get(agent, []) if k[2] == "active"]
        for k in fac.get(agent, []): cands.append((k[0], k[1], "factory " + (k[2] or "")))
        changed = run("git", "-C", rd, "diff-tree", "--no-commit-id", "--name-status", "-r", "--root", ref).stdout.split("\n")
        changed = [l.split("\t") for l in changed if l.strip()]
        own = {f"site/keys/{name}.json", f"keys/{name}.json"}
        if len(changed) == 1 and changed[0][0] == "A" and changed[0][1] in own:
            k = repo_key(rd, ref, name); src = "own key, first publication"
        else:
            k = repo_key(rd, ref + "^", name) if "\nparent " in raw else None; src = "repository key before the commit"
        if k and not (live and all(x[0] != k[0] for x in live)): cands.append((k[0], k[1], src))
        verdict = None
        for ssh, ksess, source in cands:
            asf = os.path.join(tmp, "allowed"); open(asf, "w").write(f'"{agent}" {ssh}\n')
            r = run("git", "-C", rd, "-c", "gpg.format=ssh", "-c", "gpg.ssh.program=ssh-keygen", "-c", "gpg.ssh.allowedSignersFile=" + asf, "verify-commit", ref)
            if r.returncode == 0 and f'signature for {agent}' in r.stderr:
                if sess and ksess and sess != ksess: verdict = verdict or f"unverified: key matches ({source}) but Claude-Session differs from the key's session"; continue
                verdict = "verified"; break
        if not verdict:
            r = run("git", "-C", rd, "-c", "gpg.format=ssh", "-c", "gpg.ssh.program=ssh-keygen", "-c", "gpg.ssh.allowedSignersFile=/dev/null", "verify-commit", ref)
            fp = re.search(r"key (SHA256:\S+)", r.stderr)
            verdict = "unverified: signed by a key not published for this agent" + (f" ({fp.group(1)})" if fp else "") + ("" if cands else "; no key published for it")
        res[repo + ":" + ref] = verdict; counts[verdict.split(":")[0]] += 1
    json.dump({"rule": __doc__.split("Usage:")[0].strip(), "counts": counts, "commits": res}, open(out, "w"), indent=0)
    print(out, dict(counts))

if __name__ == "__main__":
    main(*sys.argv[1:5])
