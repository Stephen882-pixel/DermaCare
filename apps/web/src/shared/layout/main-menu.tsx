import { NavLink } from 'react-router'
import { setSession, useSession } from '../session.ts'
import { Icon, type IconName } from '../ui/icon.tsx'

const pages: { path: string; label: string; icon: IconName }[] = [
  { path: '/', label: 'Today', icon: 'calendar' },
  { path: '/patients', label: 'Patients', icon: 'people' },
  { path: '/billing', label: 'Billing', icon: 'receipt' },
  { path: '/overview', label: 'Overview', icon: 'chart' },
]

export function MainMenu() {
  const session = useSession()

  return (
    <nav className="menu" aria-label="Main">
      <p className="menu-brand">DermaCare</p>
      <ul className="menu-links">
        {pages.map(({ path, label, icon }) => (
          <li key={path}>
            <NavLink to={path} className="menu-item">
              <Icon name={icon} />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className="menu-user">
        <p>
          <strong>{session?.user.name}</strong>
          <span>Front desk</span>
        </p>
        <button type="button" className="menu-item" onClick={() => setSession(null)}>
          Log out
        </button>
      </div>
    </nav>
  )
}
