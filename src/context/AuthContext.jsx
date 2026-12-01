import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { subscribeToAuth } from '../services/authService.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => subscribeToAuth((nextUser) => {
    setUser(nextUser)
    setLoading(false)
  }, () => {
    setUser(null)
    setLoading(false)
  }), [])

  const value = useMemo(() => ({ user, loading }), [user, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
