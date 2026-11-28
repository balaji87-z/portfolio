// Everything the site says lives here.
// Wrap a word in *asterisks* to set it in the accent colour.

// The résumé at the top of the repository. Replace that file, keeping its name, to update the site.
import resumeFile from '../Kavinharish_resume.docx?url'

const GITHUB = 'https://github.com/balaji87-z'
const LINKEDIN = 'https://www.linkedin.com/in/kavinharish-d-4818932a1'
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
  /** Leave empty and the LinkedIn button is not shown. */
  linkedin: LINKEDIN,
  socials: [
    { label: 'GitHub', href: GITHUB },
    { label: 'LinkedIn', href: LINKEDIN },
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
  /** What the screen in the scene shows, and what is said beside it. */
  proof: {
    title: 'The range itself',
    line: 'Screens from the ZAP-LABS front page: the range, its attack chain and its labs.',
    images: ['proof/zap-1.jpg', 'proof/zap-2.jpg', 'proof/zap-3.jpg'],
  },
  /** The twenty labs, in order. Each is one cube of the block in the scene. */
  labs: [
    { title: 'Credential Stuffing', group: 'Auth', level: 'easy', points: 10 },
    { title: 'Session Fixation', group: 'Auth', level: 'medium', points: 20 },
    { title: 'Basic UNION Injection', group: 'SQL injection', level: 'easy', points: 15 },
    { title: 'Blind SQL Injection', group: 'SQL injection', level: 'medium', points: 25 },
    { title: 'Second-Order Injection', group: 'SQL injection', level: 'hard', points: 40 },
    { title: 'Reflected XSS', group: 'XSS', level: 'easy', points: 10 },
    { title: 'Stored XSS', group: 'XSS', level: 'medium', points: 20 },
    { title: 'DOM-based XSS', group: 'XSS', level: 'medium', points: 25 },
    { title: 'Filter Bypass XSS', group: 'XSS', level: 'hard', points: 35 },
    { title: 'Horizontal Privilege Escalation', group: 'Access control', level: 'easy', points: 15 },
    { title: 'Vertical Privilege Escalation', group: 'Access control', level: 'medium', points: 25 },
    { title: 'Unrestricted File Upload', group: 'File upload', level: 'easy', points: 10 },
    { title: 'Content-Type Bypass', group: 'File upload', level: 'medium', points: 20 },
    { title: 'Basic Directory Traversal', group: 'Path traversal', level: 'easy', points: 10 },
    { title: 'Null Byte Bypass', group: 'Path traversal', level: 'medium', points: 20 },
    { title: 'Basic OS Command Injection', group: 'Command injection', level: 'medium', points: 25 },
    { title: 'Blind Command Injection', group: 'Command injection', level: 'hard', points: 30 },
    { title: 'Internal Service Discovery', group: 'SSRF', level: 'hard', points: 25 },
    { title: 'JWT Authentication Bypass', group: 'JWT', level: 'hard', points: 30 },
    { title: 'Price Manipulation', group: 'Business logic', level: 'hard', points: 45 },
  ],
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

/**
 * Measured results from the kortex-shield repository (docs/baseline-v0.md, v0.2 and v1.1).
 * Every figure here is a count from a frozen dataset, so it can be checked.
 */
export const results = {
  title: 'Measured, not claimed',
  line: 'The baseline every later claim is held against, from frozen datasets in the repository.',
  setup: 'OWASP CRS 4.25.2 in front of Juice Shop',
  bars: [
    { label: 'Attacks blocked, paranoia level 1', count: 954, of: 1054, tone: 'accent' },
    { label: 'Attacks blocked, paranoia level 2', count: 1024, of: 1054, tone: 'accent' },
    { label: 'Ordinary browsing blocked by mistake', count: 34, of: 214, tone: 'danger' },
  ] satisfies { label: string; count: number; of: number; tone: Tone }[],
  note: 'The Coraza-based engine blocks the same 954 and 1,024 attacks as the reference: no differences.',
}

export const about = {
  word: 'Operator',
  line: 'Security analyst. I learn how things break by building them, then measure whether the fix holds.',
  facts: [
    { label: 'Status', value: 'Open to work' },
    { label: 'Focus', value: 'AI \u00d7 security, automation, Linux' },
    { label: 'Building', value: 'ZAP-LABS and kortex-shield' },
    { label: 'Exploring', value: 'LLMs for vulnerability discovery' },
  ],
  /** Path or link to a r\u00e9sum\u00e9. Leave empty and the button is not shown. */
  resume: resumeFile,
  /** The name the downloaded file gets. */
  resumeName: 'Kavin-Harish-Resume.docx',
}

export const contact = {
  lines: ['Something to', '*secure*?'],
}
