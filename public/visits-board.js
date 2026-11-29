// Fills in the visits board: reads each counter and draws it as a row with a bar. The counters
// are the ones public/visits.js adds to.
;(function () {
  var visits = window.portfolioVisits
  var board = document.getElementById('board')
  if (!visits || !board) return

  function days(n) {
    var list = []
    for (var i = 0; i < n; i++) {
      var day = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10)
      list.push({ key: 'day-' + day, label: i === 0 ? 'Today' : i === 1 ? 'Yesterday' : day })
    }
    return list
  }

  // 28 counters in all: the service allows 30 requests in 10 seconds.
  var groups = [
    { title: 'Visits', note: 'Arrivals from outside the site. Days are in UTC.', rows: [{ key: 'visits', label: 'All time' }].concat(days(7)) },
    {
      title: 'How far they flew',
      note: 'Front-page visitors who reached each chapter.',
      rows: [
        { key: 'page-home', label: 'Opened the front page' },
        { key: 'reach-enter', label: 'Entered' },
        { key: 'reach-break', label: 'Break' },
        { key: 'reach-build', label: 'Build' },
        { key: 'reach-secure', label: 'Secure' },
        { key: 'reach-about', label: 'About' },
        { key: 'reach-contact', label: 'Contact' },
      ],
    },
    {
      title: 'Where they came from',
      note: 'Direct means a typed address, an app, or a link that hides where it was clicked.',
      rows: [
        { key: 'from-linkedin', label: 'LinkedIn' },
        { key: 'from-github', label: 'GitHub' },
        { key: 'from-search', label: 'Search engines' },
        { key: 'from-direct', label: 'Direct' },
        { key: 'from-other', label: 'Other sites' },
      ],
    },
    {
      title: 'Pages opened',
      note: '',
      rows: [
        { key: 'page-summary', label: 'Summary' },
        { key: 'page-zap-labs', label: 'ZAP-LABS write-up' },
        { key: 'page-kortex-shield', label: 'kortex-shield write-up' },
        { key: 'page-findings', label: 'Findings' },
      ],
    },
    {
      title: 'What they clicked',
      note: '',
      rows: [
        { key: 'click-resume', label: 'R\u00e9sum\u00e9' },
        { key: 'click-email', label: 'Email' },
        { key: 'click-linkedin', label: 'LinkedIn' },
        { key: 'click-github', label: 'GitHub' },
      ],
    },
  ]

  function element(tag, className, text) {
    var node = document.createElement(tag)
    if (className) node.className = className
    if (text !== undefined) node.textContent = text
    return node
  }

  var status = document.getElementById('board-status')
  var failed = false
  var WINDOW = 10500

  /**
   * A counter's value. One that nothing has added to yet does not exist, which is zero. The
   * service allows 30 requests in 10 seconds, so one that is turned away waits and asks again.
   */
  function read(key, tries) {
    return fetch(visits.get + key, { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (response) {
      if (response.status === 404) return 0
      if (response.status === 429 && (tries || 0) < 2) {
        if (status) status.textContent = 'The counting service is asking for a pause. Carrying on in ten seconds\u2026'
        return new Promise(function (resolve) {
          setTimeout(resolve, WINDOW)
        }).then(function () {
          return read(key, (tries || 0) + 1)
        })
      }
      if (!response.ok) throw new Error(String(response.status))
      return response.json().then(function (body) {
        return typeof body.value === 'number' ? body.value : 0
      })
    })
  }

  var pending = groups.length

  groups.forEach(function (group) {
    var section = element('section', 'card rounded-[1.75rem] p-6 sm:p-8')
    section.appendChild(element('h2', 'label', group.title))
    if (group.note) section.appendChild(element('p', 'mt-2 text-sm text-paper/60', group.note))
    var list = element('dl', 'mt-5 space-y-4')
    section.appendChild(list)
    board.appendChild(section)

    var filled = group.rows.map(function (row) {
      var item = element('div')
      var line = element('div', 'flex items-baseline justify-between gap-4')
      line.appendChild(element('dt', 'text-sm text-paper/80', row.label))
      var value = element('dd', 'font-mono text-sm', '\u2026')
      line.appendChild(value)
      var track = element('div', 'mt-2 h-1.5 rounded-full bg-white/10')
      var bar = element('div', 'h-full rounded-full bg-(--tone)')
      bar.style.width = '0%'
      track.appendChild(bar)
      item.appendChild(line)
      item.appendChild(track)
      list.appendChild(item)
      return read(row.key).then(
        function (n) {
          value.textContent = n.toLocaleString('en-US')
          return { n: n, bar: bar }
        },
        function () {
          value.textContent = '?'
          failed = true
          return { n: 0, bar: bar }
        },
      )
    })

    Promise.all(filled).then(function (rows) {
      var most = Math.max.apply(
        null,
        rows.map(function (row) {
          return row.n
        }),
      )
      rows.forEach(function (row) {
        row.bar.style.width = most ? (row.n / most) * 100 + '%' : '0%'
      })
      if (--pending === 0 && status) {
        status.textContent = failed
          ? 'Some counters could not be read. Wait a moment and reload.'
          : 'Read just now.'
      }
    })
  })
})()
