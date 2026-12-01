import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes, useNavigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import { firebaseConfigured } from './services/firebase.js'
import { signIn, signOut, signUp } from './services/authService.js'
import {
  createApplication,
  deleteApplication,
  subscribeToApplications,
  updateApplication,
} from './services/applicationService.js'
import './App.css'

const ApplicationContext = createContext(null)

const Icon = ({ name, size = 20 }) => {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    briefcase: <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    chart: <><path d="M4 19V5M4 19h17M8 15l4-4 3 2 5-7" /><path d="M16 6h4v4" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4 4" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    filter: <><path d="M4 7h16M7 12h10M10 17h4" /><circle cx="8" cy="7" r="2" fill="currentColor" stroke="none" /><circle cx="15" cy="12" r="2" fill="currentColor" stroke="none" /></>,
    edit: <><path d="m14 5 5 5M4 20l4.5-1 11-11a2.1 2.1 0 0 0-3-3l-11 11L4 20Z" /></>,
    trash: <><path d="M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    external: <><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6" /></>,
    briefcaseSmall: <><rect x="3" y="6" width="18" height="15" rx="2" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18" /></>,
  }
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name] || paths.grid}</svg>
}

function useApplications() {
  const value = useContext(ApplicationContext)
  if (!value) throw new Error('useApplications must be used inside ApplicationProvider')
  return value
}

function ApplicationProvider({ children }) {
  const { user } = useAuth()
  const [snapshot, setSnapshot] = useState({ uid: null, applications: [], loading: true, error: '' })

  useEffect(() => {
    if (!user) return undefined
    return subscribeToApplications(user.uid, (items) => {
      setSnapshot({ uid: user.uid, applications: items, loading: false, error: '' })
    }, (reason) => {
      setSnapshot({ uid: user.uid, applications: [], loading: false, error: reason.message || 'Could not load your applications.' })
    })
  }, [user])

  const currentSnapshot = user && snapshot.uid === user.uid ? snapshot : null

  const actions = useMemo(() => ({
    async save(application) {
      if (application.id) await updateApplication(user.uid, application.id, application)
      else await createApplication(user.uid, application)
    },
    async remove(id) {
      await deleteApplication(user.uid, id)
    },
  }), [user])

  return <ApplicationContext.Provider value={{ applications: currentSnapshot?.applications || [], loading: user ? currentSnapshot?.loading ?? true : false, error: currentSnapshot?.error || '', ...actions }}>{children}</ApplicationContext.Provider>
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <LoadingScreen />
  return user ? children : <Navigate to="/login" replace />
}

