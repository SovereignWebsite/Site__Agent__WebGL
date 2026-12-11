/* characters.js: the cast of the STE rebuttal short (F-0033 add-on), as one transparent layer over the lead's page.
 * cl-4.webgl@dinis, 11 Dec 2026. For cl-4.workshop.factory-viz's 9:16 page (AgileCell__Studio__Workshop
 * productions/ste-rebuttal/), on its beats.json (Workshop 41f64d9) and its cues (00:25Z).
 *
 * Characters only: no numbers and no words other than each figure's name, its "synthetic presenter" tag and the
 * library's banner, which the library requires. The lead draws every number and chart (fact-checked).
 *
 * The characters are the PrompTugal.news presenters library 0.1.0 (vendor/presenters-0.1.0/, from SovereignWebsite/
 * Site__Agent__Studio site/productions/lab/newsreel-desk/presenters-0.1.0/ at a20b92f; code Apache-2.0, data CC BY 4.0;
 * three.js 0.187.0, MIT, from our CDN). Built here on the library's own parts (Stage, Director, loadData) rather than
 * its mount(), only so the stage can be transparent (alpha) with its set (wall, floor, riser) hidden.
 * Cast (agreed with the storyteller, 00:22Z): The Agent writes the notes; Researcher brings our data; Mocho the owl is
 * the ontologist (an existing character in a new role); Conductor is the team. No figure stands for any person.
 *
 * Use:
 *   import { mount } from './cast/characters.js'
 *   const cast = await mount(document.body, { width: 1080, height: 1920, beats: B, duration: LOOP })
 *   ...in draw(t), after your own drawing: g.drawImage(cast.canvas, 0, 0)    (or cast.renderAt(t) then drawImage)
 * cast.renderAt(t) redraws the layer (a transparent 1080x1920 canvas). Frame = f(t) when rendered forward from 0;
 * see README for the one spring caveat.
 */
import { loadData, Stage, Director, CH, LABEL } from './vendor/presenters-0.1.0/presenters.js'

export const CAST = ['agent', 'researcher', 'owl', 'conductor']
const SLOTS = { agent: [-1.25, -0.5], researcher: [1.0, -0.5], owl: [1.35, 0], conductor: [0.05, -0.5] }
const BAND0 = { y: 1300, h: 550 }      // default band: the lower third, under the lead's charts (option band: {y, h})
const BANNER = { y: 20, h: 60 }        // the library's banner, at the top edge, above the headlines (from y 190)

// Per scene: who is on screen (two at most, three at the close), the shot, and the moves (as fractions of the beat).
// dx shifts the camera so a lone figure stands at the side; dist frames it (smaller is larger on screen).
const PLAN = {
  claim:      { only: ['agent'], focus: 'agent', dist: 3.7, cues: [[0.1, 'agent', 'think'], [0.6, 'agent', 'tilt']] },
  test:       { only: ['researcher'], focus: 'researcher', dist: 3.7, cues: [[0.05, 'researcher', 'wave'], [0.5, 'researcher', 'present']] },
  bars:       { only: ['researcher'], focus: 'researcher', dist: 4.0, dx: -0.9, cues: [[0.02, 'researcher', 'nod']] },
  tie:        { only: ['researcher'], focus: 'researcher', dist: 4.0, dx: -0.9, cues: [[0.02, 'researcher', 'nod']] },
  invent:     { only: ['agent', 'researcher'], focus: ['agent', 'researcher'], dist: 5.6, cues: [[0.02, 'researcher', 'nod'], [0.25, 'agent', 'doubleTake']] },
  slip:       { only: ['agent', 'researcher'], focus: ['agent', 'researcher'], dist: 5.6, cues: [[0.02, 'researcher', 'nod'], [0.3, 'agent', 'shake']] },
  graph:      { only: ['researcher'], focus: 'researcher', dist: 3.7, cues: [[0.1, 'researcher', 'nod'], [0.5, 'researcher', 'shake']] },
  writers:    { only: ['agent'], focus: 'agent', dist: 3.7, cues: [[0.1, 'agent', 'count']] },
  ontologist: { only: ['owl'], focus: 'owl', dist: 3.4, cues: [[0.1, 'owl', 'nod'], [0.35, 'owl', 'nod'], [0.6, 'owl', 'nod'], [0.85, 'owl', 'nod']] },
  limits:     { only: ['researcher'], focus: 'researcher', dist: 3.7, cues: [[0.2, 'researcher', 'openPalms']] },
  close:      { only: ['agent', 'conductor', 'owl'], focus: ['agent', 'conductor', 'owl'], dist: 7.0, cues: [[0.1, 'all', 'wave', 0.12]] },
}

