#!/usr/bin/env python3
"""Verify the signature of each commit in the management views' deliveries against the published keys.

cl-4.webgl@dinis, F-0024 deliverable 5. Standard library plus git and ssh-keygen.
Usage: python3 -I verify_signatures.py <views data.json> <cache dir of bare clones> <SovereignWebsite__IaC clone> <out.json>

For each commit, the principal is the agent named in its Agent: trailer. Its keys are:
  - the Factory's team/keys.json entries for that agent (any status; the OpenSSH form derived from bundle.sign), and
  - the repository's own key file <name>.json (<name> = the id before the @) in site/keys/ or keys/, every version
    ever committed (so a key replaced by a later generation still counts).
Then git verify-commit with that allowed-signers file. Result per commit:
  "verified"    the signature is good and made by a key published for the agent named in the trailer;
  "unverified"  a signature is present but it does not verify against those keys (another key, or no key published);
  "none"        no signature.
Simpler than each repository's CI check (signers.mjs), which reads the key files as they were before the commit and
applies the first-key rule: here a key published later than a commit can verify it, and a key published in another
repository does not. The page says so.
"""
import json, os, subprocess, sys, tempfile, collections

def run(*a, **k):
    return subprocess.run(a, capture_output=True, text=True, **k)

def main(data_path, cache, iac, out):
    D = json.load(open(data_path))
    tmp = tempfile.mkdtemp()
    # Factory keys
    keys = collections.defaultdict(set)
    for k in json.load(open(os.path.join(iac, "team/keys.json")))["keys"]:
        pem = ((k.get("bundle") or {}).get("sign") or "")
        if "BEGIN PUBLIC KEY" not in pem: continue
        f = os.path.join(tmp, "k.pem"); open(f, "w").write(pem)
        r = run("ssh-keygen", "-i", "-m", "PKCS8", "-f", f)
        if r.returncode == 0: keys[k["agent"]].add(r.stdout.strip())
    # repository keys at head
    repo_keys = {}
    def rk(repo_dir, name):
        """Every version ever committed of the repository's key files (site/keys/ or keys/), so earlier generations count."""
        if repo_dir not in repo_keys:
            m = {}
            objs = run("git", "-C", repo_dir, "rev-list", "--all", "--objects", "--", "site/keys", "keys").stdout.splitlines()
            for line in objs:
                parts = line.split(" ", 1)
                if len(parts) != 2 or not parts[1].endswith(".json"): continue
                try:
                    j = json.loads(run("git", "-C", repo_dir, "cat-file", "-p", parts[0]).stdout)
                    if isinstance(j, dict) and j.get("ssh"): m.setdefault(os.path.basename(parts[1])[:-5], set()).add(j["ssh"].strip())
                except Exception: pass
            repo_keys[repo_dir] = m
        return repo_keys[repo_dir].get(name, set())
    dirs = {d.split("__", 1)[1][:-4]: os.path.join(cache, d) for d in os.listdir(cache) if d.endswith(".git")}
    todo = {}
    for f, v in D["deliveries"].items():
        for c in v["commits"]:
            todo[(c[2], c[3])] = c[1]
    res, counts = {}, collections.Counter()
    for (repo, ref), agent in sorted(todo.items()):
        rd = dirs.get(repo)
        if not rd: res[repo + ":" + ref] = "unknown"; continue
        ks = keys.get(agent, set()) | rk(rd, agent.split("@")[0])
        asf = os.path.join(tmp, "allowed")
        with open(asf, "w") as fh:
            for s in ks: fh.write(f'"{agent}" {s}\n')
        r = run("git", "-C", rd, "-c", "gpg.format=ssh", "-c", "gpg.ssh.program=ssh-keygen", "-c", "gpg.ssh.allowedSignersFile=" + asf, "verify-commit", ref)
        raw = run("git", "-C", rd, "cat-file", "-p", ref).stdout
        st = "verified" if r.returncode == 0 and "Good" in r.stderr else ("none" if "\ngpgsig " not in raw else "unverified")
        res[repo + ":" + ref] = st; counts[st] += 1
    json.dump({"rule": __doc__.split("Then")[0].strip(), "counts": counts, "commits": res}, open(out, "w"), indent=0)
    print(out, dict(counts), "factory keys for", len(keys), "agents")

if __name__ == "__main__":
    main(*sys.argv[1:5])
