// Everything the site says lives here.
// Wrap a word in *asterisks* to set it in the accent colour.

// Links to files and pages of this site are written relative to its front page.

const GITHUB = 'https://github.com/balaji87-z'
const LINKEDIN = 'https://www.linkedin.com/in/kavinharish-d-4818932a1'
const EMAIL = 'kavinharish07@gmail.com'

/** The colour each part of the motto carries, on the page and on the 3D shell. */
export type Tone = 'danger' | 'warn' | 'accent'

export const site = {
  name: 'Kavin Harish',
  initials: 'KH',
  role: 'Security Analyst',
  location: 'Madurai, India',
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
  /** The page that tells how it was built. Its text is in writeups.ts. */
  writeup: string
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
    writeup: 'writeups/zap-labs/',
  } satisfies Project,
  /** What the screen in the scene shows, and what is said beside it. */
  proof: {
    title: 'The range itself',
    line: 'One lab, start to finish: launched as a container, broken with SQL injection, flag captured.',
    images: ['proof/zap-1.jpg', 'proof/zap-2.jpg', 'proof/zap-3.jpg'],
    /** A recording of the range in use, and the still shown until it plays. */
    video: {
      src: 'proof/zap-walkthrough.mp4',
      /** For browsers that cannot play H.264. */
      webm: 'proof/zap-walkthrough.webm',
      poster: 'proof/zap-walkthrough.jpg',
      width: 1280,
      height: 800,
      caption: 'Recorded on a local run of the range, in real time: 28 seconds from the dashboard to the flag.',
    },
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
      { value: '9', label: 'Frozen datasets' },
      { value: '35.4k', label: 'Test requests' },
      { value: '3', label: 'Engines compared' },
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
    writeup: 'writeups/kortex-shield/',
  } satisfies Project,
}

/**
 * Measured results from the kortex-shield repository: docs/baseline-v2.3.md, which carries the
 * figures of docs/baseline-v2.1.md (attacks-v1, the held-out attack set, and the comparison with
 * the reference) and docs/baseline-v2.0.md (the legitimate-traffic bars: the worst case on
 * benign-wcp-v1). Every figure here is a count from a frozen dataset, so it can be checked.
 */
export const results = {
  title: 'Measured, not claimed',
  line: 'The engine itself, on 2,670 held-out attack requests and 10,000 held-out legitimate requests.',
  version: 'v2.3',
  setup: 'Kortex engine: Coraza v3.8.1 + OWASP CRS 4.25.2',
  bars: [
    { label: 'Held-out attacks blocked, paranoia level 1', count: 2214, of: 2670, tone: 'accent' },
    { label: 'Held-out attacks blocked, paranoia level 2', count: 2444, of: 2670, tone: 'accent' },
    { label: 'Legitimate requests refused, level 1', count: 1133, of: 10000, tone: 'danger' },
    { label: 'Legitimate requests refused, level 2', count: 4480, of: 10000, tone: 'danger' },
  ] satisfies { label: string; count: number; of: number; tone: Tone }[],
  note: 'The ModSecurity reference blocks 2,210 and 2,444 of the same attack requests.',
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
  resume: 'Kavin-Harish-Resume.pdf',
}

/** The page of findings. Its text is in findings.ts, which only the plain pages load. */
export const findingsLink = {
  href: 'findings/',
  label: 'Findings',
}

/** The one-page summary for readers in a hurry. */
export const summary = {
  href: 'summary/',
  label: 'Summary',
}

/** From the r\u00e9sum\u00e9. Shown on the summary page. */
export const background = {
  internships: [
    { role: 'Cyber Security Instructor', at: 'Cybernaut EdTech', place: 'Karur, Tamil Nadu', when: 'June 2026 \u2013 Present' },
    { role: 'Security Analyst', at: 'Purplematics', place: 'Madurai, Tamil Nadu', when: 'March 2026 \u2013 April 2026' },
    { role: 'Threat Hunting', at: 'Cyber Sapiens', place: 'Bangalore, Karnataka', when: 'December 2023 \u2013 June 2024' },
  ],
  education: [
    {
      role: 'B.E. Cyber Security',
      at: 'Paavai Engineering College (Autonomous)',
      place: 'Namakkal \u00b7 CGPA 7.70',
      when: '2023 \u2013 2027',
    },
  ],
  certificates: [
    { name: 'Certified Cybersecurity Educator Professional (CCEP)', by: 'Red Team Leaders Academy' },
    { name: 'Certified Ethical Hacker', by: 'Cyber Sapiens' },
    { name: 'Cyber Security and Threat Hunting', by: 'Cyber Sapiens' },
    { name: 'Ethical Hacking Essentials', by: 'EC-Council' },
    { name: 'Learn The Art of Hacking Through Programming (LAHTP)', by: 'Selfmade Ninja Academy \u00b7 ongoing' },
  ],
}

export const contact = {
  lines: ['Something to', '*secure*?'],
}
