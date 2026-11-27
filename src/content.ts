// Everything the site says lives here. Replace the sample text with your own.
// Wrap a word in *asterisks* to set it in the italic serif accent face.

export const site = {
  name: 'Your Name',
  initials: 'YN',
  role: 'Full-stack developer',
  location: 'Remote · Worldwide',
  email: 'hello@yourdomain.com',
  available: true,
  socials: [
    { label: 'GitHub', href: 'https://github.com/' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/' },
    { label: 'X', href: 'https://x.com/' },
    { label: 'Resume', href: '#' },
  ],
}

export const hero = {
  eyebrow: 'Portfolio — 2026',
  lines: ['Interfaces with', '*depth*, motion', 'and real craft.'],
  intro:
    'I design and build fast, tactile web products — from the 3D on the surface to the systems underneath.',
}

export const about = {
  statement:
    'I care about the last ten percent: the easing curve, the 60fps scroll, the empty state nobody asked for. For the past few years I have shipped products end to end — interface, API and infrastructure — for teams that want their work to feel as good as it functions.',
  stats: [
    { value: '5+', label: 'Years building for the web' },
    { value: '30+', label: 'Projects shipped' },
    { value: '12', label: 'Open-source contributions' },
    { value: '99', label: 'Average Lighthouse score' },
  ],
}

export type Project = {
  title: string
  year: string
  kind: string
  summary: string
  tags: string[]
  href: string
  /** Two colours for the generated cover. */
  colors: [string, string]
  /** Optional screenshot in /public, e.g. '/work/aurora.jpg'. Replaces the generated cover. */
  image?: string
}

export const projects: Project[] = [
  {
    title: 'Aurora',
    year: '2026',
    kind: 'Realtime analytics',
    summary:
      'A streaming dashboard that renders a million points at 60fps with WebGL and keeps every chart in sync over WebSockets.',
    tags: ['Next.js', 'WebGL', 'ClickHouse'],
    href: '#',
    colors: ['#7c6cff', '#22d3ee'],
  },
  {
    title: 'Northwind',
    year: '2025',
    kind: 'Commerce',
    summary:
      'A headless storefront with a 3D product configurator. Load time dropped from 4.1s to 0.9s and conversion rose 23%.',
    tags: ['React Three Fiber', 'Shopify', 'Edge'],
    href: '#',
    colors: ['#ff8a5b', '#ff3d81'],
  },
  {
    title: 'Halo',
    year: '2025',
    kind: 'Design system',
    summary:
      'Sixty accessible components, tokens and motion primitives used by four product teams, documented and tested.',
    tags: ['TypeScript', 'Radix', 'Storybook'],
    href: '#',
    colors: ['#34d399', '#3b82f6'],
  },
  {
    title: 'Parallel',
    year: '2024',
    kind: 'AI workspace',
    summary:
      'A collaborative canvas for long-running AI agents, with live cursors, streaming output and offline-first sync.',
    tags: ['React', 'CRDT', 'Postgres'],
    href: '#',
    colors: ['#f5c66b', '#f97316'],
  },
]

export const stack = {
  groups: [
    { title: 'Interface', items: ['React 19', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Radix'] },
    { title: '3D & motion', items: ['Three.js', 'React Three Fiber', 'GLSL', 'GSAP', 'Lenis'] },
    { title: 'Backend', items: ['Node.js', 'Postgres', 'tRPC', 'Redis', 'WebSockets'] },
    { title: 'Delivery', items: ['Vite', 'Vercel', 'Docker', 'Playwright', 'GitHub Actions'] },
  ],
  marquee: ['React', 'Three.js', 'TypeScript', 'GSAP', 'WebGL', 'Next.js', 'Node'],
}

export const experience = [
  {
    period: '2024 — Now',
    role: 'Senior Frontend Engineer',
    company: 'Studio Name',
    summary: 'Lead the web platform and the motion and 3D work for client launches.',
  },
  {
    period: '2022 — 2024',
    role: 'Full-stack Engineer',
    company: 'Product Company',
    summary: 'Built the realtime dashboard and the design system behind it.',
  },
  {
    period: '2020 — 2022',
    role: 'Frontend Developer',
    company: 'Agency',
    summary: 'Shipped marketing sites and campaigns for consumer brands.',
  },
]

export const contact = {
  lines: ['Have an idea?', "Let's *build* it."],
  note: 'Open to full-time roles and select freelance projects.',
}
