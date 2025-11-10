"use client"

import { useAuth } from "@/context/auth-context"
import LoginScreen from "@/components/login-screen"
import AdvisorDashboard from "@/components/advisor/dashboard"
import ClientPortal from "@/components/client/portal"

export default function Home() {
  const { user, role } = useAuth()

  if (!user) {
    return <LoginScreen />
  }

  if (role === "advisor") {
    return <AdvisorDashboard />
  }

  if (role === "client") {
    return <ClientPortal />
  }

  return null
}
