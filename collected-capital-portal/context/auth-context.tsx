"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"

export type UserRole = "advisor" | "client"

interface User {
  id: string
  name: string
  email: string
  company?: string
}

interface AuthContextType {
  user: User | null
  role: UserRole | null
  token: string | null
  login: (role: UserRole, user?: User, token?: string) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [role, setRole] = useState<UserRole | null>(null)
  const [token, setToken] = useState<string | null>(null)

  // Load from localStorage on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('user')
    const storedRole = localStorage.getItem('role')
    const storedToken = localStorage.getItem('token')

    if (storedUser && storedRole && storedToken) {
      setUser(JSON.parse(storedUser))
      setRole(storedRole as UserRole)
      setToken(storedToken)
    }
  }, [])

  const login = (selectedRole: UserRole, userData?: User, userToken?: string) => {
    // If user data is provided (from API), use it
    if (userData && userToken) {
      setUser(userData)
      setRole(selectedRole)
      setToken(userToken)

      // Store in localStorage for persistence
      localStorage.setItem('user', JSON.stringify(userData))
      localStorage.setItem('role', selectedRole)
      localStorage.setItem('token', userToken)
    } else {
      // Fallback to mock data (for backward compatibility)
      if (selectedRole === "advisor") {
        setUser({
          id: "1",
          name: "María García",
          email: "maria@collectedcapital.com",
          company: "Collected Capital",
        })
      } else {
        setUser({
          id: "2",
          name: "Juan Pérez",
          email: "juan@traceperu.com",
          company: "TRACE PERÚ S.A.C.",
        })
      }
      setRole(selectedRole)
    }
  }

  const logout = () => {
    setUser(null)
    setRole(null)
    setToken(null)

    // Clear localStorage
    localStorage.removeItem('user')
    localStorage.removeItem('role')
    localStorage.removeItem('token')
  }

  return <AuthContext.Provider value={{ user, role, token, login, logout }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within AuthProvider")
  }
  return context
}
