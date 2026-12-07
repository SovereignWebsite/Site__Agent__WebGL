/* Management views (F-0024 deliverable 5), cl-4.webgl@dinis, 7 Dec 2026.
   From the galaxy of every agent down to one delivery: commits, blast radius, communications, decisions.
   Data: data.json, built by site/factory/dinis-cruz/cl-4/webgl/tools/build_views_data.py from the researcher's
   extract-timeline.py (public git only). Every string from the data reaches the page as text, never as HTML.
   The delivery map is drawn by drawMap(t): the same t always gives the same picture, so it can be recorded frame by frame
   (window.seek(t), t in 0..1 of the delivery's window; window.viewsReady resolves when the data is in). */
(function () {
  'use strict'
  const $ = (id) => document.getElementById(id)
  const el = (tag, attrs, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs || {})) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v) } for (const c of kids) e.append(c && c.nodeType ? c : document.createTextNode(c == null ? '' : String(c))); return e }
  const short = (a) => String(a || '').replace(/@.*$/, '')
  const fmt = (t) => String(t || '').replace('T', ' ').replace(/:\d\d(\.\d+)?Z$/, ' UTC').replace(/Z$/, ' UTC')
  const ms = (t) => Date.parse(t)
  // the F-0021 colour grammar (AgileCell__Studio__Workshop productions/black-hat/film/engine.js): magenta an agent at work,
  // teal a person or a boundary held, amber the gap or risk, coral went wrong, mint signed, checked, done. The stage is always dark.
  const C = { ink: '#07060d', line: '#2c2a44', mute: '#9a98b4', text: '#ffffff', magenta: '#d81ebf', teal: '#4b7caa', tealhi: '#7fb2e0', mint: '#5ff0c4', amber: '#ffbf47', coral: '#ff5c8a', sky: '#7fb2e0' }
  let D = null, cur = null, sel = null, T = 1, playing = false, last = 0
  let readyOk; window.viewsReady = new Promise((ok) => { readyOk = ok })

  // ---------- data ----------
  fetch('data.json', { cache: 'no-cache' }).then((r) => r.json()).then((d) => { D = d; init() }).catch((e) => { $('status').textContent = 'Could not read data.json (' + e.message + ').' })

  function init () {
    $('status').textContent = 'From ' + fmt(D.window.from) + ' to ' + fmt(D.window.to) + ': ' + D.counts.agents + ' agent ids, ' + D.counts.commits.toLocaleString('en-GB') + ' agent commits, ' + D.counts.decisions + ' decision records, from ' + (D.made_from.sources || []).length + ' public repositories; read ' + fmt(D.made_from.generated_at) + '.'
    const ids = Object.keys(D.deliveries).sort()
    const pick = $('pick'); pick.textContent = ''
    for (const f of ids) pick.append(el('option', { value: f }, f + ' (' + D.deliveries[f].team.length + ' agent ids)'))
    const chips = $('chips'); chips.textContent = ''
    for (const f of ids) chips.append(el('button', { type: 'button', class: 'chip', onclick: () => go(f) }, f + ' · ' + D.deliveries[f].team.length + ' agent ids'))
    pick.addEventListener('change', () => go(pick.value))
    const h = new URLSearchParams(location.hash.slice(1))
    if (h.get('stage')) document.body.classList.add('stage-' + h.get('stage'))
    go(h.get('d') && D.deliveries[h.get('d')] ? h.get('d') : (D.deliveries['F-0021'] ? 'F-0021' : ids[0]), true)
    $('gtag').textContent = fmt(D.window.from).slice(0, 10) + ' to ' + fmt(D.window.to).slice(0, 10) + ': ' + D.counts.agents + ' agent ids, ' + D.counts.commits.toLocaleString('en-GB') + ' commits. Source: public git, ' + (D.made_from.sources || []).length + ' repositories, read ' + fmt(D.made_from.generated_at) + '. Illustrative: the orbits, positions and moving lights are drawn for the eye; the counts, colours and links are data.'
    galaxy()
    readyOk(true)
  }

  // ---------- level 1: the galaxy (Gravity) ----------
  function galaxy () {
    if (!window.Gravity) { $('galaxy').textContent = 'Gravity did not load.'; return }
    const acc = {}; for (const a of D.agents) acc[a.account] = (acc[a.account] || 0) + 1
    const palette = ['#4b7caa', '#7fb2e0', '#5d8fbf', '#3f6d99', '#8fc0ea', '#6a9cc9', '#4f82b3', '#9ccbf0', '#5a88b6', '#76a8d6'] // teal: accounts are boundaries (F-0021 grammar)
    const accounts = Object.keys(acc).sort((a, b) => acc[b] - acc[a])
    const centres = accounts.map((a, i) => ({ id: 'acct:' + a, label: a + ' (' + acc[a] + ')', color: palette[i % palette.length] }))
    const nodes = D.agents.map((a) => ({ id: a.id, centre: 'acct:' + a.account, label: a.role || short(a.id), ok: a.sig === a.n, last: a.last }))
    const known = new Set(D.agents.map((a) => a.id))
    const flows = D.flows.filter((f) => known.has(f.from) && known.has(f.to)).map((f) => ({ from: f.from, to: f.to, count: f.count, at: f.at }))
    const hand = []; for (const [f, v] of Object.entries(D.deliveries)) for (const h of v.handovers) hand.push({ at: h.t, from: h.from, to: [h.to], text: f + ': phase ' + h.phase + ' handed over', tag: f })
    hand.sort((a, b) => (a.at < b.at ? 1 : -1))
    Gravity.mount($('galaxy'), {
      lang: 'en',
      data: { core: { label: 'The Factory' }, centres, nodes, flows, feed: hand.slice(0, 30), at: D.made_from.generated_at },
      strings: { agents: ['Agentes', 'Agent ids'], noPol: ['Sem cabeçalho de assinatura', 'Some commits without a signature'], withPol: ['Com assinatura', 'All commits carry a signature'], people: ['Contas', 'Accounts'], msgsN: ['Mensagens', 'Flows'], lTeam: ['A fábrica', 'The Factory'], lPerson: ['Conta', 'Account'], lPol: ['Agente, todos com assinatura', 'Agent, every commit carries a signature'], lNo: ['Agente, nem todos', 'Agent, some commits without one'], lMsg: ['Fluxos', 'Hand-overs and mentions'], policy: ['ASSINATURA', 'SIGNATURE'], noPolicy: ['SEM ASSINATURA', 'NO SIGNATURE'], allPol: ['TODOS', 'ALL CARRY ONE'], nAgents: ['IDS DE AGENTE', 'AGENT IDS'] },
      detail: (id, api) => { const a = D.agents.find((x) => x.id === id); if (!a) return '<div class="ai"><b>' + api.esc(id) + '</b></div>'
        const ds = Object.entries(D.deliveries).filter(([, v]) => v.team.includes(id)).map(([k]) => k)
        return '<div class="ai"><b>' + api.esc(a.id) + '</b><p class="note">' + a.n + ' commits, ' + a.sig + ' carry a signature; ' + api.esc(fmt(a.first)) + ' to ' + api.esc(fmt(a.last)) + '</p><p class="note">Repositories: ' + api.esc(Object.entries(a.repos).map(([r, n]) => r + ' ' + n).join(', ')) + '</p><p class="note">Deliveries: ' + api.esc(ds.join(', ') || 'none found in paths') + '</p></div>' },
      views: []
    })
    // the library's Ask box has no back end here: hide it
    const hideAsk = () => { const r = $('galaxy').shadowRoot; if (!r) return; r.querySelectorAll('input[placeholder], textarea').forEach((i) => { const b = i.parentElement; if (b) b.style.display = 'none' }) }
    setTimeout(hideAsk, 300); setTimeout(hideAsk, 2000)
    // stage still for the Factory home: no app interface, only a small legend (the creative director, 12:34 UTC)
    if (document.body.classList.contains('stage-galaxy')) { const put = () => { const r = $('galaxy').shadowRoot; if (!r || r.getElementById('stage-css')) return; const st = document.createElement('style'); st.id = 'stage-css'; st.textContent = '#subbar,#zbar,#years,.kstrip{display:none!important}#legend{transform:scale(.8);transform-origin:bottom left}'; r.appendChild(st) }; put(); setTimeout(put, 300); setTimeout(put, 2000) }
  }

  // ---------- level 2: one delivery ----------
  function go (f, quiet) {
    cur = D.deliveries[f]; cur.id = f; sel = null; T = 1; playing = false
    const hp = new URLSearchParams(location.hash.slice(1)); hp.set('d', f); $('pick').value = f; history.replaceState(null, '', '#' + hp.toString())
    if (!quiet) $('delivery').scrollIntoView({ behavior: 'smooth' })
    layout(); tables(); drawMap(T); panel()
    $('play').textContent = 'Play'
    $('scrub').value = 1000
  }

  let L = null
  function layout () {
    const team = cur.team.slice().sort((a, b) => (grp(a) + a).localeCompare(grp(b) + b))
    const repos = {}; for (const c of cur.commits) repos[c[2]] = (repos[c[2]] || 0) + 1
    const rl = Object.keys(repos).sort((a, b) => repos[b] - repos[a])
    L = { team, repos, rl, A: {}, R: {} }
  }
  function lab (a) { const r = (cur.agents[a] || {}).role || short(a); const i = r.indexOf('.'); return i > 0 ? r.slice(i + 1) : r }
  function grp (a) { const r = (cur.agents[a] || {}).role || short(a); return r.split('.')[0] }
  function place (W, H) {
    const fs = Math.max(12, Math.round(W / 90)), top = Math.max(64, fs * 4.6), bot = H - Math.max(80, fs * 5.2), n = L.team.length, m = L.rl.length
    L.team.forEach((a, i) => { L.A[a] = { x: W * 0.27, y: top + (bot - top) * (n === 1 ? 0.5 : i / (n - 1)) } })
    L.rl.forEach((r, i) => { L.R[r] = { x: W * 0.68, y: top + (bot - top) * (m === 1 ? 0.5 : i / (m - 1)) } })
  }

  const cv = () => $('map')
  function drawMap (t) {
    T = t; const c = cv(), dpr = window.devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight
    if (c.width !== W * dpr) { c.width = W * dpr; c.height = H * dpr }
    const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H)
    place(W, H)
    const t0 = ms(cur.from), t1 = ms(cur.to), now = t0 + (t1 - t0) * t
    const fg = C.text, muted = C.mute, line = C.line, acc = C.magenta, mint = C.mint
    x.fillStyle = C.ink; x.fillRect(0, 0, W, H)
    const fs = Math.max(12, Math.round(W / 90)), fb = Math.max(13, Math.round(W / 70))
    // edges agent -> repository, weighted by commits up to now (blast radius)
    const w = {}; let shown = 0
    for (const k of cur.commits) { if (ms(k[0]) > now) break; shown++; const key = k[1] + '|' + k[2]; w[key] = (w[key] || 0) + 1 }
    for (const [key, n] of Object.entries(w)) { const [a, r] = key.split('|'); const A = L.A[a], R = L.R[r]; if (!A || !R) continue
      const on = !sel || sel === a; x.strokeStyle = on ? acc : line; x.globalAlpha = on ? Math.min(0.9, 0.18 + n / 40) : 0.25; x.lineWidth = Math.min(8, 0.6 + Math.sqrt(n))
      x.beginPath(); x.moveTo(A.x + 8, A.y); x.bezierCurveTo((A.x + R.x) / 2, A.y, (A.x + R.x) / 2, R.y, R.x - 8, R.y); x.stroke() }
    x.globalAlpha = 1
    // co-writes: two agents wrote the same file (left arcs)
    for (const p of cur.cowrites) { const A = L.A[p.a], B = L.A[p.b]; if (!A || !B) continue; const on = !sel || sel === p.a || sel === p.b
      x.strokeStyle = C.sky; x.globalAlpha = on ? Math.min(0.85, 0.25 + p.files / 10) : 0.1; x.lineWidth = Math.min(5, 0.8 + p.files / 3)
      const dy = Math.abs(B.y - A.y); x.beginPath(); x.moveTo(A.x - 10, A.y); x.bezierCurveTo(A.x - 30 - dy * 0.35, A.y, B.x - 30 - dy * 0.35, B.y, B.x - 10, B.y); x.stroke() }
    x.globalAlpha = 1
    // hand-overs on the Factory board (arrows), shown once their time has passed
    for (const h of cur.handovers) { if (ms(h.t) > now) continue; const A = L.A[h.from], B = L.A[h.to]; if (!A || !B) continue
      x.strokeStyle = mint; x.lineWidth = 2.6; x.setLineDash([6, 4]); x.beginPath(); x.moveTo(A.x - 10, A.y); x.quadraticCurveTo(A.x - 140, (A.y + B.y) / 2, B.x - 10, B.y); x.stroke(); x.setLineDash([]) }
    // sparks: commits within the last slice of time fly from agent to repository
    const span = (t1 - t0) * 0.02
    for (const k of cur.commits) { const tk = ms(k[0]); if (tk > now) break; if (now - tk > span) continue; const A = L.A[k[1]], R = L.R[k[2]]; if (!A || !R) continue
      const u = (now - tk) / span, px = A.x + (R.x - A.x) * u, py = A.y + (R.y - A.y) * (u * u * (3 - 2 * u))
      x.fillStyle = k[5] === (D.verified ? 2 : 1) ? acc : C.coral; x.globalAlpha = 1 - u * 0.6; x.beginPath(); x.arc(px, py, 3.2, 0, 7); x.fill() }
    x.globalAlpha = 1
    // agents
    const cnt = {}; for (const k of cur.commits) { if (ms(k[0]) > now) break; cnt[k[1]] = (cnt[k[1]] || 0) + 1 }
    x.font = fs + 'px Inter, system-ui, sans-serif'; x.textBaseline = 'middle'
    let g = null
    for (const a of L.team) { const A = L.A[a], n = cnt[a] || 0, on = !sel || sel === a
      if (grp(a) !== g) { g = grp(a); x.fillStyle = muted; x.textAlign = 'left'; x.font = '600 ' + (fs - 1) + 'px Inter, system-ui, sans-serif'; x.fillText(g.toUpperCase(), 8, A.y); x.font = fs + 'px Inter, system-ui, sans-serif' }
      x.fillStyle = n ? acc : line; x.globalAlpha = on ? 1 : 0.35; x.beginPath(); x.arc(A.x, A.y, 4 + Math.min(10, Math.sqrt(n) * 1.3), 0, 7); x.fill()
      x.fillStyle = fg; x.textAlign = 'right'; x.fillText(lab(a) + '  ' + n, A.x - 18, A.y); x.globalAlpha = 1 }
    // repositories
    x.textAlign = 'left'
    for (const r of L.rl) { const R = L.R[r], n = Object.entries(w).filter(([k]) => k.endsWith('|' + r)).reduce((s, [, v]) => s + v, 0)
      x.fillStyle = n ? C.teal : line; x.fillRect(R.x - 6, R.y - 6, 12, 12); x.fillStyle = n ? C.tealhi : muted; x.fillText(r.replace(/^Site__|^AgileCell__/, '') + '  ' + n, R.x + 12, R.y) }
    // timeline: steps (phase and state), decisions (Dinis's own in white ring, delegated filled), the play head
    const ty = H - 30, tx0 = 40, tx1 = W - 40, X = (tt) => tx0 + (tx1 - tx0) * (ms(tt) - t0) / (t1 - t0 || 1)
    x.strokeStyle = line; x.lineWidth = 2; x.beginPath(); x.moveTo(tx0, ty); x.lineTo(tx1, ty); x.stroke()
    for (const s of cur.steps) { const sx = X(s.t); if (sx < tx0 || sx > tx1) continue; x.fillStyle = s.kind === 'feedback' ? C.teal : mint; x.fillRect(sx - 1.5, ty - 12, 3, 12) }
    for (const d of cur.decisions) { const sx = X(d.t); x.strokeStyle = C.tealhi; x.fillStyle = mint; x.lineWidth = 2; x.beginPath(); x.arc(sx, ty + 10, 4, 0, 7); d.decided_by === 'Dinis Cruz' ? x.stroke() : x.fill() }
    if (cur.signoff) { const sx = X(cur.signoff.t); x.fillStyle = mint; x.fillRect(sx - 2, ty - 26, 4, 30); x.font = '600 ' + (fs - 1) + 'px Inter, system-ui, sans-serif'; x.textAlign = sx > W * 0.7 ? 'right' : 'left'; x.fillText(cur.signoff.label || cur.signoff.what, sx + (sx > W * 0.7 ? -8 : 8), ty - 20) }
    const hx = tx0 + (tx1 - tx0) * t; x.strokeStyle = fg; x.lineWidth = 2; x.beginPath(); x.moveTo(hx, ty - 18); x.lineTo(hx, ty + 16); x.stroke()
    x.font = (fs - 2) + 'px Inter, system-ui, sans-serif'; x.fillStyle = muted; x.textAlign = 'left'; x.fillText(fmt(cur.from), tx0, ty + 24); x.textAlign = 'right'; x.fillText(fmt(cur.to), tx1, ty + 24)
    x.fillStyle = fg; x.textAlign = 'left'; x.font = '700 ' + fb + 'px Inter, system-ui, sans-serif'; const inS = cur.commits.filter((k) => k[6] && ms(k[0]) <= now).length; x.fillText(cur.id + ' team while it ran: ' + shown + ' commits (' + inS + ' on ' + cur.id + ' files), ' + fmt(new Date(now).toISOString()), 16, fb)
    x.font = (fs - 2) + 'px Inter, system-ui, sans-serif'; x.fillStyle = muted; x.textAlign = 'left'; x.fillText('Source: public git, ' + ((D.made_from.sources || []).length) + ' repositories, read ' + fmt(D.made_from.generated_at) + '; signatures verified against published keys. Real times; nothing staged.', 16, fb * 2.1)
    $('maptext').textContent = cur.id + ' at ' + fmt(new Date(now).toISOString()) + ': ' + shown + ' commits by ' + Object.keys(cnt).length + ' agents into ' + new Set(Object.keys(w).map((k) => k.split('|')[1])).size + ' repositories.'
  }
  window.seek = (t) => { t = Math.max(0, Math.min(1, t)); const s = $('scrub'); if (s) s.value = Math.round(t * 1000); drawMap(t) }

  // interaction
  function hit (ev) { const r = cv().getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top; let best = null, bd = 18
    for (const a of L.team) { const A = L.A[a]; const d = Math.hypot(A.x - mx, A.y - my); if (d < bd) { bd = d; best = a } } return best }
  function select (a) { sel = sel === a ? null : a; drawMap(T); panel() }
  function panel () {
    const p = $('panel'); p.textContent = ''
    if (!sel) { p.append(el('p', { class: 'muted' }, 'Choose an agent (click it on the map, or in the blast radius table) to see what it touched.')); return }
    const a = cur.agents[sel]
    p.append(el('h3', {}, sel), el('p', {}, a.n + ' commits while ' + cur.id + ' ran (' + a.n_scope + ' touching ' + cur.id + ' files); ' + (D.verified ? a.verified + ' with a verified signature' : a.sig + ' carry a signature header') + '; ' + a.files + ' file changes.'))
    p.append(el('p', { class: 'small' }, 'Repositories: ' + Object.entries(a.repos).map(([r, n]) => r + ' (' + n + ')').join(', ')))
    p.append(el('p', { class: 'small' }, 'Folders: ' + Object.entries(a.tops).map(([r, n]) => r + ' (' + n + ')').join(', ')))
    p.append(el('p', { class: 'small' }, 'Files also written by another agent of ' + cur.id + ': ' + a.n_shared + (a.shared_files.length ? ' (' + a.shared_files.slice(0, 6).join(', ') + (a.n_shared > 6 ? ', ...' : '') + ')' : '')))
    p.append(el('p', { class: 'small' }, 'Writes into another cl-account\'s area: ' + a.cross_account_paths))
    p.append(el('button', { type: 'button', onclick: () => select(sel) }, 'Clear'))
  }

  // ---------- tables ----------
  function table (host, head, rows) { const t = el('table'), th = el('tr'); head.forEach((h) => th.append(el('th', { scope: 'col' }, h))); t.append(el('thead', {}, th)); const tb = el('tbody')
    rows.forEach((r) => { const tr = el('tr'); r.forEach((c, i) => tr.append(i === 0 && c && c.nodeType ? el('td', {}, c) : el('td', {}, c))); tb.append(tr) }); t.append(tb); host.textContent = ''; host.append(el('div', { class: 'tablewrap', tabindex: '0', role: 'region', 'aria-label': host.getAttribute('data-label') || 'Table' }, t)) }
  function tables () {
    $('dtitle').textContent = cur.id + ': ' + cur.team.length + ' agent ids (a seat can have several, one per generation), ' + fmt(cur.from) + ' to ' + fmt(cur.to)
    const ag = Object.entries(cur.agents).sort((a, b) => Object.keys(b[1].repos).length - Object.keys(a[1].repos).length || b[1].n - a[1].n)
    table($('blast'), ['Agent', 'Commits (in scope)', 'Repositories', 'Folders', 'File changes', 'Files shared with team', 'Other agents in the same folders within 24 h', 'Cross-account writes', D.verified ? 'Signature verified' : 'With signature header'],
      ag.map(([id, a]) => [el('button', { type: 'button', class: 'link', onclick: () => { select(id); cv().scrollIntoView({ behavior: 'smooth', block: 'center' }) } }, short(id)), a.n + ' (' + a.n_scope + ')', Object.keys(a.repos).length + ': ' + Object.keys(a.repos).join(', '), Object.keys(a.tops).length, a.files, a.n_shared, a.near_24h ? a.near_24h.length + (a.near_24h.length ? ': ' + a.near_24h.map(short).join(', ') : '') : 'n/a', a.cross_account_paths, D.verified ? a.verified + ' of ' + a.n : Math.round(100 * a.sig / (a.n || 1)) + '%']))
    table($('comms'), ['Between', 'Signal', 'Count'], [
      ...cur.handovers.map((h) => [short(h.from) + ' to ' + short(h.to), 'Factory hand-over, phase ' + h.phase + ' (' + fmt(h.t) + ')', 1]),
      ...cur.cowrites.slice(0, 25).map((c) => [short(c.a) + ' and ' + short(c.b), 'wrote the same files', c.files]),
      ...cur.mentions.map((m) => [short(m.from) + ' to ' + short(m.to), 'named in a dated now.md line', m.count]),
      ...(cur.comms_ext || []).map((c) => [short(c.from) + ' to ' + short(c.to), (c.kind === 'letter' ? 'letter between accounts (maestro outbox)' : c.kind === 'feedback' ? 'feedback on the Factory board' : 'board: ' + c.kind) + ' (' + fmt(c.t) + ')', 1])])
    table($('decisions'), ['When', 'Asked by', 'Decided by', 'Recorded by', 'Checked by', 'Kind', 'Status', 'Record'],
      cur.decisions.map((d) => [fmt(d.t), d.requested_by ? short(d.requested_by) : 'not recorded', d.decided_by === 'Dinis Cruz' ? 'Dinis Cruz' : short(d.decided_by) + (d.on_dinis_behalf ? ' (on his behalf)' : ''), short(d.recorded_by), d.checked_by ? short(d.checked_by) : 'none recorded', d.kind || '', d.status || '', el('a', { href: 'https://github.com/' + d.repo + '/commit/' + d.ref }, d.ref)]))
    table($('steps'), ['When', 'Step', 'By'], cur.steps.map((s) => [fmt(s.t), s.kind === 'phase' ? 'phase ' + s.phase : s.kind === 'request-state' ? 'state: ' + s.state : 'feedback', short(s.by) || 'not recorded']))
    findings()
  }
  function findings () {
    const F = [], ag = Object.entries(cur.agents)
    const noOwner = ag.filter(([id]) => !/@dinis$/.test(id) && !/\.dinis$/.test(id)).map(([id]) => id)
    if (noOwner.length) F.push('Agent: trailers without the owner part (@dinis): ' + noOwner.join(', ') + '. The name in the trailer should match the signing key\'s name.')
    const odd = ag.filter(([id]) => /@[A-Za-z]+\.dinis$/.test(id) && /^cl-\d/.test(id)).map(([id]) => id)
    if (odd.length) F.push('Mixed naming: ' + odd.join(', ') + ' (a cl- name with an older @Project.dinis suffix).')
    if (D.verified) { const tot = cur.commits.length, ok = cur.commits.filter((k) => k[5] === 2).length, bad = ag.filter(([, a]) => a.verified < a.n).map(([id, a]) => short(id) + ' (' + (a.n - a.verified) + ')')
      F.push(ok + ' of ' + tot + ' commits verify by the rule the repositories\' CI uses: a key published for the agent named in the commit (the Factory\'s team/keys.json, or the repository\'s own key file as it was before the commit), and the commit\'s Claude-Session matching that key\'s session' + (bad.length ? '. Not verified: ' + (cur.unverified || []).map((u) => short(u.agent) + ' ' + u.repo + ' ' + u.ref + ' (' + u.why.replace(/^unverified: /, '') + ')').join('; ') + '.' : '.') + ' Limit: the Factory\'s keys are read as they are now.') }
    else { const uns = ag.filter(([, a]) => a.sig < a.n).map(([id, a]) => short(id) + ' (' + (a.n - a.sig) + ')')
      F.push(uns.length ? 'Commits without a signature header: ' + uns.join(', ') + '.' : 'Every commit by this team carries a signature header (the header only; each repository\'s CI verifies the signer).') }
    if (cur.signoff) F.push(cur.signoff.what + ', recorded by ' + short(cur.signoff.recorded_by) + ' (' + cur.signoff.ref + ', ' + fmt(cur.signoff.t) + '; ' + cur.signoff.note + ').')
    const wide = ag.filter(([, a]) => Object.keys(a.repos).length >= 3).map(([id, a]) => short(id) + ' (' + Object.keys(a.repos).length + ')')
    if (wide.length) F.push('Widest blast radius (three or more repositories while the delivery ran): ' + wide.join(', ') + '.')
    const cross = ag.filter(([, a]) => a.cross_account_paths > 0).map(([id, a]) => short(id) + ' (' + a.cross_account_paths + ')')
    F.push(cross.length ? 'Writes into another account\'s area: ' + cross.join(', ') + '.' : 'No agent wrote into another cl-account\'s area under site/factory/.')
    const dn = cur.decisions.filter((d) => d.decided_by === 'Dinis Cruz').length
    F.push(cur.decisions.length + ' decision records were made across the Factory while ' + cur.id + ' ran: ' + dn + ' in Dinis Cruz\'s own words, ' + (cur.decisions.length - dn) + ' by an agent (' + cur.decisions.filter((d) => d.on_dinis_behalf).length + ' on his behalf); ' + cur.decisions.filter((d) => d.checked_by).length + ' name a checker.')
    F.push('Communications gap: agents message each other through their sessions, and those messages are not in git. What git shows is hand-overs on the board (' + cur.handovers.length + '), letters between accounts (' + (cur.comms_ext || []).filter((c) => c.kind === 'letter').length + '), shared files (' + cur.cowrites.length + ' pairs) and now.md lines naming another agent (' + cur.mentions.length + '). For the licence to operate, each message sent could also be logged as one dated line in the sender\'s now.md or an outbox file, so the record is complete.')
    const ul = el('ul'); F.forEach((f) => ul.append(el('li', {}, f))); $('findings').textContent = ''; $('findings').append(ul)
  }

  // ---------- controls ----------
  function loop (ts) { if (!playing) return; const dt = last ? (ts - last) / 1000 : 0; last = ts; let t = T + dt / 40; if (t >= 1) { t = 1; playing = false; $('play').textContent = 'Play' } $('scrub').value = Math.round(t * 1000); drawMap(t); if (playing) requestAnimationFrame(loop) }
  document.addEventListener('DOMContentLoaded', () => {
    $('play').addEventListener('click', () => { playing = !playing; $('play').textContent = playing ? 'Pause' : 'Play'; if (playing) { if (T >= 1) T = 0; last = 0; requestAnimationFrame(loop) } })
    $('scrub').addEventListener('input', (e) => { playing = false; $('play').textContent = 'Play'; drawMap(e.target.value / 1000) })
    cv().addEventListener('click', (ev) => { const a = hit(ev); if (a) select(a) })
    cv().addEventListener('mousemove', (ev) => { cv().style.cursor = hit(ev) ? 'pointer' : 'default' })
    window.addEventListener('resize', () => { if (cur) drawMap(T) })
  })
})()
