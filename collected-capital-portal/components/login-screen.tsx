"use client"

import type React from "react"

import { useAuth } from "@/context/auth-context"
import { useState } from "react"
import { login as apiLogin } from "@/lib/api-client"

export default function LoginScreen() {
  const { login } = useAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [rememberMe, setRememberMe] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      // Call backend API to authenticate
      const response = await apiLogin(email, password)

      // Update auth context with user info and role
      login(response.role, response.user, response.token)
    } catch (err: any) {
      setError(err.message || "Login failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header with logo */}
      <div className="border-b border-neutral-200 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center gap-3">
          <img src="/isotipo.svg" alt="Collected Capital" className="w-8 h-8" />
          <img src="/logo.png" alt="Collected Capital" className="h-6" />
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-neutral-200 bg-white p-8">
            <h1 className="text-3xl font-semibold text-black mb-2">Acceso Seguro</h1>
            <p className="text-sm text-neutral-600 mb-8">Acceso seguro y privado por rol</p>

            {/* Error message */}
            {error && (
              <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-xl">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            {/* Login form */}
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-black mb-2">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@example.com"
                  className="w-full rounded-xl border border-neutral-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                  aria-label="Email address"
                  required
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-black mb-2">
                  Contraseña
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="demo1234"
                  className="w-full rounded-xl border border-neutral-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                  aria-label="Password"
                  required
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-neutral-200 cursor-pointer"
                    aria-label="Remember me"
                  />
                  <span className="text-sm text-neutral-600">Recordarme</span>
                </label>
                <a href="#" className="text-sm text-neutral-600 hover:text-black transition-colors">
                  ¿Olvidaste tu contraseña?
                </a>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-6 bg-black text-white py-2.5 rounded-xl font-medium text-sm hover:bg-neutral-900 transition-colors focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Sign in"
              >
                {isLoading ? "Ingresando..." : "Ingresar"}
              </button>
            </form>

            {/* Demo credentials hint */}
            <div className="mt-6 pt-6 border-t border-neutral-200">
              <p className="text-xs text-neutral-600 mb-2">Credenciales de demostración:</p>
              <div className="space-y-1 text-xs text-neutral-500">
                <p>Asesora: asesora@collected.capital / demo1234</p>
                <p>Cliente: cliente@trace.com / demo1234</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-neutral-200 px-6 py-6 text-center">
        <p className="text-xs text-neutral-600">© Collected Capital 2025 — Financial Intelligence Portal</p>
      </div>
    </div>
  )
}
