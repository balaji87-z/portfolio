import { useEffect, useRef, useSyncExternalStore } from 'react'
import { play, snapshot, spin, watch } from '../lib/session'

const ACTIONS = { capture: 'Capture', fire: 'Fire', '': '' } as const

/**
 * Replaces the mouse pointer with a ring that trails it, grows over anything that can be
 * pressed, and carries a note about whatever in the scene it is over. Mouse only.
 */
export function Cursor() {
  const ring = useRef<HTMLDivElement>(null)
  const dot = useRef<HTMLDivElement>(null)
  const note = useRef<HTMLDivElement>(null)
  useSyncExternalStore(watch, snapshot)
  const { hover, action } = play

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const root = document.documentElement
    const at = { x: -100, y: -100 }
    const trail = { x: -100, y: -100 }
    let frame = 0

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      at.x = e.clientX
      at.y = e.clientY
      root.classList.add('cursor-on')
      const over = (e.target as Element).closest?.('a, button')
      root.dataset.cursor = over ? 'link' : spin.dragging ? 'drag' : ''
    }
    const leave = () => root.classList.remove('cursor-on')

    const tick = () => {
      trail.x += (at.x - trail.x) * 0.2
      trail.y += (at.y - trail.y) * 0.2
      if (dot.current) dot.current.style.transform = `translate(${at.x}px, ${at.y}px)`
      if (ring.current) ring.current.style.transform = `translate(${trail.x}px, ${trail.y}px)`
      if (note.current) note.current.style.transform = `translate(${trail.x + 22}px, ${trail.y + 18}px)`
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    window.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', leave)
      root.classList.remove('cursor-on')
      delete root.dataset.cursor
    }
  }, [])

  return (
    <div aria-hidden className="cursor pointer-events-none fixed inset-0 z-[65]">
      <div ref={dot} className="cursor-dot" />
      <div ref={ring} className={`cursor-ring ${action ? 'cursor-aim' : ''}`} />
      <div ref={note} className="cursor-note">
        {hover ? (
          <div className="cursor-card">
            <p className="font-mono text-[10px] tracking-[0.14em] text-mute uppercase">{hover.lines[0]}</p>
            <p className="mt-1 text-sm font-medium">{hover.title}</p>
            <p className="mt-0.5 text-xs text-paper/70">{hover.lines[1]}</p>
          </div>
        ) : (
          action && <p className="font-mono text-[10px] tracking-[0.18em] text-paper/80 uppercase">{ACTIONS[action]}</p>
        )}
      </div>
    </div>
  )
}
