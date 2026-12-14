import type { AssistantApp } from './assistant-app.ts'

type ChatTextProps = { text: string } & Pick<AssistantApp, 'links' | 'Link'>

export function ChatText({ text, links, Link }: ChatTextProps) {
  if (links.length === 0) return text
  const pages = new RegExp(`((?:${links.map(({ path }) => path).join('|')})\\d+)`)

  return text.split(pages).map((part, index) => {
    const link = links.find(({ path }) => part.startsWith(path) && pages.test(part))
    return link ? (
      <Link key={index} to={part} className="chat-link">
        {link.label}
      </Link>
    ) : (
      part
    )
  })
}
