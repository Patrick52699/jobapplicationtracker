import { useEffect } from 'react'
import Icon from './Icon.jsx'
import { scoreTone } from '../lib/helpers.js'

export function LoadingScreen({ message = 'Getting your workspace ready…' }) {
  return <main className="loading-screen"><span className="spinner" /><span>{message}</span></main>
}

export function PageLoading({ message = 'Loading…' }) {
  return <div className="table-state"><span className="spinner" /> {message}</div>
}

export function StatCard({ label, value, note, icon, tone }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon tone-${tone}`}><Icon name={icon} size={19} /></div>
      <span className="stat-label">{label}</span>
      <b className="stat-value">{value}</b>
      <span className="stat-note">{note}</span>
    </article>
  )
}

export function StatusBadge({ status }) {
  return <span className={`status-pill status-${status.toLowerCase()}`}><i />{status}</span>
}

export function CompanyMark({ company = '?' }) {
  const colorIndex = company.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0) % 5
  return <span className={`company-mark company-color-${colorIndex}`} aria-hidden="true">{company.slice(0, 1).toUpperCase()}</span>
}

export function ScoreBadge({ score }) {
  const tone = scoreTone(score?.percent)
  return (
    <span className={`score-pill score-${tone}`}>
      <b>{score ? `${score.percent}%` : '—'}</b>
      {score && <span>{score.correct}/{score.total} correct</span>}
    </span>
  )
}

export function ScoreRing({ percent, size = 104, label = 'score' }) {
  const radius = 42
  const circumference = 2 * Math.PI * radius
  const value = percent ?? 0
  return (
    <div className={`score-ring score-${scoreTone(percent)}`} style={{ width: size, height: size }} role="img" aria-label={percent == null ? 'Score not available yet' : `Score ${percent} percent`}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r={radius} className="score-ring-track" />
        <circle cx="50" cy="50" r={radius} className="score-ring-value" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - value / 100)} />
      </svg>
      <div aria-hidden="true"><b>{percent == null ? '—' : `${percent}%`}</b><span>{label}</span></div>
    </div>
  )
}

export function EmptyState({ icon = 'briefcase', title, text, children }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon name={icon} size={22} /></span>
      <b>{title}</b>
      {text && <p>{text}</p>}
      {children}
    </div>
  )
}

export function PageHeader({ eyebrow, title, description, children }) {
  return (
    <div className="page-title-row">
      <div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {children}
    </div>
  )
}

export function Modal({ eyebrow, title, description, onClose, busy = false, wide = false, children }) {
  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [busy, onClose])

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose() }}>
      <section className={`application-modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-heading">
          <div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h2 id="modal-title">{title}</h2>{description && <p>{description}</p>}</div>
          <button className="icon-button" type="button" aria-label="Close dialog" onClick={onClose} disabled={busy}><Icon name="close" size={19} /></button>
        </div>
        {children}
      </section>
    </div>
  )
}
