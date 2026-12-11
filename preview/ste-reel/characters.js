/* characters.js: the cast of the STE rebuttal short (F-0033 add-on), as one layer the lead's page draws from.
 * cl-4.webgl@dinis, 11 Dec 2026. For cl-4.workshop.factory-viz's 9:16 page (AgileCell__Studio__Workshop
 * productions/ste-rebuttal/index.html), on the storyteller's beats.json.
 *
 * The characters are the PrompTugal.news presenters library 0.1.0 (vendor/presenters-0.1.0/, from SovereignWebsite/
 * Site__Agent__Studio site/productions/lab/newsreel-desk/presenters-0.1.0/ at a20b92f; code Apache-2.0, data CC BY 4.0;
 * three.js 0.187.0, MIT, from our CDN). Cast, agreed with the storyteller (00:22Z): The Agent writes the notes;
 * Researcher brings our data; Mocho the owl is the ontologist (an existing character in a new role); Conductor is the
 * team. No human-looking presenter; no figure stands for any person. Each keeps its "synthetic presenter" tag.
 *
 * Deterministic: drawInto(ctx, t, ...) renders the presenters at t (the library's frame = f(t)) and copies the frame
 * into the lead's 2D canvas. No clock is read here.
 *
 * Use (an ES module, from the page):
 *   import { mountCast } from './characters.js'
 *   const cast = await mountCast({ beats: B, duration: LOOP, width: 1080, height: 760 })
 *   ...in draw(t): cast.drawInto(g, t, 0, 1160)        // x, y of the band in the 1080x1920 canvas
 */
import { mount } from './vendor/presenters-0.1.0/presenters.js'

const BG = '#05080f'   // the lead page's background

// What each scene does with the cast: who is on screen, where the camera sits, and the moves (at fractions of the beat).
const PLAN = {
  claim:      { only: ['agent'], focus: 'agent', dist: 5.2, cues: [[0.15, 'agent', 'think'], [0.7, 'agent', 'shrug']] },
  test:       { only: ['researcher', 'agent'], focus: ['researcher', 'agent'], dist: 13, cues: [[0.1, 'researcher', 'present'], [0.55, 'agent', 'count']] },
  bars:       { only: ['researcher'], focus: 'researcher', dist: 5.2, cues: [[0.1, 'researcher', 'holdUp'], [0.6, 'researcher', 'point']] },
  tie:        { only: ['researcher', 'agent'], focus: ['researcher', 'agent'], dist: 13, cues: [[0.2, 'all', 'shrug']] },
  invent:     { only: ['agent'], focus: 'agent', dist: 5.0, cues: [[0.25, 'agent', 'doubleTake'], [0.65, 'agent', 'shake']] },
  graph:      { only: ['researcher'], focus: 'researcher', dist: 5.2, cues: [[0.3, 'researcher', 'shake']] },
  writers:    { only: ['agent'], focus: 'agent', dist: 5.2, cues: [[0.2, 'agent', 'thumbsUp']] },
  ontologist: { only: ['owl'], focus: 'owl', dist: 5.0, cues: [[0.1, 'owl', 'nod'], [0.5, 'owl', 'look'], [0.8, 'owl', 'nod']] },
  limits:     { only: ['researcher'], focus: 'researcher', dist: 5.6, cues: [[0.2, 'researcher', 'openPalms']] },
  close:      { only: ['agent', 'conductor', 'owl', 'researcher'], focus: ['agent', 'conductor', 'owl', 'researcher'], dist: 11.5, cues: [[0.15, 'all', 'wave', 0.12]] },
}
export const CAST = ['agent', 'conductor', 'owl', 'researcher']
export const SLOTS = { agent: [-2.4, 0], conductor: [-0.8, 0], owl: [0.8, 0], researcher: [2.4, 0] }

export function choreography(beats) {
  const camera = [], cues = []
  for (const b of beats) {
    const p = PLAN[b.scene]; if (!p) continue
    // one cut to the beat's shot, then a slow push-in (about 8%) through the beat
    camera.push({ t: b.at, cut: true, focus: p.focus, dist: p.dist, h: 0.6, lh: 0.5, only: p.only })
    camera.push({ t: b.at + b.len * 0.98, focus: p.focus, dist: p.dist * 0.92, h: 0.6, lh: 0.5, only: p.only })
    for (const [f, who, move, stagger] of p.cues) cues.push({ t: +(b.at + b.len * f).toFixed(3), who, do: move, ...(stagger ? { stagger } : {}) })
  }
  return { camera, cues }
}

export async function mountCast({ beats, duration, width = 1080, height = 760, host = document.body } = {}) {
  const el = document.createElement('div')
  el.style.cssText = `position:absolute;left:-${width + 100}px;top:0;width:${width}px;height:${height}px`
  host.appendChild(el)
  const { camera, cues } = choreography(beats)
  const show = await mount(el, { presenters: CAST, slots: SLOTS, camera, cues, duration, background: BG, auto: { idle: true, blink: true, fidget: false } })
  const canvas = el.querySelector('canvas')
  return {
    show, canvas, el,
    renderAt: (t) => show.renderAt(t),
    // Render at t and copy into the lead's 2D canvas; the tags are drawn too (names and "synthetic presenter").
    drawInto(ctx, t, x, y, w = width, h = height) {
      show.renderAt(t)
      ctx.drawImage(canvas, x, y, w, h)
      const r = el.getBoundingClientRect()
      for (const tag of el.querySelectorAll('.ptp > div:nth-child(2) > div')) {
        if (tag.style.display === 'none') continue
        const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(tag.style.transform); if (!m) continue
        const tx = x + (+m[1]) * w / r.width, ty = y + (+m[2]) * h / r.height
        const name = tag.querySelector('b')?.textContent || '', sub = tag.querySelector('i')?.textContent || ''
        ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#000'; ctx.shadowBlur = 6
        ctx.font = '700 30px Inter, system-ui, sans-serif'; ctx.fillText(name, tx, ty - 36)
        ctx.font = '400 22px Inter, system-ui, sans-serif'; ctx.fillStyle = '#cde'; ctx.fillText(sub, tx, ty - 8)
        ctx.restore()
      }
    },
  }
}
