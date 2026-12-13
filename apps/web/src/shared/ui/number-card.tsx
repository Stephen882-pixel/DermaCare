import { Card } from './card.tsx'
import './number-card.css'

type NumberCardProps = { numbers: { label: string; value: number | string }[] }

export function NumberCard({ numbers }: NumberCardProps) {
  return (
    <Card className="number-card">
      <dl>
        {numbers.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
