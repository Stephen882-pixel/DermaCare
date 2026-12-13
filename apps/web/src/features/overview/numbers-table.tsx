import { formatAmount, type NumbersDto } from '@dermacare/shared'
import type { ReactNode } from 'react'
import { Card } from '../../shared/ui/card.tsx'

export type NumbersRow = NumbersDto & { key: string | number; name: ReactNode }

type NumbersTableProps = { title: string; firstColumn: string; rows: NumbersRow[] }

export const formatWait = (minutes: number | null) => (minutes === null ? '–' : `${minutes} min`)

export function NumbersTable({ title, firstColumn, rows }: NumbersTableProps) {
  return (
    <Card className="table-card" aria-label={title}>
      <h2>{title}</h2>
      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">{firstColumn}</th>
              <th scope="col" className="table-number">
                Seen
              </th>
              <th scope="col" className="table-number">
                Average wait
              </th>
              <th scope="col" className="table-number">
                Missed
              </th>
              <th scope="col" className="table-number">
                Collected, KES
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ key, name, patientsSeen, averageWaitMinutes, missed, collected }) => (
              <tr key={key}>
                <th scope="row">{name}</th>
                <td className="table-number">{patientsSeen}</td>
                <td className="table-number">{formatWait(averageWaitMinutes)}</td>
                <td className="table-number">{missed}</td>
                <td className="table-number">{formatAmount(collected)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
