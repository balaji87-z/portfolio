// The plain pages are built as strings, with no script on them. Everything that is not markup
// written here goes through esc().

export const esc = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** JSON for a script tag: a closing tag inside a string must not end the script. */
export const json = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')

/** A link that leaves the site is told so; one that stays is made relative to the page it is on. */
export const href = (root: string, to: string) => (/^(https?:|mailto:)/.test(to) ? to : root + to)

export const count = (n: number) => n.toLocaleString('en-US')
