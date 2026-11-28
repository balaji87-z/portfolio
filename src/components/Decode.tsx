/**
 * Text that is written out as if decoded each time its slide comes on screen. Screen readers
 * get the plain text; the part that scrambles is hidden from them.
 */
export function Decode({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden data-decode={text} className="whitespace-pre-wrap">
        {text}
      </span>
    </>
  )
}
