import { Component, lazy, type ReactNode, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Build } from './components/Build'
import { Contact } from './components/Contact'
import { LabChart, WafStream } from './components/Diagrams'
import { Feature } from './components/Feature'
import { Hero } from './components/Hero'
import { Nav } from './components/Nav'
import { breakSection, secureSection } from './content'
import { initAnimations, initSmoothScroll } from './lib/motion'
import { trackPage } from './lib/store'

// three.js is the heaviest part of the page; load it after the text has painted.
const Scene = lazy(() => import('./three/Scene'))

/** If WebGL is missing or the scene crashes, the page still works on its CSS backdrop. */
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
      <main>
        <Hero />
        <Feature
          id="break"
          index="01"
          word="Break"
          tone="danger"
          line={breakSection.line}
          project={breakSection.project}
        >
          <LabChart />
        </Feature>
        <Build />
        <Feature
          id="secure"
          index="03"
          word="Secure"
          tone="accent"
          line={secureSection.line}
          project={secureSection.project}
        >
          <WafStream />
        </Feature>
        <Contact />
      </main>
    </div>
  )
}
