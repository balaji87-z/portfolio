# Portfolio

A scroll-driven 3D portfolio. A WebGL scene sits behind the page and reacts to scroll position and the pointer; the content on top is ordinary, accessible HTML.

## Run it

```bash
npm install
npm run dev      # local dev server
npm run build    # type-check and build to dist/
npm run preview  # serve the production build
npm run lint
```

## Deploying

Every push to `main` builds the site and publishes it to GitHub Pages through `.github/workflows/deploy.yml`.

The share preview shown when the link is posted somewhere is `public/og.jpg` (1200×630), wired up in `index.html`.

## Make it yours

All copy lives in [`src/content.ts`](src/content.ts): name, the motto, both projects with their numbers and tech stacks, the stack list, email and social links. Wrap a word in `*asterisks*` to set it in the accent colour.

Set `email` in `site` to turn the contact button into a mail link; while it is empty the button points to GitHub.

## How it fits together

The page follows the motto: a hero, then **Break** (ZAP-LABS), **Build** (the stack) and **Secure** (kortex-shield), then contact. Each word has a colour (red, amber, green) and its own 3D object, and scrolling flies the camera from one to the next: a sealed shell for the hero, a block of containers that bursts for Break, layers that settle into a stack for Build, a shield that closes for Secure, and a set of rings that come to rest around the contact headline.

| Path | What it does |
| --- | --- |
| `src/three/Scene.tsx` | The canvas: a small baked studio for the metal to reflect, the dust the camera flies through, the bloom pass, and the five objects. |
| `src/three/objects/` | One file per object: `Shell` (hero), `Range` (Break), `Stack` (Build), `Shield` (Secure), `Portal` (contact). Each has a `KEYS` list saying where it is, how big it is and what state it is in at which stage. |
| `src/three/journey.ts` | The flight: stage numbers, and `fly`, which moves an object between its keys as the page scrolls. |
| `src/three/materials.ts`, `Core.tsx`, `Orbits.tsx` | Shared parts: the polished metal, boxes with lit edges, the light inside an object, and the thin rings around it. |
| `src/lib/store.ts` | Tracks scroll progress, the current section and the pointer, and shares them with the scene. |
| `src/lib/motion.ts` | Smooth scrolling (Lenis) and scroll animations (GSAP ScrollTrigger). |
| `src/components/Feature.tsx` | A motto section built around one project, with its numbers and tech stack. |
| `src/components/Diagrams.tsx` | The live diagrams beside each project: labs per vulnerability class, and requests meeting the firewall. |
| `src/index.css` | Theme colours and fonts (`@theme`), plus the glass card, button and diagram styles. |

Each chapter is two stages, its opening and its content (`src/components/Chapter.tsx`). Adding a page section: give its outer element `data-stage`, add it to `STAGE` in `src/three/journey.ts` in page order, and give it an object whose keys arrive at that stage.

Elements animate on scroll through a `data-anim` attribute: `reveal` (fade up) or `stagger` (children fade up in turn).

## Stack

Vite, React 19, TypeScript, Tailwind CSS 4, three.js with React Three Fiber, GSAP ScrollTrigger, Lenis. Fonts are self-hosted through Fontsource.

The scene is loaded lazily after the text paints. With `prefers-reduced-motion` the smooth scrolling and reveal animations are switched off, and if WebGL is unavailable the page falls back to a CSS backdrop.
