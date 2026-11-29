// Set by public/visits.js, which counts visits. It may be missing: a blocked or failed script
// must never break the page.
interface Window {
  portfolioVisits?: { get: string; count: (key: string) => void }
}
