import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from '../services/api'
import type { User } from '../types'

type AuthContextValue = {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (data: { name: string; email: string; password: string; goal: string }) => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  async function refreshUser() {
    const profile = await api<User>('/users/me')
    setUser(profile)
  }

  useEffect(() => {
    if (!localStorage.getItem('dietquest_token')) {
      setLoading(false)
      return
    }
    refreshUser()
      .catch(() => localStorage.removeItem('dietquest_token'))
      .finally(() => setLoading(false))
  }, [])

  async function login(email: string, password: string) {
    const response = await api<{ access_token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    localStorage.setItem('dietquest_token', response.access_token)
    setUser(response.user)
  }

  async function register(data: { name: string; email: string; password: string; goal: string }) {
    await api<User>('/auth/register', { method: 'POST', body: JSON.stringify(data) })
    await login(data.email, data.password)
  }

  function logout() {
    localStorage.removeItem('dietquest_token')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider')
  return context
}
