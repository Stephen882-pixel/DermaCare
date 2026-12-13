import { Link } from 'react-router'

const planPath = /(\/(?:course-)?plans\/\d+)/

export function ChatText({ text }: { text: string }) {
  return text.split(planPath).map((part, index) =>
    planPath.test(part) ? (
      <Link key={index} to={part} className="chat-link">
        Open the plan
      </Link>
    ) : (
      part
    ),
  )
}
