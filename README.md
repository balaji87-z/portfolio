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

All copy lives in [`src/content.ts`](src/content.ts): name, hero lines, about text, projects, stack, experience, email and social links. Wrap a word in `*asterisks*` to set it in the italic accent face.

To use a real screenshot for a project, put the image in `public/work/` and set `image: '/work/your-file.jpg'` on that project.

Set `email` in `site` to turn the contact button into a mail link; while it is empty the button points to GitHub.

## How it fits together

| Path | What it does |
| --- | --- |
| `src/three/Scene.tsx` | The 3D scene: the blob, floating shapes, dust and lighting. `POSES` has one entry per page section and sets where the blob sits, its size, colour and how much it distorts. |
| `src/lib/store.ts` | Tracks scroll progress, the current section and the pointer, and shares them with the scene. |
| `src/lib/motion.ts` | Smooth scrolling (Lenis) and scroll animations (GSAP ScrollTrigger). |
| `src/components/` | One component per page section. |
| `src/index.css` | Theme colours and fonts (`@theme`), plus the glass, tilt and cover styles. |

Adding a page section: give its outer element `data-stage` and add a matching entry to `POSES`.

Elements animate on scroll through a `data-anim` attribute: `reveal` (fade up), `stagger` (children fade up in turn), `words` (text brightens word by word as you scroll).

## Stack

Vite, React 19, TypeScript, Tailwind CSS 4, three.js with React Three Fiber and drei, GSAP ScrollTrigger, Lenis. Fonts are self-hosted through Fontsource.

The scene is loaded lazily after the text paints. With `prefers-reduced-motion` the smooth scrolling and reveal animations are switched off, and if WebGL is unavailable the page falls back to a CSS backdrop.
