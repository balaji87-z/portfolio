// The project write-ups: one page each, built as plain HTML by src/pages.
// Every figure is taken from the project's own repository, so it can be checked there.

import { breakSection, type Project, results, secureSection, type Tone } from './content.ts'

export type Block =
  | { p: string }
  | { list: string[] }
  /** Screens of the project, with what each one shows. */
  | { shots: { src: string; alt: string }[] }
  /** The twenty labs, grouped by vulnerability class. */
  | { labs: true }
  /** The measured baseline, drawn as bars. */
  | { results: true }

export type Writeup = {
  slug: string
  tone: Tone
  project: Project
  /** One sentence under the title, also used as the page description. */
  lede: string
  sections: { heading: string; blocks: Block[] }[]
}

export const writeups: Writeup[] = [
  {
    slug: 'zap-labs',
    tone: 'danger',
    project: breakSection.project,
    lede: 'A hosted range where every target is a really vulnerable web app, launched as your own short-lived container with its own flag.',
    sections: [
      {
        heading: 'The problem',
        blocks: [
          {
            p: 'Reading about SQL injection is not the same as doing it. To practise, you need a target that is really vulnerable, that you can break without harming anyone, and that can tell whether you got in. ZAP-LABS is that target, hosted: pick a lab, launch it, exploit it, submit the flag.',
          },
        ],
      },
      {
        heading: 'How it works',
        blocks: [
          {
            list: [
              'Launching a lab starts a Docker container that belongs to you alone and is thrown away afterwards.',
              'Each container is given a random flag when it starts. The flag never reaches the browser bundle, so the only way to read it is to exploit the app.',
              'A submitted flag is checked on the server against that one instance, then scored: points, coins and a leaderboard.',
              'Every lab has four security levels. Low, medium and high can all be solved and scored. The fourth, \u201cimpossible\u201d, is the secure version, so you can see what the fix looks like.',
              'The XSS labs are visited by a real Chromium bot, so a payload has to work in an actual browser.',
            ],
          },
          {
            shots: [
              { src: 'proof/zap-1.jpg', alt: 'The ZAP-LABS front page' },
              { src: 'proof/zap-2.jpg', alt: 'The attack chain shown on the ZAP-LABS front page' },
              { src: 'proof/zap-3.jpg', alt: 'The list of labs on the ZAP-LABS front page' },
            ],
          },
        ],
      },
      {
        heading: 'The 20 labs',
        blocks: [{ p: 'Ten vulnerability classes, from a first login attack to business logic.' }, { labs: true }],
      },
      {
        heading: 'Keeping it contained',
        blocks: [
          { p: 'The targets are vulnerable on purpose, so the range treats them as hostile.' },
          {
            list: [
              'Two servers. The platform holds the site, sign-in and scoring. A separate lab host runs the containers, so exploit traffic never touches the platform or its database.',
              'Lab containers run with every Linux capability dropped, no new privileges, memory and process limits, a read-only root filesystem wherever the lab allows it, and an isolated network.',
              'An egress firewall on the lab host stops an exploit from reaching out to the rest of the internet.',
              'Traefik gives each instance its own subdomain, so two learners never collide on a port.',
            ],
          },
        ],
      },
      {
        heading: 'How it is checked',
        blocks: [
          {
            p: 'A smoke test builds every lab image, runs every level and asserts both sides: the exploit captures the flag where it should, and the defence holds where it should. The full suite is 119 checks and all of them pass.',
          },
          {
            p: 'Unit tests cover scoring, coins and rate limiting, and a Playwright run opens each lab in a real browser to check that it renders.',
          },
        ],
      },
    ],
  },
  {
    slug: 'kortex-shield',
    tone: 'accent',
    project: secureSection.project,
    lede: 'A web application firewall built to a standard anyone can check. The measuring stick came first.',
    sections: [
      {
        heading: 'The problem',
        blocks: [
          {
            p: 'Most firewall claims cannot be checked. \u201cBlocks 99% of attacks\u201d: which attacks, how many, with how many false alarms, measured how? In kortex-shield every number comes with its count, where the data came from, and a baseline to compare it with.',
          },
        ],
      },
      {
        heading: 'The measuring stick',
        blocks: [
          { p: 'The first thing built was not the firewall. It was the way to measure one.' },
          {
            list: [
              'Frozen datasets with checksums: 1,054 attack samples (527 distinct payloads, each at two injection points, across four attack families) and 214 ordinary requests recorded from 20 real browsing sessions.',
              'A runner that sends each request exactly as written, tagged with a sample ID, and matches it to the firewall\u2019s audit log.',
              `A baseline to beat: ${results.setup}.`,
              'Three rules for every figure: each sample records where it came from, each rate is reported with its count and a 95% interval, and a number is only quoted if one command regenerates it.',
            ],
          },
        ],
      },
      {
        heading: 'What the baseline showed',
        blocks: [
          { results: true },
          {
            p: 'Out of the box the reference blocks most of the attacks, and it also blocks 34 of 214 ordinary browsing requests. Raising the paranoia level catches more attacks. That trade-off is what every later claim is held against.',
          },
        ],
      },
      {
        heading: 'The engine',
        blocks: [
          {
            p: 'The engine is a Go reverse proxy around Coraza v3 and the same OWASP CRS rules, unedited. It does not reinvent the rule engine. The work goes where testing showed gaps:',
          },
          {
            list: [
              'A framing gate on the raw connection, before any HTTP parser sees it. Duplicate or conflicting Content-Length headers, Transfer-Encoding together with Content-Length, and NUL bytes in the request line are rejected.',
              'Body size limits enforced by the engine itself. Testing showed that Coraza v3.7.0 does not enforce one of its configured limits.',
              'A time budget for each request. Testing had found a 477 KB text body that took 44 seconds to process inside the library.',
              'An endpoint that prints the effective configuration, so what is running can be proven from inside the container.',
            ],
          },
          { p: results.note },
        ],
      },
      {
        heading: 'Still open',
        blocks: [
          {
            p: 'Performance has not been benchmarked yet, and the datasets are still growing. Any machine-learning layer is an addition, not a replacement: it has to beat the CRS baseline on attack families it has never seen, at an equal or lower false-positive rate, before it ships.',
          },
        ],
      },
    ],
  },
]
