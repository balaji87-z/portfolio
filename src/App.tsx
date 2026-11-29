import { Component, lazy, type ReactNode, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { About } from './components/About'
import { Boot } from './components/Boot'
import { Build } from './components/Build'
import { Opening } from './components/Chapter'
import { Contact } from './components/Contact'
import { Cursor } from './components/Cursor'
import { LabChart, WafStream } from './components/Diagrams'
import { Feature } from './components/Feature'
import { Hero } from './components/Hero'
import { Hud } from './components/Hud'
import { Nav } from './components/Nav'
import { Proof } from './components/Proof'
import { Rail } from './components/Rail'
import { breakSection, buildSection, findingsLink, results, secureSection } from './content'
import { decodeIn } from './lib/decode'
import { initAnimations, initSmoothScroll } from './lib/motion'
import { session } from './lib/session'
import { cue, setMuted, startSound } from './lib/sound'
import { trackPage } from './lib/store'

// three.js is the heaviest part of the page; load it after the text has painted.
const Scene = lazy(() => import('./three/Scene'))

/** If WebGL is missing or the scene crashes, the page still works on its plain dark background. */
class SceneBoundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

export default function App() {
  const root = useRef<HTMLDivElement>(null)
  const [sceneReady, setSceneReady] = useState(false)
  const [sceneFailed, setSceneFailed] = useState(false)
  // 'boot' while the entrance is up, 'leaving' while it fades, 'in' once it is gone.
  const [phase, setPhase] = useState<'boot' | 'leaving' | 'in'>('boot')

  useEffect(() => trackPage(), [])

  // The page can't be scrolled from behind the entrance. Smooth scrolling and the hero's own
  // entrance start on the way in.
  const booting = phase === 'boot'
  useEffect(() => {
    document.documentElement.classList.toggle('locked', booting)
    if (booting) return
    const stopScroll = initSmoothScroll()
    const stopAnimations = initAnimations(root.current!)
    return () => {
      stopAnimations()
      stopScroll()
    }
  }, [booting])

  const enter = useCallback((withSound: boolean) => {
    session.entered = true
    window.portfolioVisits?.count('reach-enter')
    session.enteredAt = performance.now()
    setMuted(!withSound)
    startSound()
    cue('enter')
    decodeIn(document.querySelector('#top') ?? document)
    // The pointer is still where the button was; stop the cursor treating it as a link.
    delete document.documentElement.dataset.cursor
    setPhase('leaving')
    window.setTimeout(() => setPhase('in'), 1100)
  }, [])

  const project = (section: typeof breakSection | typeof secureSection) =>
    `${section.project.title} \u2014 ${section.project.kind}`

  return (
    <div ref={root}>
      <div
        aria-hidden
        className={`pointer-events-none fixed inset-0 -z-20 transition-opacity duration-[1600ms] ${
          sceneReady ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <SceneBoundary onFail={() => setSceneFailed(true)}>
          <Suspense fallback={null}>
            <Scene onReady={() => setSceneReady(true)} />
          </Suspense>
        </SceneBoundary>
      </div>
      <div aria-hidden className="backdrop pointer-events-none fixed inset-0 -z-10" />
      <div aria-hidden className="grain pointer-events-none fixed inset-0 z-50" />

      {phase !== 'in' && <Boot ready={sceneReady} failed={sceneFailed} onEnter={enter} />}
      <Hud />
      <Cursor />

      {/* Nothing behind the entrance can be reached until it is gone. */}
      <div inert={booting}>
        <Nav />
        <Rail />
      </div>
      <main inert={booting}>
        <Hero />

        <Opening id="break" index="01" word="Break" tone="danger" line={breakSection.line} subject={project(breakSection)} />
        <Feature chapter="break" tone="danger" project={breakSection.project} play="break">
          <LabChart />
        </Feature>
        <Proof
          chapter="break"
          tone="danger"
          project={breakSection.project.title}
          title={breakSection.proof.title}
          line={breakSection.proof.line}
          href={breakSection.project.href}
          linkLabel={breakSection.project.linkLabel}
        />

        <Opening id="build" index="02" word="Build" tone="warn" line={buildSection.line} subject={buildSection.subject} />
        <Build />

        <Opening id="secure" index="03" word="Secure" tone="accent" line={secureSection.line} subject={project(secureSection)} />
        <Feature chapter="secure" tone="accent" project={secureSection.project} play="secure">
          <WafStream />
        </Feature>
        <Proof
          chapter="secure"
          tone="accent"
          project={secureSection.project.title}
          title={results.title}
          line={results.line}
          href={secureSection.project.href}
          linkLabel={secureSection.project.linkLabel}
          more={findingsLink}
        >
          <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
            {results.bars.map((bar) => (
              <div key={bar.label} className="flex items-baseline justify-between gap-4">
                <dt className="text-paper/70">{bar.label}</dt>
                <dd className="font-mono text-xs whitespace-nowrap text-paper">
                  {bar.count.toLocaleString('en-US')} / {bar.of.toLocaleString('en-US')}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs leading-relaxed text-mute">
            {results.setup}. {results.note}
          </p>
        </Proof>

        <About />
        <Contact />
      </main>
    </div>
  )
}
