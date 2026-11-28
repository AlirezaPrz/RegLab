/** The link that closes a chapter of "How each tool works". */
export function ChapterLink({ href, name }: { href: string; name: string }) {
  return <a className="chapter-open" href={href}>Open {name} <span aria-hidden="true">→</span></a>;
}
