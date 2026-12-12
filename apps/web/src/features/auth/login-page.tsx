import type { LoginResultDto } from '@dermacare/shared'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { FormEvent } from 'react'
import { Navigate } from 'react-router'
import { api, ApiError } from '../../shared/api.ts'
import { Button } from '../../shared/ui/button.tsx'
import { TextField } from '../../shared/ui/text-field.tsx'
import { setSession, useSession } from '../../shared/session.ts'
import './login-page.css'

export function LoginPage() {
  const session = useSession()
  const queryClient = useQueryClient()
  const login = useMutation({
    mutationFn: (credentials: object) =>
      api<LoginResultDto>('/auth/login', { method: 'POST', body: credentials }),
    onSuccess: (newSession) => {
      queryClient.clear()
      setSession(newSession)
    },
  })

  if (session) return <Navigate to="/" replace />

  const fields = login.error instanceof ApiError ? login.error.fields : {}

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    login.mutate(Object.fromEntries(new FormData(event.currentTarget)))
  }

  return (
    <main className="login">
      <title>Log in · DermaCare</title>
      <form className="login-card" onSubmit={submit} noValidate>
        <div>
          <p className="login-brand">DermaCare</p>
          <h1>Log in</h1>
        </div>

        {login.error && (
          <p role="alert" className="login-error">
            {login.error.message}
          </p>
        )}
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="username"
          errors={fields.email}
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          errors={fields.password}
        />
        <Button type="submit" variant="main" disabled={login.isPending}>
          {login.isPending ? 'Logging in…' : 'Log in'}
        </Button>

        <p className="login-note">
          This is a demo. The clinic, its staff and its patients are invented. Do not enter details
          of real people.
        </p>
      </form>
    </main>
  )
}
