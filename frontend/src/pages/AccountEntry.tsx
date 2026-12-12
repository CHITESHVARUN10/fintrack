import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LoadingBlock } from '../components/ui/PageHeader'
import { PasswordInput } from '../components/ui/PasswordInput'
import './account-entry.css'

function LedgerBook({ open }: { open: boolean }) {
  return (
    <svg className="account-book" viewBox="0 0 420 305" aria-hidden="true">
      <defs>
        <pattern id="book-hatch" width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="m-1 1 2-2M0 5 5 0m-1 6 2-2" stroke="#191918" strokeWidth="1.4" />
        </pattern>
      </defs>
      <g transform="matrix(.97 -.29 .46 .82 48 106)" stroke="#191918" strokeWidth="3" strokeLinejoin="round">
        <rect x="10" y="28" width="239" height="186" fill="url(#book-hatch)" stroke="none" />
        <g className="book-body">
          <rect y="16" width="242" height="187" fill="#ff916e" />
          <path d="M4 8h235v188H4z" fill="#fff9df" />
          <path d="M9 185h224m-220 5h217" fill="none" strokeWidth="1" />
          <rect width="242" height="183" fill={open ? '#c1adff' : '#ffea57'} />
          <path d="M0 0h29v183H0z" fill="#191918" />
          {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M7 ${15 + 21*i}h12`} stroke="#fff9df" strokeWidth="2" />)}
          <rect x="49" y="24" width="164" height="46" fill="#fff9df" />
          <text x="61" y="55" fontSize="23" fontWeight="bold" fontFamily="monospace" fill="#191918" stroke="none">FINSTACK</text>
          <path d="M50 117h62m-62 10h80m-80 10h48" fill="none" strokeWidth="2" />
          <circle cx="181" cy="125" r="28" fill="#191918" />
          <circle cx="178" cy="121" r="28" fill={open ? '#ffea57' : '#c1adff'} />
          <path d="M166 109h24m-24 7h24m-19-7c16 0 16 17-3 17l14 12" fill="none" strokeWidth="3.5" />
        </g>
      </g>
    </svg>
  )
}

export function AccountEntry({ mode }: { mode: 'login' | 'register' }) {
  const signup = mode === 'register'
  const { login, register, loading, isAuthenticated } = useAuth()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const title = signup ? 'Create an account' : 'Welcome back'
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return
    const values = new FormData(event.currentTarget)
    const email = String(values.get('email'))
    const password = String(values.get('password'))
    setError('')
    setPending(true)
    try {
      if (signup) await register(String(values.get('name')), email, password)
      else await login(email, password)
    } catch (err: unknown) {
      const data = (err as { response?: { data?: { error?: string; details?: string[] } } })?.response?.data
      setError(data?.error ? [data.error, data.details?.join(', ')].filter(Boolean).join(': ') : `${signup ? 'Registration' : 'Login'} failed. Please try again.`)
      setPending(false)
    }
  }
  if (loading) return <LoadingBlock label="Checking your session…" />
  if (isAuthenticated) return <Navigate to="/dashboard" replace />
  return <div className={`account-page account-${mode}`}>
    <header className="account-nav">
      <Link to="/" className="account-brand" aria-label="FinStack home"><img src="/finstack-logo.png" alt="" width="36" height="36" />FinStack</Link>
      <Link to="/docs">Docs <span aria-hidden="true">↗</span></Link>
    </header>
    <main className="account-main">
      <div className="account-margins" aria-hidden="true">
        {[false, true].map(right => <svg key={String(right)} className={right ? 'margin-right' : 'margin-left'} viewBox="0 0 220 540" fill="none">
          <path className="margin-path" d="M-15 460 45 400V335L113 267V179L168 124V74L230 12" />
          <path className="margin-dashes" d="M-15 460 45 400V335L113 267V179L168 124V74L230 12" />
          <g className="margin-coins" transform="translate(61 318) rotate(-14)">
            {[20,10,0].map((y,i) => <g key={y} transform={`translate(0 ${y})`} stroke="currentColor" strokeWidth="2">
              <path d="M-28 0v6c0 15 56 15 56 0V0" fill={i === 1 ? '#c1adff' : '#ffea57'} /><ellipse rx="28" ry="11" fill="#ffea57" />
            </g>)}
            <path d="m-8 0 6 4 12-7" stroke="currentColor" strokeWidth="2" />
          </g>
          <path d="M162 124h12m-6-6v12M39 400h12m-6-6v12" stroke="currentColor" />
        </svg>)}
      </div>
      <div className="account-spread">
        <aside className="account-cover">
          <h2>{signup ? <>Start a<br />fresh ledger.</> : <>Back to<br />your stack.</>}</h2>
          <LedgerBook open={signup} />
          <div className="account-imprint"><span>FinStack</span><span>Personal &amp; family finance</span></div>
        </aside>
        <section className="account-form-side">
          <form className="account-form" onSubmit={submit}>
            <h1>{title}</h1>
            <p>{signup ? 'Bring your income, spending and investments together.' : 'Log in to your FinStack account.'}</p>
            {error && <div className="account-error" role="alert">{error}</div>}
            {signup && <div className="account-field"><label htmlFor="register-name">Full name</label><input id="register-name" name="name" autoComplete="name" placeholder="Your full name" required /></div>}
            <div className="account-field"><label htmlFor={`${mode}-email`}>Email address</label><input id={`${mode}-email`} name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></div>
            <div className="account-field"><label htmlFor={`${mode}-password`}>Password</label><PasswordInput id={`${mode}-password`} name="password" autoComplete={signup ? 'new-password' : 'current-password'} placeholder={signup ? 'At least 6 characters' : 'Enter your password'} minLength={signup ? 6 : undefined} required /></div>
            <button className="account-submit" disabled={pending}>{pending ? (signup ? 'Creating account…' : 'Logging in…') : (signup ? 'Create account' : 'Log in')}<span aria-hidden="true">→</span></button>
            <div className="account-switch">{signup ? 'Already have an account?' : 'New to FinStack?'}{' '}<Link to={signup ? '/login' : '/register'}>{signup ? 'Log in' : 'Create an account'}</Link></div>
            {!signup && <small>Have an invite? Open the activation link in your email.</small>}
          </form>
        </section>
      </div>
    </main>
    <footer className="account-footer"><span>© 2026 FinStack Inc.</span><nav aria-label="Legal"><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></nav></footer>
  </div>
}
