// Everything the site says lives here.
// Wrap a word in *asterisks* to set it in the accent colour.

const GITHUB = 'https://github.com/balaji87-z'
const EMAIL = 'kavinharish07@gmail.com'

/** The colour each part of the motto carries, on the page and on the 3D shell. */
export type Tone = 'danger' | 'warn' | 'accent'

export const site = {
  name: 'Kavin Harish',
  initials: 'KH',
  role: 'Security Analyst',
  /** Leave empty and the contact button links to GitHub instead. */
  email: EMAIL,
  github: GITHUB,
  socials: [
    { label: 'GitHub', href: GITHUB },
    { label: 'Email', href: `mailto:${EMAIL}` },
  ],
}

export const hero = {
  /** The motto. Each word links to the section it names. */
  words: [
    { text: 'Break', href: '#break', tone: 'danger', subject: 'ZAP-LABS' },
    { text: 'Build', href: '#build', tone: 'warn', subject: 'Stack' },
    { text: 'Secure', href: '#secure', tone: 'accent', subject: 'kortex-shield' },
  ] satisfies { text: string; href: string; tone: Tone; subject: string }[],
  intro: 'A cyber range to break into, and a firewall you can measure.',
  cta: 'See the work',
}

export type Project = {
  title: string
  kind: string
  summary: string
  metrics: { value: string; label: string }[]
  /** What the project is built with. */
  stack: string[]
  href: string
  linkLabel: string
}

export const breakSection = {
  line: 'I build targets that are made to be broken.',
  project: {
    title: 'ZAP-LABS',
    kind: 'Web security cyber range',
    summary:
      'A hosted training range. Every target launches as your own short-lived Docker container with a fresh random flag, scored on the server.',
    metrics: [
      { value: '20', label: 'Live targets' },
      { value: '10', label: 'Vulnerability classes' },
      { value: '4', label: 'Security tiers per lab' },
    ],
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
    linkLabel: 'zaplabs.me',
  } satisfies Project,
  /** Labs per vulnerability class, drawn as the chart beside the project. */
  classes: [
    { name: 'Auth', short: 'AUTH', labs: 2 },
    { name: 'SQL injection', short: 'SQLI', labs: 3 },
    { name: 'XSS', short: 'XSS', labs: 4 },
    { name: 'Access control', short: 'ACL', labs: 2 },
    { name: 'File upload', short: 'UPLD', labs: 2 },
    { name: 'Path traversal', short: 'PATH', labs: 2 },
    { name: 'Command injection', short: 'CMDI', labs: 2 },
    { name: 'SSRF', short: 'SSRF', labs: 1 },
    { name: 'JWT', short: 'JWT', labs: 1 },
    { name: 'Business logic', short: 'LOGIC', labs: 1 },
  ],
}

export const buildSection = {
  line: 'What both projects are made of.',
  subject: 'The stack, in four layers',
  groups: [
    { title: 'Languages', items: ['Python', 'JavaScript', 'TypeScript', 'Go', 'Bash'] },
    { title: 'Web & data', items: ['Node.js', 'Express', 'Fastify', 'React', 'Supabase', 'PostgreSQL'] },
    { title: 'Infrastructure', items: ['Linux', 'Kali', 'Docker', 'Traefik', 'Caddy', 'Nginx', 'AWS'] },
    { title: 'Security & testing', items: ['OWASP CRS', 'ModSecurity', 'Coraza', 'Playwright', 'GitHub Actions'] },
  ],
}

export const secureSection = {
  line: 'Then I measure the defence. Measure first, claim later.',
  project: {
    title: 'kortex-shield',
    kind: 'Web application firewall',
    summary:
      'A firewall built to a checkable standard. The measuring stick came first: frozen attack and benign traffic, with baselines against OWASP CRS.',
    metrics: [
      { value: '1,054', label: 'Attack samples' },
      { value: '4', label: 'Attack families' },
      { value: '2', label: 'Engines compared' },
    ],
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
    linkLabel: 'View on GitHub',
  } satisfies Project,
}

export const contact = {
  lines: ['Something to', '*secure*?'],
}
