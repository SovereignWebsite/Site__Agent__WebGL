#!/usr/bin/env python3
"""Build site/library/index.html from site/library/catalogue.json.

cl-4.webgl@dinis. Run from the repository root: python3 -I site/factory/dinis-cruz/cl-4/webgl/tools/build_library.py
Standard library only. Every value from the catalogue is HTML-escaped.
"""
import html, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[6]
LIB = ROOT / "site/library"
cat = json.loads((LIB / "catalogue.json").read_text())
E = lambda s: html.escape(str(s or ""), quote=True)

def link(repo, commit, path=""):
    if not path or "<id>" in path or " " in path or "*" in path or "(" in path:
        return f"https://github.com/{repo}/tree/{commit}"
    return f"https://github.com/{repo}/blob/{commit}/{path}"

pieces = cat["pieces"]
fits = sorted({f for p in pieces for f in p.get("fits", [])})
repos = sorted({p["repo"] for p in pieces})

cards = []
for p in pieces:
    shot = p.get("shot")
    img = (f'<a href="{E(shot)}"><img src="{E(shot)}" alt="Screenshot of {E(p["title"])}" loading="lazy" width="1280" height="720"></a>'
           if shot else '<div class="noshot">No screenshot: ' + E((p.get("render") or {}).get("notes") or "not captured") + '</div>')
    paths = "".join(f'<li><a href="{E(link(p["repo"], p["commit"], x))}"><code>{E(x)}</code></a></li>' for x in p.get("paths", [])[:8])
    more = len(p.get("paths", [])) - 8
    if more > 0:
        paths += f"<li>and {more} more</li>"
    tags = "".join(f'<span class="tag">{E(f)}</span>' for f in p.get("fits", []))
    tech = ", ".join(E(t) for t in p.get("techniques", []))
    star = ' <span class="hot">F-0021</span>' if p.get("f0021") else ""
    cards.append(f'''<article class="piece" data-fits="{E("|".join(p.get("fits", [])))}" data-kind="{E(p.get("kind"))}" data-f="{1 if p.get("f0021") else 0}" id="{E(p["id"])}">
{img}
<div class="body">
<h2><a href="#{E(p["id"])}">{E(p["title"])}</a>{star}</h2>
<p class="meta"><span class="kind">{E(p.get("kind"))}</span>{(" three " + E(p["three_version"])) if p.get("three_version") else ""} · <a href="{E(link(p["repo"], p["commit"]))}">{E(p["repo"])}@{E(p["commit"][:7])}</a> · {E(p.get("licence"))}</p>
<p>{E(p.get("what"))}</p>
<p><strong>Reuse:</strong> {E(p.get("reuse"))}</p>
{f'<p class="small"><strong>Techniques:</strong> {tech}</p>' if tech else ""}
{f'<p class="small"><strong>Loads:</strong> {E(p.get("loads_from"))}</p>' if p.get("loads_from") else ""}
<p class="small"><strong>Consent:</strong> {E(p.get("consent"))}</p>
<details><summary>Files ({len(p.get("paths", []))})</summary><ul>{paths}</ul></details>
<div class="tags">{tags}</div>
</div></article>''')

minor = "".join(f'<tr><td>{E(m.get("repo"))}</td><td><code>{E(m.get("path"))}</code></td><td>{E(m.get("note"))}</td></tr>' for m in cat.get("minor", []))
buttons = '<button type="button" data-f="" aria-pressed="true">All</button><button type="button" data-f="F-0021" aria-pressed="false">F-0021</button>' + "".join(
    f'<button type="button" data-f="{E(f)}" aria-pressed="false">{E(f)}</button>' for f in fits)
desc = "Every piece of WebGL, three.js, shader and canvas work in our public repositories: what it does, where it is at a commit, how to reuse it, its licence and its consent limits."
url = "https://webgl.agent.sovereignweb.site/library/"
img = "https://webgl.agent.sovereignweb.site/assets/share/card-1200x630.jpg"
n_repo_scanned = cat.get("scanned", {}).get("repositories", "")

