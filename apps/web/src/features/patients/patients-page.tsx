import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useDebounced } from '../../shared/use-debounced.ts'
import { Button } from '../../shared/ui/button.tsx'
import { Card } from '../../shared/ui/card.tsx'
import { Dialog } from '../../shared/ui/dialog.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { Icon } from '../../shared/ui/icon.tsx'
import { TextField } from '../../shared/ui/text-field.tsx'
import { PatientTable } from './patient-table.tsx'
import { usePatientSearch } from './queries.ts'
import { RegisterForm } from './register-form.tsx'
import './patients-page.css'

const maxResults = 50

export function PatientsPage() {
  const [params, setParams] = useSearchParams()
  const [isRegistering, setIsRegistering] = useState(false)
  const text = params.get('search') ?? ''
  const search = useDebounced(text.trim())
  const patients = usePatientSearch(search)

  const setText = (value: string) => setParams(value ? { search: value } : {}, { replace: true })

  return (
    <>
      <title>Patients · DermaCare</title>
      <header className="patients-header">
        <h1>Patients</h1>
        <Button variant="main" onClick={() => setIsRegistering(true)}>
          <Icon name="plus" />
          Register patient
        </Button>
      </header>

      <Card className="patients-card">
        <TextField
          label="Search"
          type="search"
          placeholder="Name, phone or a family member"
          autoComplete="off"
          value={text}
          onChange={({ target }) => setText(target.value)}
        />
        <ErrorMessage error={patients.error} />
        {patients.isPending && <p>Loading patients…</p>}
        {patients.data?.length === 0 && <p>No patient found.</p>}
        {patients.data && patients.data.length > 0 && <PatientTable patients={patients.data} />}
        {patients.data?.length === maxResults && (
          <p className="patients-more">
            These are the first {maxResults}. Search to find someone else.
          </p>
        )}
      </Card>

      {isRegistering && (
        <Dialog title="Register patient" onClose={() => setIsRegistering(false)}>
          <RegisterForm
            onRegistered={({ name }) => {
              setIsRegistering(false)
              setText(name)
            }}
            onCancel={() => setIsRegistering(false)}
          />
        </Dialog>
      )}
    </>
  )
}