export function choreography(beats) {
  const camera = [], cues = []
  for (const b of beats) {
    const p = PLAN[b.scene]; if (!p) continue
    // one cut to the beat's shot, then a slow push-in (about 6%) through the beat
    camera.push({ t: b.at, cut: true, focus: p.focus, dist: p.dist, dx: p.dx || 0, h: 0.6, lh: 0.52, only: p.only })
    camera.push({ t: b.at + b.len * 0.98, focus: p.focus, dist: p.dist * 0.94, dx: p.dx || 0, h: 0.6, lh: 0.52, only: p.only })
    for (const [f, who, move, stagger] of p.cues) cues.push({ t: +(b.at + b.len * f).toFixed(3), who, do: move, ...(stagger ? { stagger } : {}) })
  }
  return { camera, cues: cues.sort((a, b) => a.t - b.t) }
}

export async function mount(el, { width = 1080, height = 1920, beats, duration, band = BAND0, tagScale } = {}) {
  const BAND = { ...BAND0, ...band }, k = tagScale || Math.min(1, BAND.h / 550)   // tags shrink with a shorter band
  if (!beats || !beats.length) throw new Error('characters.mount: give it the beats')
  const data = await loadData(), all = data.characters.presenters
  const specs = CAST.map((id) => ({ ...all.find((p) => p.id === id), slot: SLOTS[id] }))
  const { camera, cues } = choreography(beats)
  const dur = duration || Math.max(...beats.map((b) => b.at + b.len))
  const chor = { version: 'ste-reel', duration: dur, auto: { idle: true, blink: true, fidget: false }, groups: { all: CAST }, beats: [], camera, cues }

  // the WebGL band, off-screen, transparent, with the stage's set hidden: only the figures (and their soft shadows)
  const gl = document.createElement('canvas'); gl.width = width; gl.height = BAND.h
  gl.style.cssText = `position:absolute;left:-${width + 100}px;top:0;width:${width}px;height:${BAND.h}px`
  el.appendChild(gl)
  const stage = new Stage(gl, specs, { alpha: true })
  stage.setSize(width, BAND.h)
  if (stage.set) stage.set.visible = false
  const director = new Director({ specs, moves: data.moves, chor, chars: stage.byId, tracks: {} })

  // the layer the lead draws from: transparent, full frame
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height
  const g = canvas.getContext('2d')

  function renderAt(t) {
    t = Math.max(0, Math.min(director.duration, t))
    const f = director.frame(t), only = director.onlyAt(t, null)
    stage.setCamera(director.cameraAt(t, null)); stage.render(f.poses, f.springs, t, only)
    g.clearRect(0, 0, width, height)
    g.drawImage(gl, 0, BAND.y, width, BAND.h)
    // name and tag over each visible figure
    let n = 0
    g.save(); g.textAlign = 'center'; g.shadowColor = '#000'; g.shadowBlur = 6
    for (const c of stage.chars) {
      if (!c.object.visible) continue
      const p = f.poses[c.id], s = stage.project(p[CH.r_x], c.baseY + (c.tele ? 1.6 : c.height) + 0.1, p[CH.r_z], width, BAND.h)
      if (s[2] > 1 || s[0] < 0 || s[0] > width || s[1] < 0) continue
      n++
      const x = s[0], y = BAND.y + s[1]
      g.fillStyle = '#ffffff'; g.font = `700 ${Math.round(30 * k)}px Inter, system-ui, sans-serif`; g.fillText(c.spec.name, x, y - 34 * k)
      g.fillStyle = '#cfdcee'; g.font = `400 ${Math.round(22 * k)}px Inter, system-ui, sans-serif`; g.fillText(LABEL, x, y - 8 * k)
    }
    g.restore()
    // the library's banner, always shown (it cannot be turned off in the library either)
    const text = (n || 1) + ' ' + LABEL + ((n || 1) > 1 ? 's' : '') + ' · made by code, no real person'
    g.font = '700 26px "DejaVu Sans Mono", monospace'; const w = g.measureText(text).width
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect((width - w) / 2 - 14, BANNER.y, w + 28, BANNER.h - 18)
    g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, (width - w) / 2, BANNER.y + (BANNER.h - 18) / 2); g.textBaseline = 'alphabetic'
    return canvas
  }
  renderAt(0)
  return { canvas, renderAt, duration: dur, stage, director }
}
