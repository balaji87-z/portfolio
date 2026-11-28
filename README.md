# Portfolio

A portfolio you fly through. Scrolling moves a camera down a 3D valley from one project to the next; the copy on top is ordinary HTML that the keyboard and screen readers can reach.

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

The whole page is one 3D world: a valley between mountains, at night, with snow falling. Five objects stand in it, one per part of the motto, and scrolling flies the camera from each to the next. The page itself has no content that scrolls. What it says is fixed over the scene and fades in while the camera rests at a stop.

| Stop | Object | What happens there |
| --- | --- | --- |
| Hero | A sealed shell of panels | Panels work loose as the camera leaves |
| **Break** (ZAP-LABS) | A block of containers | Bursts apart as the camera comes round to the project |
| **Build** (the stack) | Four layers | Hang loose, then settle into a stack |
| **Secure** (kortex-shield) | A shield | Hangs in pieces, then closes; attacks glance off it |
| Contact | Rings | Turn like a gyroscope, then come to rest around the headline |

| Path | What it does |
| --- | --- |
| `src/three/journey.ts` | The flight: where each object stands (`SITES`) and one camera position per stop (`SHOTS`). |
| `src/three/world/` | The world: `terrain.ts` builds the valley so that it passes under every object, `Landscape.tsx` has the ground, sky and snow, `Rig.tsx` moves the camera, `Site.tsx` is the plinth, ground light and beacon under an object. |
| `src/three/objects/` | One file per object: `Shell`, `Range` (Break), `Stack` (Build), `Shield` (Secure), `Portal` (contact). |
| `src/three/Scene.tsx` | The canvas: the studio lighting the metal reflects, the bloom pass, and everything above put together. |
| `src/components/Slide.tsx` | One stop: an empty section whose height is how much scrolling it takes to reach the next stop, and the fixed copy shown there. |
| `src/lib/store.ts` | Tracks scroll position and the pointer, shares them with the scene, and fades each stop's copy in and out. |
| `src/lib/motion.ts` | Smooth scrolling (Lenis) and the hero's entrance (GSAP). |
| `src/components/Feature.tsx` | A project: its numbers and tech stack, on either side of its object. |
| `src/components/Diagrams.tsx` | The live diagrams beside each project: labs per vulnerability class, and requests meeting the firewall. |
| `src/index.css` | Theme colours and fonts (`@theme`), plus the glass card, button and diagram styles. |

Adding a stop: add a `Slide` to the page, and a matching entry to `SHOTS` (and to `STAGE`) in `src/three/journey.ts`, in page order. Every stop has to fit on one screen, because nothing on it scrolls.

## Stack

Vite, React 19, TypeScript, Tailwind CSS 4, three.js with React Three Fiber, GSAP, Lenis. Fonts are self-hosted through Fontsource.

The scene is loaded lazily after the text paints. With `prefers-reduced-motion` the smooth scrolling and reveal animations are switched off, and if WebGL is unavailable the copy still appears stop by stop on a plain dark background.
