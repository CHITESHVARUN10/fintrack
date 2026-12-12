import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { FamilyMember, User } from '../types'
import { apiClient } from '../services/apiClient'
import { memberService, normalizeMember } from '../services/api'

interface AuthContextValue {
  user: User | null
  loading: boolean
  isAuthenticated: boolean
  members: FamilyMember[]
  activeMemberId: string
  setActiveMemberId: (id: string) => void
  activeMember: FamilyMember
  isAdmin: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  refreshSession: () => Promise<void>
  removeMember: (id: string) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

const SESSION_EVENT = 'fintrack-session-changed'

function notifyOtherTabs() {
  try {
    // Only a change notification crosses tabs. The server cookie proves identity.
    localStorage.setItem(SESSION_EVENT, crypto.randomUUID())
  } catch { /* A new tab still checks the server when storage is unavailable. */ }
}

// Backend user documents come back with Mongo `_id`; the frontend `User` type
// uses `id`. Normalize so all call sites keep working unchanged.
function normalizeUser(raw: unknown): User | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const id = (r.id ?? r._id) as string | undefined
  if (!id) return null
  return {
    id: String(id),
    name: (r.name as string) ?? '',
    email: (r.email as string) ?? '',
    role: (r.role as User['role']) ?? 'member',
    familyAccountId: r.familyAccountId ? String(r.familyAccountId) : '',
    isActive: (r.isActive as boolean) ?? true,
    createdAt: (r.createdAt as string) ?? '',
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessionVersion, setSessionVersion] = useState(0)
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [members, setMembers] = useState<FamilyMember[]>([])
  const [activeMemberId, setActiveMemberId] = useState<string>('')

  // If any authenticated API call comes back 401 (session expired/replaced),
  // drop the in-memory user so AuthGuard routes back to /login instead of
  // leaving pages silently unauthenticated. See apiClient interceptor.
  useEffect(() => {
    const onSessionExpired = () => {
      setUser(null)
      setMembers([])
      setActiveMemberId('')
    }
    window.addEventListener('fintrack:session-expired', onSessionExpired)
    return () =>
      window.removeEventListener('fintrack:session-expired', onSessionExpired)
  }, [])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== SESSION_EVENT) return
      setLoading(true)
      setSessionVersion(version => version + 1)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Check the session on mount and after sign-in changes in another tab via GET /api/auth/me, then load the
  // family member list for ANY member of a family (not admin-only) via /families/:id/members
  // so non-admin can also see the full household.
  useEffect(() => {
    let cancelled = false
    apiClient
      .get('/auth/me')
      .then((res) => {
        if (cancelled) return
        const u = normalizeUser(res.data?.user ?? res.data)
        setUser(u)
        if (u) {
          setActiveMemberId(u.id)
          if (u.familyAccountId) {
            // Prefer family-scoped members endpoint which is allowed for any ACTIVE member
            apiClient
              .get(`/families/${u.familyAccountId}/members`)
              .then((r2) => {
                if (cancelled) return
                const raw = r2.data?.members || []
                const normalized = raw.map((m: Record<string, unknown>) => normalizeMember(m))
                setMembers(normalized.length ? normalized : [u as FamilyMember])
              })
              .catch(() => {
                // Fallback: admin-only /members or just self
                if (u.role === 'admin') {
                  memberService
                    .list()
                    .then((list) => {
                      if (!cancelled) setMembers(list)
                    })
                    .catch(() => {
                      if (!cancelled) setMembers([u as FamilyMember])
                    })
                } else {
                  if (!cancelled) setMembers([u as FamilyMember])
                }
              })
          } else if (u.role === 'admin') {
            memberService
              .list()
              .then((list) => {
                if (!cancelled) setMembers(list)
              })
              .catch(() => {
                if (!cancelled) setMembers([u as FamilyMember])
              })
          } else {
            setMembers([u as FamilyMember])
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          setUser(null)
          setMembers([])
          setActiveMemberId('')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [sessionVersion])

  const login = async (email: string, password: string) => {
    const res = await apiClient.post('/auth/login', { email, password })
    notifyOtherTabs()
    const u = normalizeUser(res.data?.user ?? res.data)
    setUser(u)
    if (u) {
      setActiveMemberId(u.id)
      if (u.familyAccountId) {
        try {
          const r2 = await apiClient.get(`/families/${u.familyAccountId}/members`)
          const raw = (r2.data as { members?: Record<string, unknown>[] })?.members || []
          const normalized = raw.map((m) => normalizeMember(m))
          setMembers(normalized.length ? normalized : [u as FamilyMember])
        } catch {
          if (u.role === 'admin') {
            const list = await memberService.list().catch(() => [u as FamilyMember])
            setMembers(list)
          } else {
            setMembers([u as FamilyMember])
          }
        }
      } else if (u.role === 'admin') {
        const list = await memberService.list().catch(() => [u as FamilyMember])
        setMembers(list)
      } else {
        setMembers([u as FamilyMember])
      }
    }
  }

  const refreshSession = async () => {
    const response = await apiClient.get('/auth/me')
    const current = normalizeUser(response.data.user)
    setUser(current)
    if (!current) { setMembers([]); setActiveMemberId(''); return }
    setActiveMemberId(current.id)
    if (current.familyAccountId) {
      const family = await apiClient.get(`/families/${current.familyAccountId}/members`)
      setMembers((family.data.members || []).map(normalizeMember))
    } else setMembers([current])
  }

  const register = async (name: string, email: string, password: string) => {
    // Backend register does not create a session, so auto-login afterwards.
    await apiClient.post('/auth/register', { name, email, password })
    await login(email, password)
  }

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout')
      notifyOtherTabs()
    } finally {
      setUser(null)
      setMembers([])
      setActiveMemberId('')
      window.location.href = '/'
    }
  }

  const removeMember = async (id: string) => {
    await apiClient.delete(`/members/${id}`)
    setMembers((prev) => prev.filter((m) => m.id !== id))
  }

  const activeMember =
    members.find((m) => m.id === activeMemberId) ??
    (user as FamilyMember | null) ??
    members[0]

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        members,
        activeMemberId,
        setActiveMemberId,
        activeMember,
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        removeMember,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
