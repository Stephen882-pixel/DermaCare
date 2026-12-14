import { Link } from 'react-router'
import type { AssistantApp } from './assistant-app.ts'

type ChatTextProps = { text: string; links: AssistantApp['links'] }

export function ChatText({ text, links }: ChatTextProps) {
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
