// Counts visits to the site. No cookies, no storage, nothing that identifies a visitor: each
// thing counted is one request that adds 1 to a named counter. A browser that sends Do Not Track
// or Global Privacy Control is not counted, nor is an automated one or a local preview.
//
// The page that loads this names itself with data-page. Without it nothing is counted, and the
// script only says where the counters are (the visits board uses it that way).
;(function () {
  var NAMESPACE = 'balaji87-z.github.io-portfolio'
  var SERVICE = 'https://abacus.jasoncameron.dev/'
  var page = document.currentScript && document.currentScript.dataset.page

  var quiet =
    !page ||
    location.protocol === 'file:' ||
    /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname) ||
    navigator.webdriver ||
    navigator.doNotTrack === '1' ||
    window.doNotTrack === '1' ||
    navigator.globalPrivacyControl === true

  var counted = {}
  /** Adds 1 to a counter, at most once for each page load. Never throws and never waits. */
  function count(key) {
    if (quiet || counted[key]) return
    counted[key] = true
    try {
      fetch(SERVICE + 'hit/' + NAMESPACE + '/' + key, {
        mode: 'no-cors',
        keepalive: true,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      }).catch(function () {})
    } catch {
      // A browser without fetch is not counted.
    }
  }

  /** Where the visitor came from, as one of a few groups. Empty for a move within the site. */
  function source() {
    var host = ''
    try {
      host = document.referrer ? new URL(document.referrer).hostname : ''
    } catch {
      host = ''
    }
    if (!host) return 'direct'
    if (host === location.hostname) return ''
    if (/(^|\.)(linkedin\.com|lnkd\.in)$/.test(host)) return 'linkedin'
    if (/(^|\.)github\.(com|io)$/.test(host)) return 'github'
    if (/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|yahoo\.com|brave\.com)$/.test(host)) return 'search'
    return 'other'
  }

  window.portfolioVisits = { get: SERVICE + 'get/' + NAMESPACE + '/', count: count }
  if (quiet) return

  var from = source()
  // Moving from one page of the site to another is the same visit.
  if (from) {
    count('visits')
    count('day-' + new Date().toISOString().slice(0, 10))
    count('from-' + from)
  }
  count('page-' + page)

  // How far into the fly-through the visitor gets: the front page marks the chapter it is showing.
  new MutationObserver(function () {
    var chapter = document.documentElement.dataset.chapter
    if (chapter && chapter !== 'top') count('reach-' + chapter)
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-chapter'] })

  document.addEventListener(
    'click',
    function (event) {
      var link = event.target && event.target.closest && event.target.closest('a[href]')
      if (!link) return
      var to = link.href
      if (/\.pdf($|[?#])/i.test(to)) count('click-resume')
      else if (/^mailto:/i.test(to)) count('click-email')
      else if (/^https:\/\/([a-z0-9-]+\.)*linkedin\.com\//i.test(to)) count('click-linkedin')
      else if (/^https:\/\/github\.com\//i.test(to)) count('click-github')
    },
    true,
  )
})()
