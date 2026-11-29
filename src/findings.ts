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
  lede: 'What turned up while I measured a firewall instead of trusting it: things that did not behave as documented or as I had assumed, in the library and rules I build on and in my own code, each with the count that shows it.',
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
      title: 'An attack in an XML attribute goes straight through',
      where: 'OWASP CRS 4.25.2, default settings',
      status: 'Switch added to my engine, off by default. Both reference firewalls let it through too.',
      rows: [
        {
          label: 'Measured',
          text: '158 hand-written requests check whether the firewall and the server behind it read a request the same way. One marker attack reached the server\u2019s parser unseen: the one written as the value of an XML attribute. Go\u2019s and Python\u2019s XML parsers both hand that value to the application.',
        },
        {
          label: 'Cause',
          text: 'By default, CRS 4.25.2 leaves XML attributes out of what its attack rules inspect; a variable (tx.crs_xml_attr_inspect) turns them on. The ModSecurity and Coraza connector images pass the same request, and block the same payload when it is the text of an element.',
        },
        {
          label: 'What I did',
          text: 'Added a switch that sets the variable, with a test that shows the switch is the only difference between forwarded and blocked. With it on, none of the 158 requests reaches a parser.',
        },
        {
          label: 'Limit',
          text: 'It is off by default, so on default settings my own parsing check fails on this 1 case of 62. I have not yet measured what the switch does to legitimate traffic, and I will not turn it on before I have.',
        },
      ],
      sources: ['docs/baseline-v2.2.md'],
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
      title: 'One stalled connection held up every other',
      where: 'kortex-shield engine',
      status: 'Fixed.',
      rows: [
        {
          label: 'Measured',
          text: 'With one connection open and its request head left unfinished, a second, complete request got no answer within 3 seconds. A head over 65,536 bytes, or one that never ended, was dropped with no answer and no log entry. And 66 of 88 mixes of line endings got no answer within 3 seconds.',
        },
        {
          label: 'Cause',
          text: 'The gate read each request head inside the loop that accepts connections, so it handled one connection at a time and waited up to 30 seconds for each. It also did not treat a blank line ending in a bare line feed as the end of a head, which Go\u2019s server does. I found the first while writing a test for something else.',
        },
        {
          label: 'What I did',
          text: 'Each connection is now checked on its own, the number waiting is counted and capped at 256, and everything the gate refuses gets an answer and a log entry. All 88 line-ending mixes are decided the way Go\u2019s server decides them.',
        },
      ],
      sources: ['docs/baseline-v2.2.md', 'reports/step-27.md'],
    },
    {
      title: 'Five faults the CRS test suite found in my engine',
      where: 'kortex-shield engine',
      status: 'Fixed. The suite that found them still fails 125 tests, each accounted for.',
      rows: [
        {
          label: 'Measured',
          text: 'I ran the CRS project\u2019s own 4,987 regression tests against the engine for the first time. 4,857 passed.',
        },
        {
          label: 'Cause',
          text: 'In four, the rules were judging a tidied copy of the request. They got a normalised target and \u201cHTTP/1.1\u201d whatever was sent. They never saw a Transfer-Encoding header, because Go removes it. A request with no Host line was shown with an empty one. Content-Length was passed twice. The fifth: a body target I had added to rule 942130 stopped it matching a tautology in a form body.',
        },
        {
          label: 'What I did',
          text: 'Five failing tests, then five fixes. 4,862 tests pass now and none went the other way. Every dataset was replayed afterwards, request by request: no answer changed.',
        },
        {
          label: 'Limit',
          text: 'My bar is all 4,987. Of the 125 that fail, 78 need response inspection, which the engine does not do; 19 expect a content-type allow-list it does not have; 15 are requests CRS wrote as harmless that match through a body target I added, so they are possible false alarms of mine; 3 are refused by the gate before the rules run; and 10 fail the same way on stock Coraza.',
        },
      ],
      sources: ['docs/baseline-v2.0.md', 'reports/step-25.md'],
    },
    {
      title: 'My fix made the rules and the backend read different paths',
      where: 'kortex-shield engine',
      status: 'Fixed. One difference from ModSecurity is unexplained.',
      rows: [
        {
          label: 'Measured',
          text: 'For 9 of 11 test paths holding a raw byte that Go escapes, the rules saw one spelling and the backend received another. Sent as /a"b, it arrived as /a%22b.',
        },
        {
          label: 'Cause',
          text: 'One of the five fixes above. I had changed the engine to give the rules the path exactly as sent, and left the forwarding on Go\u2019s re-encoded path. The parsing check caught it.',
        },
        {
          label: 'What I did',
          text: 'The backend now gets the same bytes the rules judged, and a path that cannot be forwarded unchanged is refused.',
        },
        {
          label: 'Limit',
          text: 'A path traversal written in raw overlong UTF-8 bytes is now forwarded with no rule matching. My engine used to block it, by accident: the rules were being shown Go\u2019s percent-encoded spelling. The Coraza connector passes it too; ModSecurity blocks it. All three block the percent-encoded spelling. Why the two libraries differ on the raw bytes I have not established.',
        },
      ],
      sources: ['docs/baseline-v2.2.md'],
    },
    {
      title: 'A dead worker cost the client 2 seconds and five requests',
      where: 'kortex-shield engine',
      status: 'Fixed for a dead worker. Not handled when the whole engine dies.',
      rows: [
        {
          label: 'Measured',
          text: 'I killed the worker process that was inspecting a request. The engine noticed nothing for 2,004 ms, answered as if the request had been slow, and refused that client\u2019s next five requests as a penalty.',
        },
        {
          label: 'What I did',
          text: 'A dead worker is noticed at once, and a setting says what happens to the request: refused, which is the default, or forwarded uninspected, logged either way. With all four workers killed mid-run, the 4 requests that met a dead worker were answered as the setting says and the 26 after them were judged normally.',
        },
        {
          label: 'Limit',
          text: 'If the whole engine process is killed, the client gets a refused connection and no setting can act; that needs something in front of the engine, which is not built. And with the setting on \u201cforward\u201d, 2 attacks reached the backend in that run, with a log line as the only record.',
        },
      ],
      sources: ['docs/baseline-v2.3.md'],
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
