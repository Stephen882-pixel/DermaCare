import './practitioner-tag.css'

export function PractitionerTag({ id, name }: { id: number; name: string }) {
  return (
    <span className="practitioner-tag" data-practitioner={id}>
      {name}
    </span>
  )
}
