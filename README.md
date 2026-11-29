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

The résumé button opens `public/Kavin-Harish-Resume.pdf`. `Kavinharish_resume.docx` at the top of the repository is its editable source: after changing it, export a PDF from Word over the one in `public/`.

## The plain pages

Not everyone has time for a fly-through, and a search engine can't take one. So the site also has four ordinary pages that need no script to be read:

| Page | What it is |
| --- | --- |
| `summary/` | Who, both projects, internships, education, certificates and contact, on one page. Linked from the entrance screen. |
| `writeups/zap-labs/`, `writeups/kortex-shield/` | How each project is built and how it is checked. Linked from each project card. |
| `findings/` | What measuring kortex-shield turned up, each with its count, cause and evidence file. Linked from the kortex-shield proof stop, its write-up and the summary. |

Their text is in [`src/content.ts`](src/content.ts), [`src/writeups.ts`](src/writeups.ts) and [`src/findings.ts`](src/findings.ts); [`src/pages/`](src/pages) turns it into HTML, and the plugin in `vite.config.ts` writes the files, along with `sitemap.xml`, at build time. The same plugin gives the front page a short text version for readers that run no script, and structured data for search engines.

Set `email` in `site` to turn the contact button into a mail link; while it is empty the button points to GitHub.

## How it fits together

The whole page is one 3D world and one story: a break-in. You fly up a valley to a fortress, the first project blows a hole in its wall, you cross the hall of machines inside, pass the gate, and end in the vault. Scrolling moves the camera; the page itself has no content that scrolls. What it says is fixed over the scene and is written out while the camera rests at a stop.

| Stop | What is there | What you can do |
| --- | --- | --- |
| Hero | A sealed shell of panels, outside the wall | Drag to turn it |
| **Break** (ZAP-LABS) | A block of twenty cubes in a glass case, one cube per lab. The glass shatters, the block bursts and takes the wall with it | Point at a cube to see which lab it is, click to capture its flag |
| Proof | A screen showing pages from ZAP-LABS itself | |
| **Build** (the stack) | Four layers that settle into a stack as a glass case closes round them | Drag to turn it |
| **Secure** (kortex-shield) | A shield that closes into a gate. Requests stream through it: ordinary ones pass on to the vault, attacks stop | Click to fire an attack at it; the blocked and passed counts are live |
| Proof | A screen with the measured baseline from the kortex-shield repository | |
| About, Contact | Through the vault door: rings that come to rest around the headline | |

Every object gathers out of particles as the camera approaches. In flight there are speed streaks, the camera banks into turns and the wind rises; on arrival the background drops out of focus.

| Path | What it does |
| --- | --- |
| `src/three/journey.ts` | The flight: where everything stands (`SITES`, `SCREENS`, `FORT`) and one camera position per stop (`SHOTS`). |
| `src/three/world/` | The world: `terrain.ts` and `Landscape.tsx` (valley, sky, snow), `Fortress.tsx` and `arch.ts` (wall, hall, racks, vault), `Rig.tsx` (camera), `Streaks.tsx`, `CursorLight.tsx`, `Site.tsx` (plinth and beacon under an object). |
| `src/three/objects/` | One file per object: `Shell`, `Range` (Break), `Stack` (Build), `Shield` (Secure), `Portal` (vault). |
| `src/three/materials.ts` | The polished metal, its lit edges, and `Detail`: what is machined into the faces of a box (seams, vents, ports, lab numbers), drawn in the shader. |
| `src/three/parts/` | Shared parts: `GlassCase`, `Swarm` (the particles an object gathers from), `Screen` (the proof screens). |
| `src/three/Effects.tsx`, `focus.ts` | Bloom, depth of field, and the governor that lowers quality when the frame rate drops. |
| `src/lib/quality.ts` | The three quality tiers. Force one with `?quality=low`, `medium` or `high`; add `?fps` to see the frame rate. |
| `src/lib/session.ts` | What the visitor has done: entered, captured labs, the gate's counts. |
| `src/lib/sound.ts` | All sound, made from oscillators and noise, so there are no audio files. |
| `src/lib/store.ts` | Scroll position and pointer, shared with the scene; fades each stop's copy in and out; turns clicks and drags on the scene into actions. |
| `src/components/` | The copy for each stop (`Slide.tsx` is one stop), plus the entrance (`Boot`), readouts (`Hud`), pointer (`Cursor`) and score (`Status`). |
| `src/index.css` | Theme colours and fonts (`@theme`), plus the glass card, button and diagram styles. |

Adding a stop: add a `Slide` to the page, and a matching entry to `SHOTS` and `STAGE` in `src/three/journey.ts`, in page order. Every stop has to fit on one screen, because nothing on it scrolls.

The numbers on the kortex-shield screen (`results` in `src/content.ts`) are counts from that repository's `docs/baseline-*.md` (now `baseline-v2.3.md`); update them there, and the figures quoted in `src/writeups.ts` and `src/findings.ts`, when the baseline changes. To add a résumé button, set `about.resume` to its path or link. The ZAP-LABS pictures are in `public/proof/`.

## Counting visits

[`public/visits.js`](public/visits.js) counts visits with no cookies and no storage: each thing counted is one request that adds 1 to a named counter at [Abacus](https://abacus.jasoncameron.dev), a free counting service. It counts arrivals from outside the site (in total, per day, and by where they came from: LinkedIn, GitHub, a search engine, direct, other), each page opened, how far into the fly-through a visitor gets, and clicks on the résumé, email, LinkedIn and GitHub links. A browser that sends Do Not Track or Global Privacy Control is not counted, nor is an automated browser or a local preview. If the service is down, nothing on the site changes.

The numbers are on `visits/`, a page nothing links to and search engines are asked to skip. It is not secret: anyone who knows a counter's name can read it. Counters are named in `visits.js` and listed in [`public/visits-board.js`](public/visits-board.js); a new one has to be added to both.

## The ZAP-LABS recording

`public/proof/zap-walkthrough.mp4` (with a `.webm` copy for browsers without H.264) plays on the screen at the ZAP-LABS proof stop and in its write-up. It is a real-time recording of the range run locally: a lab container is launched, broken with SQL injection and gives up its flag. The sign-in step was stood in for, since the local run has no accounts.

## Stack

Vite, React 19, TypeScript, Tailwind CSS 4, three.js with React Three Fiber, GSAP, Lenis. Fonts are self-hosted through Fontsource.

The scene is loaded lazily after the text paints. With `prefers-reduced-motion` the smooth scrolling and reveal animations are switched off, and if WebGL is unavailable the copy still appears stop by stop on a plain dark background.
