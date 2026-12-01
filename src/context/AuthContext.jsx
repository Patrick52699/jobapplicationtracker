import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { subscribeToAuth } from '../services/authService.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = subscribeToAuth((nextUser) => {
      setUser(nextUser)
      setLoading(false)
    }, () => {
      setUser(null)
      setLoading(false)
    })
    const syncDemoSession = () => setUser(JSON.parse(localStorage.getItem('trackr-demo-user') || 'null'))
    window.addEventListener('trackr-auth-change', syncDemoSession)
    return () => {
      unsubscribe()
      window.removeEventListener('trackr-auth-change', syncDemoSession)
    }
  }, [])

  const value = useMemo(() => ({ user, loading }), [user, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
