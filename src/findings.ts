// What building and measuring kortex-shield turned up. Every figure is a count from that
// repository's docs/baseline-*.md, named under each finding, so it can be checked there.

import { findingsLink, secureSection } from './content.ts'

export type Finding = {
  title: string
  /** What it was found in. */
  where: string
  /** One line on where it stands now. */
  status: string
  /** Label and text, in reading order. */
  rows: { label: string; text: string }[]
  /** The files in the repository that hold the evidence, from its root. */
  sources: string[]
  /** Where the library's own maintainers track it. */
  upstream?: { label: string; href: string }[]
}

export const findings = {
  ...findingsLink,
  title: 'Findings',
  lede: 'What turned up while I measured a firewall instead of trusting it: things that did not behave as documented, in the library I build on and in my own code, each with the count that shows it.',
  note: 'Two of these are known to the Coraza maintainers, and I link their issue and fix. What I add is the measurement: how often it happens, a test that reproduces it, and what it took to make my engine safe on the release people actually run.',
  /** Where the evidence files live. */
  repo: `${secureSection.project.href}/blob/main/`,
  list: [
    {
      title: 'The same request, two different answers',
      where: 'Coraza v3.8.1',
      status: 'Patched in my engine. Open upstream.',
      rows: [
        {
          label: 'Measured',
          text: 'I replayed one request 2,000 times at paranoia level 2. It was blocked 1,564 times and let through 436 times.',
        },
        {
          label: 'Cause',
          text: 'Coraza keeps the parts of a request in Go maps and walks them in Go\u2019s random order. One CRS rule (942130) compares what it captured from the last variable it looked at, so the verdict depended on which variable happened to come last.',
        },
        {
          label: 'What I did',
          text: 'Patched my copy of the library to walk in sorted order: two files changed, one added. The same request is now blocked 2,000 times out of 2,000, and the tests of eight of the library\u2019s own packages pass with the patch applied.',
        },
        {
          label: 'Limit',
          text: 'Repeatable is not the same as caught. One shape is now let through every time instead of some of the time, and ModSecurity lets it through too. That is a question about the rule, and it is still open. Upstream tracks the random order as issue #1815.',
        },
      ],
      sources: ['docs/baseline-v1.7.md', 'docs/baseline-v1.8.md'],
      upstream: [{ label: 'coraza issue #1815', href: 'https://github.com/corazawaf/coraza/issues/1815' }],
    },
    {
      title: 'A cache that handed rules the wrong value',
      where: 'Coraza v3.7.0',
      status: 'Fixed in my engine. Fixed upstream, not yet released.',
      rows: [
        {
          label: 'Measured',
          text: 'Two recorded requests that use the same parameter name twice, replayed 500 times per run. The verdict flipped in a median of 114 of the 500 rounds.',
        },
        {
          label: 'Cause',
          text: 'Coraza caches each transformed argument for the life of a request, keyed by the argument\u2019s position in a map. Map order is random, so with two arguments of the same name a rule could be handed the other one\u2019s cached value. I ruled out the usual suspects first: the rate was the same with garbage collection off, and the race detector reported nothing.',
        },
        {
          label: 'Proof',
          text: 'With the cache switched off in a scratch copy: 0 flips in 2,500 rounds.',
        },
        {
          label: 'What I did',
          text: 'Wrote a test that replays the request 2,000 times and demands zero flips, then moved to v3.8.1. That fixed this reproducer and not the cause: a body with a repeated key still got 8 different scores. The sorted-order patch above settles it. Upstream merged its own fix (pull request #1682) after v3.8.1.',
        },
        {
          label: 'Why it matters',
          text: '498 of the 20,000 legitimate requests in my dataset repeat a parameter name. This is ordinary traffic, not a corner case.',
        },
      ],
      sources: ['docs/baseline-v1.4.md', 'docs/baseline-v1.5.md'],
      upstream: [{ label: 'coraza pull request #1682', href: 'https://github.com/corazawaf/coraza/pull/1682' }],
    },
    {
      title: 'A size limit that is set and not enforced',
      where: 'Coraza v3.7.0',
      status: 'Enforced by my engine instead.',
      rows: [
        {
          label: 'Measured',
          text: 'With the body limit (SecRequestBodyNoFilesLimit) set to 131,072 bytes, and read back from inside the running container, JSON, form and XML bodies of 140,000 to 1,000,000 bytes went through.',
        },
        {
          label: 'My own mistake',
          text: 'I had first written that Coraza was enforcing a limit, because oversized bodies were being rejected. They were rejected by nginx in front of it, at its default of 1 MiB. The earlier claim is corrected in the record with a dated note.',
        },
        {
          label: 'What I did',
          text: 'The engine checks body size itself and answers 413 before the library sees the body.',
        },
      ],
      sources: ['docs/baseline-v0.8.md'],
    },
    {
      title: 'A 477 KB request that takes 44 seconds',
      where: 'Coraza v3.7.0',
      status: 'Bounded in my engine. Cause inside the library not yet profiled.',
      rows: [
        {
          label: 'Measured',
          text: 'One recorded 477,231-byte plain-text POST. At 16 KB it takes about 0.3 seconds; at full size, about 44 seconds. ModSecurity answers the same request in 7 to 92 milliseconds.',
        },
        {
          label: 'Cause',
          text: 'Not a rule. With all eight matching rules removed it still took about 40 seconds; with body inspection off, 3 to 5 milliseconds. The time goes inside the library\u2019s handling of the body. I have not profiled it, so the exact mechanism is still a hypothesis.',
        },
        {
          label: 'What I did',
          text: 'Gave every request a time budget. The same request now gets an answer at 2.0 seconds, and 20 copies sent at once were all answered within 2.08 seconds. My first version of the fix crashed the engine under those 20 copies; a test found it.',
        },
      ],
      sources: ['docs/baseline-v0.8.md', 'docs/baseline-v1.1.md'],
    },
    {
      title: 'Two holes in my own gate',
      where: 'kortex-shield engine',
      status: 'Fixed.',
      rows: [
        {
          label: 'Measured',
          text: 'The gate refuses requests whose length headers contradict each other, before any parser sees them. I found two ways past it: put the header on a line that follows a bare line feed (4 of 4 cases reached the backend), or send a second request on a connection left open (6 of 6).',
        },
        {
          label: 'Cause',
          text: 'The gate ended a header line only at CR LF, while Go\u2019s parser also ends one at a bare line feed, so the two read different headers. And the gate judged only the first request on a connection. The rules still inspected these requests; it was the framing check they skipped.',
        },
        {
          label: 'What I did',
          text: 'Failing tests first, then the fix: the gate reads lines the way the parser does, and a connection carries one request. Checked on 19,257 deliberately damaged request heads: gate and parser decide alike on every one.',
        },
      ],
      sources: ['docs/baseline-v1.9.md'],
    },
    {
      title: 'Mistakes in my own numbers',
      where: 'Measuring tools',
      status: 'Corrected, with the old numbers left in the record.',
      rows: [
        {
          label: '3,181 was 514',
          text: 'A content-type list was written out wrongly, which made one rule fire on every request that declared a type. The count of blocked requests dropped from 3,181 to 514 once it was fixed.',
        },
        {
          label: 'Half the cookies',
          text: 'A script that put cookies back into recorded requests matched the header name by exact case. The data spells it two ways, so 5,750 of 13,261 requests were silently skipped.',
        },
        {
          label: 'Encoded twice',
          text: 'A run that showed 11 of 40 attacks getting through in a request body was my script encoding the payload twice. Sent as intended, they are blocked.',
        },
        {
          label: 'The rule',
          text: 'A wrong number is never edited away. Each correction is a dated note beside it, saying what was wrong and how the new figure was produced.',
        },
      ],
      sources: ['docs/baseline-v0.7.md', 'docs/baseline-v0.8.md', 'docs/baseline-v1.6.md'],
    },
  ] satisfies Finding[],
  /** Tested the same way, with nothing found. Reported because a clean result is a result. */
  clean: {
    heading: 'Looked for, not found',
    line: 'Three ways attackers get round firewalls that I tested for and did not find.',
    list: [
      'Padding. An attack buried behind up to 100 KB of filler, before or after it: blocked in 864 of 864 combinations.',
      'Changing the content type. Nine content types across four kinds of body, 72 requests: my engine and the reference decide alike on every one.',
      'Repeating a parameter. Eight ways of sending an attack in a duplicated argument, 40 payloads, 20 repeats each, on three engines: identical counts everywhere.',
    ],
    sources: ['docs/baseline-v1.5.md', 'docs/baseline-v1.6.md'],
  },
}
