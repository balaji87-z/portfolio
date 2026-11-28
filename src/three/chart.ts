import { results } from '../content'
import { GREEN, RED } from './journey'

const SANS = "'Geist Variable', system-ui, sans-serif"
const MONO = "'Geist Mono Variable', ui-monospace, monospace"

/** Draws the kortex-shield baseline as a bar chart, for the screen in the scene. */
export function drawResults(context: CanvasRenderingContext2D, width: number, height: number) {
  const pad = 96
  context.fillStyle = '#060a09'
  context.fillRect(0, 0, width, height)

  context.textBaseline = 'alphabetic'
  context.fillStyle = '#8d9891'
  context.font = `500 26px ${MONO}`
  context.fillText(`KORTEX-SHIELD  /  BASELINE ${results.version.toUpperCase()}`, pad, pad + 6)
  context.textAlign = 'right'
  context.fillText(results.setup.toUpperCase(), width - pad, pad + 6)
  context.textAlign = 'left'

  context.fillStyle = '#eef2ef'
  context.font = `500 76px ${SANS}`
  context.fillText(results.title, pad, pad + 118)

  const top = pad + 200
  const foot = height - pad - 78
  // The rows share the space between the title and the footnote, however many bars there are.
  const row = Math.min(170, (foot - top - 20) / results.bars.length)
  results.bars.forEach((bar, i) => {
    const y = top + i * row
    const share = bar.count / bar.of
    const color = bar.tone === 'danger' ? RED : GREEN

    context.fillStyle = '#c8d0cb'
    context.font = `400 34px ${SANS}`
    context.fillText(bar.label, pad, y)

    context.textAlign = 'right'
    context.fillStyle = '#eef2ef'
    context.font = `500 60px ${SANS}`
    context.fillText(`${(share * 100).toFixed(1)}%`, width - pad, y + 6)
    context.fillStyle = '#8d9891'
    context.font = `400 26px ${MONO}`
    context.fillText(`${bar.count.toLocaleString('en-US')} / ${bar.of.toLocaleString('en-US')}`, width - pad - 250, y)
    context.textAlign = 'left'

    const track = width - pad * 2
    context.fillStyle = 'rgba(255,255,255,0.08)'
    context.fillRect(pad, y + 34, track, 18)
    context.fillStyle = color
    context.shadowColor = color
    context.shadowBlur = 24
    context.fillRect(pad, y + 34, track * share, 18)
    context.shadowBlur = 0
  })

  context.fillStyle = 'rgba(255,255,255,0.12)'
  context.fillRect(pad, foot, width - pad * 2, 2)
  context.fillStyle = '#a9b4ad'
  context.font = `400 30px ${SANS}`
  context.fillText(results.note, pad, height - pad - 14)
}