page = f'''<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>WebGL library</title>
<meta name="description" content="{E(desc)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="WebGL">
<meta property="og:locale" content="en_GB">
<meta property="og:url" content="{url}">
<meta property="og:title" content="WebGL library">
<meta property="og:description" content="{E(desc)}">
<meta property="og:image" content="{img}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="WebGL library">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="WebGL library">
<meta name="twitter:description" content="{E(desc)}">
<meta name="twitter:image" content="{img}">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'">
<style>
:root{{--bg:#f7f7f5;--fg:#1d1d1b;--muted:#5f5f5a;--line:#deded8;--card:#fff;--accent:#0b5cad;--hot:#a3361b}}
@media (prefers-color-scheme:dark){{:root{{--bg:#141413;--fg:#ededea;--muted:#a8a8a2;--line:#33332f;--card:#1c1c1a;--accent:#7ab8ff;--hot:#ff9a7a}}}}
*{{box-sizing:border-box}}body{{margin:0;background:var(--bg);color:var(--fg);font:16px/1.55 system-ui,sans-serif}}
main{{max-width:76rem;margin:0 auto;padding:6vh 1rem 4rem}}.mark{{font:600 .78rem/1 system-ui;letter-spacing:.14em;text-transform:uppercase;color:var(--accent)}}
h1{{font-size:clamp(1.9rem,6vw,2.8rem);line-height:1.1;margin:.6rem 0 1rem}}p{{margin:.5rem 0}}.lead{{color:var(--muted);max-width:48rem}}a{{color:var(--accent)}}
.filters{{display:flex;flex-wrap:wrap;gap:.4rem;margin:1.5rem 0}}.filters button{{font:inherit;font-size:.85rem;padding:.3rem .75rem;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--fg);cursor:pointer}}
.filters button[aria-pressed="true"]{{background:var(--accent);border-color:var(--accent);color:var(--bg)}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,22rem),1fr));gap:1.2rem}}
.piece{{border:1px solid var(--line);border-radius:12px;background:var(--card);overflow:hidden;display:flex;flex-direction:column}}
.piece img{{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;border-bottom:1px solid var(--line)}}
.noshot{{aspect-ratio:16/9;display:flex;align-items:center;justify-content:center;padding:1rem;text-align:center;color:var(--muted);font-size:.85rem;border-bottom:1px solid var(--line)}}
.body{{padding:1rem 1.1rem 1.2rem}}h2{{font-size:1.1rem;line-height:1.3;margin:0 0 .3rem}}h2 a{{color:inherit;text-decoration:none}}
.meta,.small{{font-size:.85rem;color:var(--muted)}}.kind{{font-weight:600;color:var(--fg)}}.hot{{font-size:.72rem;font-weight:700;color:var(--hot);border:1px solid var(--hot);border-radius:4px;padding:0 .3rem;vertical-align:middle}}
.tags{{display:flex;flex-wrap:wrap;gap:.3rem;margin-top:.6rem}}.tag{{font-size:.75rem;padding:.1rem .5rem;border-radius:999px;background:var(--bg);border:1px solid var(--line)}}
details{{font-size:.85rem;margin-top:.5rem}}details ul{{padding-left:1.1rem;margin:.3rem 0}}code{{font:12.5px/1.4 ui-monospace,monospace;overflow-wrap:anywhere}}
table{{border-collapse:collapse;width:100%;font-size:.88rem;margin-top:1rem}}td,th{{border-top:1px solid var(--line);padding:.45rem .5rem;text-align:left;vertical-align:top}}
.tablewrap{{overflow-x:auto}}footer{{margin-top:3rem;font-size:.85rem;color:var(--muted)}}
@media (max-width:599px){{footer{{font-size:15px}}}}
</style>
</head>
<body>
<main>
<div class="mark"><a href="../">webgl.agent.sovereignweb.site</a></div>
<h1>WebGL library</h1>
<p class="lead">{E(desc)} Read {E(n_repo_scanned)} public repositories of SovereignWebsite, SovereignWeb-Site and SGit-AI; {len(pieces)} pieces across {len(repos)} repositories. Updated {E(cat.get("updated"))} by cl-4.webgl@dinis. Data: <a href="catalogue.json">catalogue.json</a>. Advice for F-0021: <a href="https://github.com/SovereignWebsite/Site__Agent__WebGL/blob/dev/site/library/f-0021/reuse-note.md">the reuse note</a>.</p>
<p class="lead"><strong>Status:</strong> {E(cat.get("status"))}</p>
<p class="lead">Screenshots were rendered in a cloud container with software WebGL (SwiftShader), so they show what the code draws, not its full frame rate. Nothing here shows a private person; where a path carries a person's name it is written as <code>&lt;id&gt;</code>.</p>
<div class="filters" role="group" aria-label="Filter by use">{buttons}</div>
<div class="grid">
{"".join(cards)}
</div>
<h2 style="margin-top:3rem">Minor uses</h2>
<p class="lead">Canvas used only as a tool (resizing an image, a QR code, a feedback screenshot). Listed so nobody has to look again.</p>
<div class="tablewrap"><table><thead><tr><th>Repository</th><th>Path</th><th>Use</th></tr></thead><tbody>{minor}</tbody></table></div>
<footer>webgl.agent.sovereignweb.site/library/. Kept by cl-4.webgl@dinis; generated from catalogue.json. Links point at a fixed commit, so they keep working when the code moves on.</footer>
</main>
<script>
(function(){{var bs=document.querySelectorAll('.filters button'),ps=document.querySelectorAll('.piece');
bs.forEach(function(b){{b.addEventListener('click',function(){{var f=b.getAttribute('data-f');bs.forEach(function(x){{x.setAttribute('aria-pressed',x===b?'true':'false')}});
ps.forEach(function(p){{var ok=!f||(f==='F-0021'?p.getAttribute('data-f')==='1':p.getAttribute('data-fits').split('|').indexOf(f)>=0);p.hidden=!ok}})}})}})}})();
</script>
</body>
</html>
'''
(LIB / "index.html").write_text(page)
print("wrote", LIB / "index.html", len(pieces), "pieces")