function LoadingScreen() {
  return <main className="loading-screen"><span className="spinner" /><span>Getting your workspace ready…</span></main>
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          <Route path="/" element={<ProtectedRoute><ApplicationProvider><AppShell /></ApplicationProvider></ProtectedRoute>}>
            <Route index element={<DashboardPage />} />
            <Route path="applications" element={<ApplicationsPage />} />
            <Route path="insights" element={<InsightsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

function AuthPage() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (loading) return <LoadingScreen />
  if (user) return <Navigate to="/" replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setError('Your password must be at least 6 characters.')
      return
    }
    if (creating && !name.trim()) {
      setError('Please enter your name.')
      return
    }
    setBusy(true)
    try {
      if (creating) await signUp(name.trim(), email.trim(), password)
      else await signIn(email.trim(), password)
      navigate('/', { replace: true })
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
          <span className="eyebrow eyebrow-light">YOUR NEXT CHAPTER STARTS HERE</span>
          <h1>Make your next move<br />your best one.</h1>
          <p>One calm, clear place to keep every opportunity moving forward.</p>
          <div className="promo-card">
            <div className="promo-card-top"><span className="promo-logo">S</span><div><b>Senior Product Designer</b><span>Stripe · Remote</span></div><span className="status-pill status-interview">Interview</span></div>
            <div className="promo-progress"><span /></div>
            <div className="promo-caption"><span>Application progress</span><b>3 of 4 steps</b></div>
          </div>
        </div>
        <div className="aside-footer"><span>Thoughtful job searching, made simpler.</span><span>© 2026 trackr</span></div>
      </section>
      <section className="auth-main">
        <div className="auth-box">
          <span className="eyebrow">WELCOME TO TRACKR</span>
          <h2>{creating ? 'Create your account' : 'Good to see you again'}</h2>
          <p className="auth-subtitle">{creating ? 'Start organizing your job search today.' : 'Sign in to pick up right where you left off.'}</p>
          {!firebaseConfigured && <div className="demo-notice"><span className="demo-dot" /><span><b>Demo mode</b> — use any valid email and a password of 6+ characters. Your data stays in this browser.</span></div>}
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {creating && <label>Your name<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Alex Morgan" /></label>}
            <label>Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
            <label>Password<input type="password" autoComplete={creating ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" minLength={6} /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? 'One moment…' : creating ? 'Create account' : 'Sign in'}<Icon name="arrow" size={17} /></button>
          </form>
          <p className="auth-switch">{creating ? 'Already have an account?' : 'New to trackr?'} <button type="button" onClick={() => { setCreating(!creating); setError('') }}>{creating ? 'Sign in' : 'Create an account'}</button></p>
          <div className="auth-note"><Icon name="check" size={15} /> Your applications are private to you</div>
        </div>
        <div className="auth-mobile-brand"><span className="brand-mark"><Icon name="briefcase" size={18} /></span> trackr<span className="brand-period">.</span></div>
      </section>
    </main>
  )
}

function AppShell() {
  const { user } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const initials = (user?.displayName || user?.email || 'A').split(/[\s@.]/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('')

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await signOut()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="workspace">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <Link to="/" className="brand"><span className="brand-mark"><Icon name="briefcase" size={19} /></span> trackr<span className="brand-period">.</span></Link>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          <NavLink to="/" end onClick={() => setMenuOpen(false)}><Icon name="grid" size={18} /> Overview</NavLink>
          <NavLink to="/applications" onClick={() => setMenuOpen(false)}><Icon name="briefcase" size={18} /> Applications</NavLink>
          <NavLink to="/insights" onClick={() => setMenuOpen(false)}><Icon name="chart" size={18} /> Insights</NavLink>
        </nav>
        <div className="sidebar-tip">
          <span className="tip-icon"><Icon name="calendar" size={17} /></span>
          <b>Small steps add up.</b>
          <p>Keep your momentum. A little progress each day goes a long way.</p>
          <Link to="/applications" onClick={() => setMenuOpen(false)}>View your pipeline <Icon name="arrow" size={14} /></Link>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-avatar">{initials}</div>
          <div className="sidebar-user"><b>{user?.displayName || user?.email?.split('@')[0]}</b><span>{firebaseConfigured ? 'Personal workspace' : 'Local demo account'}</span></div>
          <button className="icon-button logout-button" type="button" onClick={handleSignOut} disabled={signingOut} aria-label="Sign out" title="Sign out"><Icon name="logout" size={18} /></button>
        </div>
      </aside>
      {menuOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <div className="workspace-main">
        <header className="topbar">
          <button className="mobile-menu icon-button" type="button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation"><span className="menu-lines" /></button>
          <div className="breadcrumb"><span>Workspace</span><Icon name="chevron" size={14} /><b>My job search</b></div>
          <div className="topbar-right">
            {!firebaseConfigured && <span className="mode-tag"><span className="demo-dot" /> Demo mode</span>}
            <button className="icon-button notification-button" type="button" aria-label="Notifications"><Icon name="bell" size={19} /><i /></button>
            <button className="topbar-avatar" type="button" onClick={() => setShowProfile(!showProfile)} aria-label="Account options">{initials}</button>
            {showProfile && <div className="profile-popover"><b>{user?.displayName || user?.email}</b><span>{firebaseConfigured ? 'Firebase account' : 'Local demo account'}</span><button onClick={handleSignOut}><Icon name="logout" size={15} /> Sign out</button></div>}
          </div>
        </header>
        <main className="page-content"><Outlet /></main>
      </div>
    </div>
  )
}

function DashboardPage() {
  const { applications, loading, error } = useApplications()
  const navigate = useNavigate()
  const [modal, setModal] = useState(null)
  const interviewCount = applications.filter((item) => item.status === 'Interview').length
  const offerCount = applications.filter((item) => item.status === 'Offer').length
  const activeCount = applications.filter((item) => ['Applied', 'Interview'].includes(item.status)).length
  const responseRate = applications.length ? Math.round((applications.filter((item) => item.status !== 'Applied').length / applications.length) * 100) : 0
  const recent = [...applications].sort((a, b) => b.dateApplied.localeCompare(a.dateApplied)).slice(0, 5)

  return (
    <>
      <div className="welcome-row">
        <div><span className="eyebrow">{formatToday()}</span><h1>Your search, <span>in motion.</span></h1><p>A little clarity for wherever your next step takes you.</p></div>
        <button className="button button-primary" type="button" onClick={() => setModal({})}><Icon name="plus" size={18} /> Add application</button>
      </div>
      {error && <div className="error-banner" role="alert">{error}</div>}
      <section className="stats-grid" aria-label="Application statistics">
        <StatCard label="Total applications" value={loading ? '—' : applications.length} note="Opportunities in your pipeline" icon="briefcase" tone="blue" />
        <StatCard label="In progress" value={loading ? '—' : activeCount} note="Applied or interviewing" icon="clock" tone="amber" />
        <StatCard label="Interviews" value={loading ? '—' : interviewCount} note="Conversations underway" icon="calendar" tone="purple" />
        <StatCard label="Offers" value={loading ? '—' : offerCount} note={`${responseRate}% response rate`} icon="check" tone="green" />
      </section>
      <div className="dashboard-grid">
        <section className="panel recent-panel">
          <div className="panel-heading"><div><h2>Recent applications</h2><p>The latest opportunities you’re tracking</p></div><Link className="text-link" to="/applications">View all <Icon name="arrow" size={15} /></Link></div>
          <ApplicationsTable items={recent} loading={loading} onEdit={(item) => setModal(item)} compact />
        </section>
        <section className="panel momentum-panel">
          <div className="panel-heading"><div><h2>Your momentum</h2><p>Keep showing up for your goals</p></div><span className="panel-icon"><Icon name="chart" size={17} /></span></div>
          <MomentumChart applications={applications} />
          <div className="momentum-footer"><span><i className="legend-dot" />Applications sent</span><b>{applications.length} total</b></div>
          <div className="next-step"><span className="next-step-icon"><Icon name="check" size={16} /></span><div><b>One step at a time</b><p>Follow up on an application to keep the conversation going.</p></div><Icon name="chevron" size={17} /></div>
        </section>
      </div>
      <section className="bottom-callout">
        <div className="callout-illustration"><Icon name="briefcaseSmall" size={25} /></div>
        <div><b>Every great opportunity starts somewhere.</b><p>Capture the details now, and keep your focus on what comes next.</p></div>
        <button type="button" onClick={() => navigate('/applications')}>Explore your pipeline <Icon name="arrow" size={15} /></button>
      </section>
      {modal && <ApplicationModal application={modal.id ? modal : null} onClose={() => setModal(null)} />}
    </>
  )
}

function ApplicationsPage() {
  const { applications, loading, error, remove } = useApplications()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All statuses')
  const [modal, setModal] = useState(null)
  const [notice, setNotice] = useState('')
  const filtered = applications.filter((item) => {
    const matchesText = `${item.company} ${item.role} ${item.location || ''}`.toLowerCase().includes(query.toLowerCase())
    return matchesText && (statusFilter === 'All statuses' || item.status === statusFilter)
  }).sort((a, b) => b.dateApplied.localeCompare(a.dateApplied))

  async function handleDelete(item) {
    if (!window.confirm(`Delete your ${item.role} application at ${item.company}? This cannot be undone.`)) return
    try {
      await remove(item.id)
      setNotice('Application deleted.')
      window.setTimeout(() => setNotice(''), 2600)
    } catch (reason) {
      setNotice(reason.message || 'Could not delete the application.')
    }
  }

  return (
    <>
      <div className="page-title-row">
        <div><span className="eyebrow">YOUR PIPELINE</span><h1>Applications</h1><p>Keep every opportunity, update, and next step in one place.</p></div>
        <button className="button button-primary" type="button" onClick={() => setModal({})}><Icon name="plus" size={18} /> Add application</button>
      </div>
      {(error || notice) && <div className={error ? 'error-banner' : 'success-banner'} role="status">{error || notice}</div>}
      <section className="panel applications-panel">
        <div className="application-tools">
          <div className="application-count"><b>{applications.length}</b> {applications.length === 1 ? 'application' : 'applications'}<span> · </span>{filtered.length} shown</div>
          <div className="tool-controls">
            <label className="search-field"><Icon name="search" size={17} /><input type="search" aria-label="Search applications" placeholder="Search company or role…" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
            <label className="filter-field"><Icon name="filter" size={16} /><select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All statuses</option>{['Applied', 'Interview', 'Offer', 'Rejected'].map((status) => <option key={status}>{status}</option>)}</select></label>
          </div>
        </div>
        <ApplicationsTable items={filtered} loading={loading} onEdit={setModal} onDelete={handleDelete} />
      </section>
      {modal && <ApplicationModal application={modal.id ? modal : null} onClose={() => setModal(null)} />}
    </>
  )
}

function InsightsPage() {
  const { applications, loading } = useApplications()
  const sent = applications.length
  const interviews = applications.filter((item) => item.status === 'Interview').length
  const offers = applications.filter((item) => item.status === 'Offer').length
  const response = sent ? Math.round(((interviews + offers + applications.filter((item) => item.status === 'Rejected').length) / sent) * 100) : 0
  return (
    <>
      <div className="page-title-row"><div><span className="eyebrow">A LITTLE PERSPECTIVE</span><h1>Insights</h1><p>See how your search is taking shape.</p></div></div>
      <section className="stats-grid insights-stats">
        <StatCard label="Applications sent" value={loading ? '—' : sent} note="All-time tracked" icon="briefcase" tone="blue" />
        <StatCard label="Response rate" value={loading ? '—' : `${response}%`} note="Applications with an update" icon="chart" tone="purple" />
        <StatCard label="Interviews" value={loading ? '—' : interviews} note="A chance to connect" icon="calendar" tone="amber" />
        <StatCard label="Offers" value={loading ? '—' : offers} note="New possibilities" icon="check" tone="green" />
      </section>
      <section className="insights-grid">
        <section className="panel insight-panel"><div className="panel-heading"><div><h2>Pipeline overview</h2><p>Where your applications stand</p></div></div><PipelineChart applications={applications} loading={loading} /></section>
        <section className="panel insight-panel"><div className="panel-heading"><div><h2>Keep your rhythm</h2><p>A healthy search is a steady search</p></div></div><div className="rhythm-content"><div className="rhythm-orbit"><div><b>{loading ? '—' : sent}</b><span>tracked</span></div></div><p>{sent ? 'You’re doing the work. Take a moment to follow up on active conversations and celebrate each step.' : 'Add your first application to start building a clear picture of your job search.'}</p></div></section>
      </section>
    </>
  )
}

function StatCard({ label, value, note, icon, tone }) {
  return <article className="stat-card"><div className={`stat-icon tone-${tone}`}><Icon name={icon} size={19} /></div><span className="stat-label">{label}</span><b className="stat-value">{value}</b><span className="stat-note">{note}</span></article>
}

function ApplicationsTable({ items, loading, onEdit, onDelete, compact = false }) {
  if (loading) return <div className="table-state"><span className="spinner" /> Loading your applications…</div>
  if (!items.length) return <div className="empty-state"><span className="empty-icon"><Icon name="briefcase" size={22} /></span><b>{compact ? 'Your story starts here' : 'No applications found'}</b><p>{compact ? 'Add your first opportunity and keep your search moving.' : 'Try a different search, or add your first application.'}</p></div>
  return (
    <div className="table-scroll">
      <table className={compact ? 'applications-table compact-table' : 'applications-table'}>
        <thead><tr><th>Company</th><th>Role</th><th>Date applied</th><th>Status</th>{!compact && <th>Location</th>}<th aria-label="Actions" /></tr></thead>
        <tbody>{items.map((item) => <tr key={item.id}>
          <td><div className="company-cell"><CompanyMark company={item.company} /><div><b>{item.company}</b><span>{item.jobUrl ? <a href={item.jobUrl} target="_blank" rel="noreferrer">Job listing <Icon name="external" size={11} /></a> : 'Career opportunity'}</span></div></div></td>
          <td><span className="role-name">{item.role}</span>{item.salary && <span className="role-salary">{item.salary}</span>}</td>
          <td className="date-cell">{formatDate(item.dateApplied)}</td>
          <td><StatusBadge status={item.status} /></td>
          {!compact && <td className="location-cell">{item.location || '—'}</td>}
          <td><div className="row-actions"><button type="button" className="icon-button" aria-label={`Edit ${item.company} application`} title="Edit application" onClick={() => onEdit(item)}><Icon name="edit" size={16} /></button>{onDelete && <button type="button" className="icon-button delete-action" aria-label={`Delete ${item.company} application`} title="Delete application" onClick={() => onDelete(item)}><Icon name="trash" size={16} /></button>}</div></td>
        </tr>)}</tbody>
      </table>
    </div>
  )
}

function CompanyMark({ company }) {
  const colorIndex = company.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0) % 5
  return <span className={`company-mark company-color-${colorIndex}`}>{company.slice(0, 1).toUpperCase()}</span>
}

function StatusBadge({ status }) {
  return <span className={`status-pill status-${status.toLowerCase()}`}><i />{status}</span>
}

function MomentumChart({ applications }) {
  const days = getWeekCounts(applications)
  const max = Math.max(1, ...days.map((day) => day.count))
  return <div className="chart-area"><div className="chart-y-labels"><span>{max}</span><span>{Math.ceil(max / 2)}</span><span>0</span></div><div className="bar-chart">{days.map((day) => <div className="bar-column" key={day.label}><div className="bar-track"><span className="bar-fill" style={{ height: `${day.count ? Math.max(10, (day.count / max) * 100) : 3}%` }} title={`${day.count} applications`} /></div><span className="bar-label">{day.label}</span></div>)}</div></div>
}

function PipelineChart({ applications, loading }) {
  const statuses = ['Applied', 'Interview', 'Offer', 'Rejected']
  const count = (status) => applications.filter((item) => item.status === status).length
  const max = Math.max(1, ...statuses.map(count))
  if (loading) return <div className="table-state"><span className="spinner" /> Loading insights…</div>
  return <div className="pipeline-chart">{statuses.map((status) => <div className="pipeline-row" key={status}><span>{status}</span><div className="pipeline-track"><span className={`pipeline-fill pipeline-${status.toLowerCase()}`} style={{ width: `${count(status) ? Math.max(5, (count(status) / max) * 100) : 0}%` }} /></div><b>{count(status)}</b></div>)}</div>
}

function ApplicationModal({ application, onClose }) {
  const { save } = useApplications()
  const [form, setForm] = useState({
    company: application?.company || '',
    role: application?.role || '',
    status: application?.status || 'Applied',
    dateApplied: application?.dateApplied || new Date().toISOString().slice(0, 10),
    location: application?.location || '',
    salary: application?.salary || '',
    jobUrl: application?.jobUrl || '',
    notes: application?.notes || '',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (!form.company.trim() || !form.role.trim() || !form.dateApplied) {
      setError('Company, role, and date applied are required.')
      return
    }
    if (form.jobUrl && !/^https?:\/\/.+/i.test(form.jobUrl)) {
      setError('Enter a full job link starting with http:// or https://.')
      return
    }
    setBusy(true)
    try {
      await save({ ...form, company: form.company.trim(), role: form.role.trim(), id: application?.id })
      onClose()
    } catch (reason) {
      setError(reason.message || 'Could not save your application. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [busy, onClose])

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose() }}>
      <section className="application-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-heading"><div><span className="eyebrow">{application ? 'KEEP IT UP TO DATE' : 'A NEW OPPORTUNITY'}</span><h2 id="modal-title">{application ? 'Edit application' : 'Add an application'}</h2><p>Save the details now. You can update them anytime.</p></div><button className="icon-button" type="button" aria-label="Close dialog" onClick={onClose}><Icon name="close" size={19} /></button></div>
        <form className="application-form" onSubmit={submit} noValidate>
          <div className="form-grid">
            <label>Company <span className="required">*</span><input name="company" value={form.company} onChange={change} placeholder="e.g. Acme Studio" autoFocus /></label>
            <label>Job title <span className="required">*</span><input name="role" value={form.role} onChange={change} placeholder="e.g. Product Designer" /></label>
            <label>Status <select name="status" value={form.status} onChange={change}>{['Applied', 'Interview', 'Offer', 'Rejected'].map((status) => <option key={status}>{status}</option>)}</select></label>
            <label>Date applied <span className="required">*</span><input name="dateApplied" type="date" value={form.dateApplied} onChange={change} /></label>
            <label>Location<input name="location" value={form.location} onChange={change} placeholder="e.g. Remote · New York" /></label>
            <label>Salary range<input name="salary" value={form.salary} onChange={change} placeholder="e.g. $90k – $110k" /></label>
            <label className="form-full">Job listing URL<input name="jobUrl" type="url" value={form.jobUrl} onChange={change} placeholder="https://…" /></label>
            <label className="form-full">Notes<textarea name="notes" rows="3" value={form.notes} onChange={change} placeholder="A reminder, contact, or next step…" /></label>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal-actions"><button className="button button-quiet" type="button" onClick={onClose} disabled={busy}>Cancel</button><button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : application ? 'Save changes' : 'Save application'}</button></div>
        </form>
      </section>
    </div>
  )
}

function formatToday() {
  return new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase()
}

function formatDate(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`))
}

function getWeekCounts(applications) {
  const today = new Date()
  const start = new Date(today)
  start.setDate(today.getDate() - 6)
  start.setHours(0, 0, 0, 0)
  const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
  return labels.map((label, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    const dateText = date.toISOString().slice(0, 10)
    return { label, count: applications.filter((item) => item.dateApplied === dateText).length }
  })
}

export default App
