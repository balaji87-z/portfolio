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

The page follows the motto: a hero, then **Break** (ZAP-LABS), **Build** (the stack) and **Secure** (kortex-shield), then contact. Each word has a colour (red, amber, green) that the light inside the 3D shell takes on as it shatters, reassembles and seals.

| Path | What it does |
| --- | --- |
| `src/three/Scene.tsx` | The 3D scene: a shell of separate polished-metal panels around a glowing core, lit by a small baked studio and rendered through a bloom pass. Panels lift under the cursor. `POSES` has one entry per stage and sets where the shell sits, its size, the colour of its inner light and how shattered it is. |
| `src/lib/store.ts` | Tracks scroll progress, the current section and the pointer, and shares them with the scene. |
| `src/lib/motion.ts` | Smooth scrolling (Lenis) and scroll animations (GSAP ScrollTrigger). |
| `src/components/Feature.tsx` | A motto section built around one project, with its numbers and tech stack. |
| `src/components/Diagrams.tsx` | The live diagrams beside each project: labs per vulnerability class, and requests meeting the firewall. |
| `src/index.css` | Theme colours and fonts (`@theme`), plus the glass card, button and diagram styles. |

Each chapter is two stages, its opening and its content (`src/components/Chapter.tsx`). Adding a page section: give its outer element `data-stage` and add a matching entry to `POSES`, in page order.

Elements animate on scroll through a `data-anim` attribute: `reveal` (fade up) or `stagger` (children fade up in turn).

## Stack

Vite, React 19, TypeScript, Tailwind CSS 4, three.js with React Three Fiber, GSAP ScrollTrigger, Lenis. Fonts are self-hosted through Fontsource.

The scene is loaded lazily after the text paints. With `prefers-reduced-motion` the smooth scrolling and reveal animations are switched off, and if WebGL is unavailable the page falls back to a CSS backdrop.
