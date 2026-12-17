import { createContext, useContext, useEffect, useState } from 'react'
import { api, clearToken, setToken } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadMe() {
      try {
        const data = await api.me()
        setUser(data.usuario)
        setProfile(data.usuario)
      } catch {
        clearToken()
        setUser(null)
        setProfile(null)
      } finally {
        setLoading(false)
      }
    }

    loadMe()
  }, [])

  async function login(email, senha) {
    const data = await api.login(email, senha)
    setToken(data.token)
    setUser(data.usuario)
    setProfile(data.usuario)
    return data
  }

  async function logout() {
    clearToken()
    setUser(null)
    setProfile(null)
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider')
  return ctx
}
