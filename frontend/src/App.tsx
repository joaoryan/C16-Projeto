import { Navigate, Route, Routes } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import { useAuth } from './context/AuthContext'
import { AppShell } from './components/AppShell'
import { DashboardPage } from './pages/DashboardPage'
import { DietsPage } from './pages/DietsPage'
import { FitRecipesPage } from './pages/FitRecipesPage'
import { LoginPage } from './pages/LoginPage'
import { ProfilePage } from './pages/ProfilePage'

function ProtectedLayout() {
  const { user, loading } = useAuth()
  if (loading) return <div className="full-loader"><LoaderCircle className="spin" /> Carregando sua jornada...</div>
  if (!user) return <Navigate to="/login" replace />
  return <AppShell />
}

export default function App() {
  const { user } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route element={<ProtectedLayout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/dietas" element={<DietsPage />} />
        <Route path="/receitas" element={<FitRecipesPage />} />
        <Route path="/perfil" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
