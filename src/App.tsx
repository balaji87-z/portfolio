import { Component, lazy, type ReactNode, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Build } from './components/Build'
import { Opening } from './components/Chapter'
import { Contact } from './components/Contact'
import { LabChart, WafStream } from './components/Diagrams'
import { Feature } from './components/Feature'
import { Hero } from './components/Hero'
import { Nav } from './components/Nav'
import { Rail } from './components/Rail'
import { breakSection, buildSection, secureSection } from './content'
import { initAnimations, initSmoothScroll } from './lib/motion'
import { trackPage } from './lib/store'

// three.js is the heaviest part of the page; load it after the text has painted.
const Scene = lazy(() => import('./three/Scene'))

/** If WebGL is missing or the scene crashes, the page still works on its plain dark background. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

export default function App() {
  const root = useRef<HTMLDivElement>(null)
  const [sceneReady, setSceneReady] = useState(false)

  useLayoutEffect(() => initAnimations(root.current!), [])

  useEffect(() => {
    const stopScroll = initSmoothScroll()
    const stopTracking = trackPage()
    return () => {
      stopTracking()
      stopScroll()
    }
  }, [])

  return (
    <div ref={root}>
      <div
        aria-hidden
        className={`pointer-events-none fixed inset-0 -z-20 transition-opacity duration-[1600ms] ${
          sceneReady ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <SceneBoundary>
          <Suspense fallback={null}>
            <Scene onReady={() => setSceneReady(true)} />
          </Suspense>
        </SceneBoundary>
      </div>
      <div aria-hidden className="backdrop pointer-events-none fixed inset-0 -z-10" />
      <div aria-hidden className="grain pointer-events-none fixed inset-0 z-50" />

      <Nav />
      <Rail />
      <main>
        <Hero />

        <Opening
          id="break"
          index="01"
          word="Break"
          tone="danger"
          line={breakSection.line}
          subject={`${breakSection.project.title} \u2014 ${breakSection.project.kind}`}
        />
        <Feature chapter="break" tone="danger" project={breakSection.project}>
          <LabChart />
        </Feature>

        <Opening
          id="build"
          index="02"
          word="Build"
          tone="warn"
          line={buildSection.line}
          subject={buildSection.subject}
        />
        <Build />

        <Opening
          id="secure"
          index="03"
          word="Secure"
          tone="accent"
          line={secureSection.line}
          subject={`${secureSection.project.title} \u2014 ${secureSection.project.kind}`}
        />
        <Feature chapter="secure" tone="accent" project={secureSection.project}>
          <WafStream />
        </Feature>

        <Contact />
      </main>
    </div>
  )
}
