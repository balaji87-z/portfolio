// Everything the site says lives here.
// Wrap a word in *asterisks* to set it in the italic serif accent face.

const GITHUB = 'https://github.com/balaji87-z'

export const site = {
  name: 'Kavin Harish',
  initials: 'KH',
  role: 'Security Analyst',
  /** Shown in the footer. Leave empty to hide. */
  location: '',
  /** Leave empty and the contact button links to GitHub instead. */
  email: 'kavinharish07@gmail.com',
  /** Shows the green "Available for work" badge in the nav. */
  available: false,
  github: GITHUB,
  socials: [
    { label: 'GitHub', href: GITHUB },
    { label: 'Email', href: 'mailto:kavinharish07@gmail.com' },
  ],
}

export const hero = {
  eyebrow: 'Portfolio — 2026',
  lines: ['Break.', 'Build.', '*Secure.*'],
  intro:
    "I'm Kavin Harish, a security analyst. I build ZAP-LABS, a web security cyber range, and kortex-shield, a firewall you can measure.",
}

export const about = {
  statement:
    'I like security claims that come with evidence. I build ZAP-LABS, a cyber range where every learner breaks into their own live, disposable target, and kortex-shield, a web application firewall measured against OWASP CRS on frozen attack and benign traffic. Measure first, claim later.',
  // Figures from the ZAP-LABS and kortex-shield READMEs; update them as the projects move.
  stats: [
    { value: '20', label: 'Live targets in ZAP-LABS' },
    { value: '10', label: 'Vulnerability classes covered' },
    { value: '1,054', label: 'Attack samples in the kortex-shield corpus' },
    { value: '2', label: 'WAF engines compared: ModSecurity and Coraza' },
  ],
}

export type Project = {
  title: string
  year: string
  kind: string
  summary: string
  /** What the project is built with. */
  stack: string[]
  href: string
  /** Two colours for the generated cover. */
  colors: [string, string]
  /** Optional screenshot in /public, e.g. '/work/zap-labs.jpg'. Replaces the generated cover. */
  image?: string
}

export const projects: Project[] = [
  {
    title: 'ZAP-LABS',
    year: '2026',
    kind: 'Web security cyber range',
    summary:
      'A hosted training platform with 20 deliberately vulnerable web apps across 10 vulnerability classes. Each target launches as your own short-lived Docker container with a fresh random flag, scored on the server, with four security tiers per lab.',
    stack: [
      'Node.js',
      'Express 5',
      'Docker',
      'Traefik',
      'Caddy',
      'Supabase',
      'React',
      'Vite',
      'Fastify',
      'TypeScript',
      'PostgreSQL',
      'Playwright',
    ],
    href: 'https://zaplabs.me',
    colors: ['#34d399', '#3b82f6'],
  },
  {
    title: 'kortex-shield',
    year: '2026',
    kind: 'Web application firewall',
    summary:
      'A WAF built to a checkable standard. The measuring stick came first: an evaluation harness, frozen attack and benign corpora, and baselines against OWASP CRS on both ModSecurity and Coraza, so every claim has counts behind it.',
    stack: [
      'Python',
      'Go',
      'Bash',
      'Coraza',
      'ModSecurity',
      'OWASP CRS',
      'Nginx',
      'Docker Compose',
      'Playwright',
      'pytest',
    ],
    href: `${GITHUB}/kortex-shield`,
    colors: ['#7c6cff', '#22d3ee'],
  },
]

export const stack = {
  groups: [
    { title: 'Languages', items: ['Python', 'JavaScript', 'TypeScript', 'Go', 'Bash'] },
    {
      title: 'Web & data',
      items: ['Node.js', 'Express', 'Fastify', 'React', 'Supabase', 'PostgreSQL'],
    },
    {
      title: 'Infrastructure',
      items: ['Linux', 'Kali', 'Docker', 'Traefik', 'Caddy', 'Nginx', 'AWS'],
    },
    {
      title: 'Security & testing',
      items: ['OWASP CRS', 'ModSecurity', 'Coraza', 'Playwright', 'GitHub Actions'],
    },
  ],
  marquee: ['Python', 'Docker', 'Linux', 'Node.js', 'Go', 'OWASP', 'Coraza', 'Kali'],
}

export const experience: { period: string; role: string; company: string; summary?: string }[] = [
  {
    period: '2026 — Now',
    role: 'Builder',
    company: 'ZAP-LABS',
    summary:
      'Designing and running the cyber range: the lab launcher, 20 vulnerable targets, server-side scoring and the isolated lab host.',
  },
  {
    period: '2026 — Now',
    role: 'Security research',
    company: 'kortex-shield',
    summary:
      'Measuring web application firewalls against frozen attack and benign traffic before making any claim about them.',
  },
]

export const contact = {
  lines: ['Something to', '*secure*?'],
  note: 'Reach out about security research, tooling or collaboration.',
}
