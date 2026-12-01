import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import Icon from './Icon.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { firebaseConfigured } from '../services/firebase.js'
import { signOut } from '../services/authService.js'
import { homePathFor, initialsFor } from '../lib/helpers.js'

const NAVIGATION = {
  applicant: [
    { to: '/dashboard', label: 'Overview', icon: 'grid' },
    { to: '/jobs', label: 'Browse jobs', icon: 'search' },
    { to: '/applications', label: 'My applications', icon: 'briefcase' },
  ],
  admin: [
    { to: '/admin', label: 'Overview', icon: 'grid', end: true },
    { to: '/admin/jobs', label: 'Job postings', icon: 'list' },
    { to: '/admin/applicants', label: 'Applicants', icon: 'users' },
  ],
}

const TIPS = {
  applicant: { title: 'Answer with care.', text: 'Each application includes a short quiz. Your score is shown right after you submit.', to: '/jobs', link: 'Find open roles' },
  admin: { title: 'Great questions, great hires.', text: 'Add screening questions to every posting so you can compare candidates fairly.', to: '/admin/jobs', link: 'Manage postings' },
}

export default function AppShell() {
  const { user } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const role = user.role === 'admin' ? 'admin' : 'applicant'
  const tip = TIPS[role]
  const roleLabel = role === 'admin' ? 'Admin' : 'Applicant'

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await signOut()
    } finally {
      setSigningOut(false)
    }
  }

  const closeMenu = () => setMenuOpen(false)

  return (
    <div className="workspace">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <Link to={homePathFor(role)} className="brand"><span className="brand-mark"><Icon name="briefcase" size={19} /></span> trackr<span className="brand-period">.</span></Link>
        <span className={`role-chip role-chip-${role}`}><Icon name={role === 'admin' ? 'shield' : 'user'} size={13} /> {roleLabel} portal</span>
        <div className="sidebar-label">{role === 'admin' ? 'HIRING' : 'JOB SEARCH'}</div>
        <nav className="side-nav" aria-label="Main navigation">
          {NAVIGATION[role].map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} onClick={closeMenu}><Icon name={item.icon} size={18} /> {item.label}</NavLink>
          ))}
        </nav>
        <div className="sidebar-tip">
          <span className="tip-icon"><Icon name={role === 'admin' ? 'award' : 'help'} size={17} /></span>
          <b>{tip.title}</b>
          <p>{tip.text}</p>
          <Link to={tip.to} onClick={closeMenu}>{tip.link} <Icon name="arrow" size={14} /></Link>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-avatar">{initialsFor(user)}</div>
          <div className="sidebar-user"><b>{user.displayName || user.email}</b><span>{roleLabel} · {firebaseConfigured ? 'Firebase' : 'Demo'}</span></div>
          <button className="icon-button logout-button" type="button" onClick={handleSignOut} disabled={signingOut} aria-label="Sign out" title="Sign out"><Icon name="logout" size={18} /></button>
        </div>
      </aside>
      {menuOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={closeMenu} />}
      <div className="workspace-main">
        <header className="topbar">
          <button className="mobile-menu icon-button" type="button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation" aria-expanded={menuOpen}><span className="menu-lines" /></button>
          <div className="breadcrumb"><span>trackr</span><Icon name="chevron" size={14} /><b>{role === 'admin' ? 'Admin console' : 'Applicant portal'}</b></div>
          <div className="topbar-right">
            {!firebaseConfigured && <span className="mode-tag"><span className="demo-dot" /> Demo mode</span>}
            <button className="topbar-avatar" type="button" onClick={() => setShowProfile(!showProfile)} aria-label="Account options" aria-expanded={showProfile}>{initialsFor(user)}</button>
            {showProfile && (
              <div className="profile-popover">
                <b>{user.displayName || user.email}</b>
                <span>{user.email} · {roleLabel}</span>
                <button type="button" onClick={handleSignOut}><Icon name="logout" size={15} /> Sign out</button>
              </div>
            )}
          </div>
        </header>
        <main className="page-content"><Outlet /></main>
      </div>
    </div>
  )
}
