import { BookOpenText, Compass, LayoutDashboard, LogOut, UserRound } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Brand } from './Brand'

const navigation = [
  { to: '/', label: 'Jornada', icon: LayoutDashboard, end: true },
  { to: '/dietas', label: 'Minhas dietas', icon: BookOpenText },
  { to: '/receitas', label: 'Explorar fit', icon: Compass },
  { to: '/perfil', label: 'Perfil', icon: UserRound },
]

export function AppShell() {
  const { user, logout } = useAuth()

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <Brand />
        <div className="sidebar__quest-label">Sua jornada</div>
        <nav className="sidebar__nav">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
              <Icon size={20} /> <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar__profile">
          <div className="avatar">{user?.name.slice(0, 2).toUpperCase()}</div>
          <div><strong>{user?.name}</strong><span>Nível {user?.level}</span></div>
          <button className="icon-button" onClick={logout} aria-label="Sair"><LogOut size={18} /></button>
        </div>
      </aside>

      <main className="main-content"><Outlet /></main>

      <nav className="mobile-nav">
        {navigation.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => isActive ? 'active' : ''}>
            <Icon size={21} /><span>{label.split(' ')[0]}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
