import { Navigate, Route, Routes } from 'react-router'
import { LoginPage, RequireLogin } from './features/auth/index.ts'
import { BillingPage, BillPage } from './features/bills/index.ts'
import { PatientPage, PatientsPage } from './features/patients/index.ts'
import { PlanPage } from './features/plans/index.ts'
import { TodayPage } from './features/today/index.ts'
import { ComingPage } from './shared/layout/coming-page.tsx'
import { PageLayout } from './shared/layout/page-layout.tsx'

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireLogin />}>
        <Route element={<PageLayout />}>
          <Route path="/" element={<TodayPage />} />
          <Route path="/patients" element={<PatientsPage />} />
          <Route path="/patients/:id" element={<PatientPage />} />
          <Route path="/billing" element={<BillingPage />} />
          <Route path="/billing/:id" element={<BillPage />} />
          <Route path="/plans/:id" element={<PlanPage />} />
          <Route path="/overview" element={<ComingPage title="Overview" />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
