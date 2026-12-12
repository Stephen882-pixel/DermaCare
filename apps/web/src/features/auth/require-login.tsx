import { Navigate, Outlet } from 'react-router'
import { useSession } from '../../shared/session.ts'

export function RequireLogin() {
  return useSession() ? <Outlet /> : <Navigate to="/login" replace />
}
