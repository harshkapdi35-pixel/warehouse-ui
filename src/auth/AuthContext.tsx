import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { apiFetch } from '../api/client'
import type { Role, User } from '../types'

interface AuthState {
  token: string | null
  user: User | null
  loading: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => void
  hasRole: (...roles: Role[]) => boolean
}

const AuthContext = createContext<AuthState | undefined>(undefined)
const TOKEN_KEY = 'wms_access_token'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_KEY),
  )
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setUser(null)
  }, [])

  const refreshMe = useCallback(
    async (accessToken: string) => {
      const me = await apiFetch<User>('/api/auth/me/', {}, accessToken)
      setUser(me)
    },
    [],
  )

  useEffect(() => {
    let cancelled = false
    async function boot() {
      if (!token) {
        setLoading(false)
        return
      }
      try {
        await refreshMe(token)
      } catch {
        if (!cancelled) logout()
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void boot()
    return () => {
      cancelled = true
    }
  }, [token, refreshMe, logout])

  const login = useCallback(
    async (username: string, password: string) => {
      const data = await apiFetch<{ access: string }>('/api/auth/login/', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      })
      localStorage.setItem(TOKEN_KEY, data.access)
      setToken(data.access)
      await refreshMe(data.access)
    },
    [refreshMe],
  )

  const hasRole = useCallback(
    (...roles: Role[]) => (user ? roles.includes(user.role) : false),
    [user],
  )

  const value = useMemo(
    () => ({ token, user, loading, login, logout, hasRole }),
    [token, user, loading, login, logout, hasRole],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
