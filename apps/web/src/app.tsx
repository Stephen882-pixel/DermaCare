import { Navigate, Route, Routes } from 'react-router'
import { LoginPage, RequireLogin } from './features/auth/index.ts'
import { setSession, useSession } from './shared/session.ts'
import { Button } from './shared/ui/button.tsx'

function TodayPage() {
  const session = useSession()

  return (
    <main>
      <h1>Today</h1>
      <p>Logged in as {session?.user.name}</p>
      <Button onClick={() => setSession(null)}>Log out</Button>
    </main>
  )
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireLogin />}>
        <Route path="/" element={<TodayPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
