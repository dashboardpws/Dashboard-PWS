import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { useMatches } from '@tanstack/react-router'
import { logoutSession } from '@/lib/api/server-fns'
import type { AuthUser } from '@/lib/auth/auth'

interface AuthContextValue {
  user: AuthUser | null
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  logout: async () => {},
})

export function useAuth(): AuthContextValue {
  return useContext(AuthContext)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const ctxUser = useMatches({
    select: (matches) => {
      for (let i = matches.length - 1; i >= 0; i -= 1) {
        const user = (matches[i]!.context as { user?: AuthUser }).user
        if (user) return user
      }
      return null
    },
  })

  const [loggedOutUser, setLoggedOutUser] = useState<AuthUser | null>(null)

  const logout = useCallback(async () => {
    await logoutSession()
    setLoggedOutUser(ctxUser)
  }, [ctxUser])

  const user = ctxUser && ctxUser === loggedOutUser ? null : ctxUser
  const value = useMemo(() => ({ user, logout }), [user, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
