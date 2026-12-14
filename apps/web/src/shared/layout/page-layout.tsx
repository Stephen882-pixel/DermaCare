import { Outlet } from 'react-router'
import { AssistantPanel } from '../../features/assistant/index.ts'
import { clinicApp } from '../../features/clinic-assistant/index.ts'
import { useLiveChanges } from '../use-live-changes.ts'
import { MainMenu } from './main-menu.tsx'
import './page-layout.css'

export function PageLayout() {
  useLiveChanges()

  return (
    <div className="layout">
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <MainMenu />
      <main id="content" className="content" tabIndex={-1}>
        <Outlet />
      </main>
      <AssistantPanel app={clinicApp} />
    </div>
  )
}
