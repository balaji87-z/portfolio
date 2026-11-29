// The project write-ups: one page each, built as plain HTML by src/pages.
// Every figure is taken from the project's own repository, so it can be checked there.

import { breakSection, type Project, results, secureSection, type Tone } from './content.ts'
import { findings } from './findings.ts'

export type Block =
  | { p: string }
  | { list: string[] }
  /** A recording, played on request. */
  | { video: { src: string; webm: string; poster: string; width: number; height: number; caption: string } }
  /** Screens of the project, with what each one shows. */
  | { shots: { src: string; alt: string }[] }
  /** The twenty labs, grouped by vulnerability class. */
  | { labs: true }
  /** The measured baseline, drawn as bars. */
  | { results: true }
  /** A button to another page of the site. */
  | { more: { href: string; label: string } }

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
          { video: breakSection.proof.video },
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
              'Eight frozen datasets with checksums, 32,734 requests in all.',
              'Attacks: 1,054 samples (527 distinct payloads, each at two injection points, across four attack families), then 320 that send a subset of the payloads through different request carriers and 192 that send them in different encodings.',
              'Legitimate traffic: 988 requests recorded from 80 scripted browser sessions on the real Juice Shop, 180 hand-written inputs that look like attacks and are not, and 30,000 requests sampled from the open-appsec WAF Comparison Project, 10,000 of them held out.',
              'A runner that sends each request exactly as written, tagged with a sample ID, and matches it to the firewall\u2019s audit log.',
              'A reference to beat: ModSecurity with OWASP CRS 4.25.2 in front of Juice Shop.',
              'Three rules for every figure: each sample records where it came from, each rate is reported with its count and a 95% interval, and a number is only quoted if one command regenerates it.',
            ],
          },
        ],
      },
      {
        heading: 'What the measurements show',
        blocks: [
          { results: true },
          {
            p: `These are the engine\u2019s own runs, from baseline ${results.version}. ${results.note}`,
          },
          {
            p: 'The legitimate requests are the 10,000 held-out ones, replayed against a stub backend, and the count is the worst case: everything the engine did not let through. Raising the paranoia level catches 70 more attacks and refuses about four times as much legitimate traffic. That trade-off is what every later claim is held against.',
          },
          {
            p: 'On recorded Juice Shop browsing the engine blocks 124 of 774 requests where the reference blocks 184. 120 of the 124 are PUT and DELETE requests, which the engine\u2019s method list does not allow: a setting to align, not a detection.',
          },
        ],
      },
      {
        heading: 'The engine',
        blocks: [
          {
            p: 'The engine is a Go reverse proxy around Coraza v3.8.1 and the same OWASP CRS rules, unedited. It does not reinvent the rule engine. The work goes where testing showed gaps:',
          },
          {
            list: [
              'A framing gate on the raw connection, before any HTTP parser sees it. Duplicate or conflicting Content-Length headers, Transfer-Encoding together with Content-Length, and NUL bytes in the request line are rejected.',
              'The gate also refuses every request head that Go\u2019s own parser would reject, and logs it. On 19,257 deliberately damaged heads the two decide alike: 11,890 refused by both, 7,367 passed by both, none decided differently.',
              'Repeatable rule matching. Stock Coraza v3.8.1 gave the same request different answers on replay (1,564 blocked and 436 passed out of 2,000). A small patch that walks its collections in sorted order makes it 2,000 out of 2,000.',
              'Body size limits enforced by the engine itself. Testing showed that Coraza v3.7.0 does not enforce one of its configured limits.',
              'A time budget for each request. Testing had found a 477 KB text body that took 44 seconds to process inside the library.',
              'An endpoint that prints the effective configuration, so what is running can be proven from inside the container.',
            ],
          },
          {
            p: 'Each engine change starts as a failing test. The engine\u2019s Go suite stands at 62 passing tests and the measuring tools\u2019 Python suite at 242.',
          },
        ],
      },
      {
        heading: 'What measuring turned up',
        blocks: [
          {
            p: 'Measuring before trusting found things that did not behave as documented: the same request blocked 1,564 times and let through 436 times, a size limit that was set and never enforced, a 477 KB request that took 44 seconds, and two holes in my own gate. Each one is written up with its count, its cause and what I did about it.',
          },
          { more: { href: findings.href, label: 'Read the findings' } },
        ],
      },
      {
        heading: 'Still open',
        blocks: [
          {
            p: 'The attack figures are in-sample for one engine setting, so a held-out attack set comes next. The CRS regression suite has not been run on the patched engine, and added latency under load has not been measured. Any machine-learning layer is an addition, not a replacement: it has to beat the CRS baseline on attack families it has never seen, at an equal or lower false-positive rate, before it ships.',
          },
        ],
      },
    ],
  },
]
