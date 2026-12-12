import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export function PublicAccountLink({ className, signup = false, signupLabel = 'Get started free', children }: {
  className: string
  signup?: boolean
  signupLabel?: string
  children?: ReactNode
}) {
  const { loading, isAuthenticated } = useAuth()
  if (loading) return <span className={className} aria-busy="true">Checking session…</span>
  const destination = isAuthenticated ? '/dashboard' : signup ? '/register' : '/login'
  const label = isAuthenticated ? 'Dashboard' : signup ? signupLabel : 'Log in'
  return <Link to={destination} className={className}>{label}{children}</Link>
}
