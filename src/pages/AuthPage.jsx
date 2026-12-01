import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { LoadingScreen } from '../components/ui.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { firebaseConfigured } from '../services/firebase.js'
import { DEMO_ACCOUNTS, DEMO_ADMIN_CODE, signIn, signUp } from '../services/authService.js'
import { homePathFor } from '../lib/helpers.js'

const ROLE_COPY = {
  applicant: { title: 'Applicant', icon: 'user', hint: 'Browse jobs, answer screening questions, and see your score.' },
  admin: { title: 'Admin', icon: 'shield', hint: 'Post jobs, write screening questions, and review applicants.' },
}

export default function AuthPage() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [role, setRole] = useState('applicant')
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '', adminCode: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (loading) return <LoadingScreen />
  if (user?.role && !busy) return <Navigate to={homePathFor(user.role)} replace />

  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value })

  function chooseRole(nextRole) {
    setRole(nextRole)
    setError('')
  }

  function fillDemo() {
    const account = DEMO_ACCOUNTS.find((item) => item.role === role)
    setCreating(false)
    setError('')
    setForm({ ...form, email: account.email, password: account.password })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    const email = form.email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Enter a valid email address.')
    if (form.password.length < 6) return setError('Your password must be at least 6 characters.')
    if (creating && !form.name.trim()) return setError('Please enter your name.')
    if (creating && role === 'admin' && !firebaseConfigured && !form.adminCode.trim()) return setError('Enter the admin access code.')
    setBusy(true)
    try {
      const profile = creating
        ? await signUp({ displayName: form.name.trim(), email, password: form.password, role, adminCode: form.adminCode })
        : await signIn(email, form.password, role)
      navigate(homePathFor(profile.role), { replace: true })
    } catch (reason) {
      setError(reason.message || 'We could not sign you in. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-aside">
        <Link className="brand brand-light" to="/login"><span className="brand-mark"><Icon name="briefcase" size={19} /></span> trackr<span className="brand-period">.</span></Link>
        <div className="auth-promo">
          <span className="eyebrow eyebrow-light">HIRING, MADE CLEAR</span>
          <h1>Apply with confidence.<br />Hire with clarity.</h1>
          <p>Admins post roles with screening questions. Applicants answer them and see their score instantly.</p>
          <div className="promo-card">
            <div className="promo-card-top"><span className="promo-logo">N</span><div><b>Frontend Developer</b><span>Northwind Labs · Remote</span></div><span className="status-pill status-shortlisted">Shortlisted</span></div>
            <div className="promo-progress"><span style={{ width: '75%' }} /></div>
            <div className="promo-caption"><span>Screening score</span><b>3 of 4 correct · 75%</b></div>
          </div>
        </div>
        <div className="aside-footer"><span>Fair, simple, and transparent hiring.</span><span>© 2026 trackr</span></div>
      </section>
      <section className="auth-main">
        <div className="auth-box">
          <span className="eyebrow">WELCOME TO TRACKR</span>
          <h2>{creating ? 'Create your account' : 'Sign in to continue'}</h2>
          <p className="auth-subtitle">Choose how you want to use trackr.</p>

          <div className="role-switch" role="group" aria-label="Account type">
            {Object.entries(ROLE_COPY).map(([key, copy]) => (
              <button key={key} type="button" aria-pressed={role === key} onClick={() => chooseRole(key)}>
                <Icon name={copy.icon} size={16} /> {copy.title}
              </button>
            ))}
          </div>
          <p className="role-hint">{ROLE_COPY[role].hint}</p>

          {!firebaseConfigured && (
            <div className="demo-notice">
              <span className="demo-dot" />
              <span>
                <b>Demo mode</b> — data stays in this browser.{' '}
                <button type="button" className="inline-link" onClick={fillDemo}>Fill the demo {ROLE_COPY[role].title.toLowerCase()} login</button>
                {role === 'admin' && <> · New admin code: <code>{DEMO_ADMIN_CODE}</code></>}
              </span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {creating && <label>Your name<input name="name" autoComplete="name" value={form.name} onChange={change} placeholder="e.g. Alex Morgan" /></label>}
            <label>Email address<input name="email" type="email" autoComplete="email" value={form.email} onChange={change} placeholder="you@example.com" /></label>
            <label>Password<input name="password" type="password" autoComplete={creating ? 'new-password' : 'current-password'} value={form.password} onChange={change} placeholder="At least 6 characters" /></label>
            {creating && role === 'admin' && !firebaseConfigured && (
              <label>Admin access code<input name="adminCode" value={form.adminCode} onChange={change} placeholder="Provided by your team" autoComplete="off" /></label>
            )}
            {creating && role === 'admin' && firebaseConfigured && (
              <p className="role-hint">Admin sign-up only works for emails pre-approved in the Firestore <code>admins</code> collection.</p>
            )}
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button-primary auth-submit" type="submit" disabled={busy}>
              {busy ? 'One moment…' : `${creating ? 'Create' : 'Sign in as'} ${creating ? `${ROLE_COPY[role].title.toLowerCase()} account` : ROLE_COPY[role].title.toLowerCase()}`}
              <Icon name="arrow" size={17} />
            </button>
          </form>
          <p className="auth-switch">{creating ? 'Already have an account?' : 'New to trackr?'} <button type="button" onClick={() => { setCreating(!creating); setError('') }}>{creating ? 'Sign in' : 'Create an account'}</button></p>
        </div>
        <div className="auth-mobile-brand"><span className="brand-mark"><Icon name="briefcase" size={18} /></span> trackr<span className="brand-period">.</span></div>
      </section>
    </main>
  )
}
