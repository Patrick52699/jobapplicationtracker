import { Link } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { CompanyMark, EmptyState, PageLoading, ScoreBadge, StatCard, StatusBadge } from '../../components/ui.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useData } from '../../context/DataContext.jsx'
import { formatDate, formatToday } from '../../lib/helpers.js'

export default function ApplicantDashboard() {
  const { user } = useAuth()
  const { jobs, submissions, getScore, loading, error } = useData()
  const scores = submissions.map(getScore).filter(Boolean)
  const average = scores.length ? Math.round(scores.reduce((sum, item) => sum + item.percent, 0) / scores.length) : null
  const best = scores.length ? Math.max(...scores.map((item) => item.percent)) : null
  const appliedIds = new Set(submissions.map((item) => item.jobId))
  const openJobs = jobs.filter((job) => job.status === 'open')
  const suggestions = openJobs.filter((job) => !appliedIds.has(job.id)).slice(0, 3)
  const firstName = (user.displayName || '').split(' ')[0]

  return (
    <>
      <div className="welcome-row">
        <div><span className="eyebrow">{formatToday()}</span><h1>Welcome back{firstName ? `, ${firstName}` : ''}. <span>Let&apos;s keep going.</span></h1><p>Track every application and see how you scored on each screening.</p></div>
        <Link className="button button-primary" to="/jobs"><Icon name="search" size={17} /> Browse open jobs</Link>
      </div>
      {error && <div className="error-banner" role="alert">{error}</div>}
      <section className="stats-grid" aria-label="Your statistics">
        <StatCard label="Applications sent" value={loading ? '—' : submissions.length} note="Roles you've applied to" icon="briefcase" tone="blue" />
        <StatCard label="Average score" value={loading || average == null ? '—' : `${average}%`} note="Across all screenings" icon="chart" tone="purple" />
        <StatCard label="Best score" value={loading || best == null ? '—' : `${best}%`} note="Your strongest result" icon="award" tone="green" />
        <StatCard label="Open roles" value={loading ? '—' : openJobs.length} note={`${suggestions.length} not applied yet`} icon="search" tone="amber" />
      </section>
      <div className="dashboard-grid">
        <section className="panel recent-panel">
          <div className="panel-heading"><div><h2>Recent applications</h2><p>Your latest submissions and scores</p></div><Link className="text-link" to="/applications">View all <Icon name="arrow" size={15} /></Link></div>
          {loading ? <PageLoading message="Loading your applications…" /> : submissions.length === 0 ? (
            <EmptyState title="No applications yet" text="Find an open role, answer its questions, and your score will appear here." />
          ) : (
            <ul className="list-rows">
              {submissions.slice(0, 5).map((item) => (
                <li key={item.id}>
                  <Link className="list-row" to={`/applications/${item.id}`}>
                    <CompanyMark company={item.company} />
                    <div className="list-row-main"><b>{item.jobTitle}</b><span>{item.company} · {formatDate(item.submittedAtMs)}</span></div>
                    <ScoreBadge score={getScore(item)} />
                    <StatusBadge status={item.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="panel momentum-panel">
          <div className="panel-heading"><div><h2>Open roles for you</h2><p>Jobs you haven&apos;t applied to yet</p></div><span className="panel-icon"><Icon name="briefcase" size={17} /></span></div>
          {loading ? <PageLoading /> : suggestions.length === 0 ? (
            <EmptyState icon="check" title="You're all caught up" text="You've applied to every open role. Check back soon." />
          ) : (
            <ul className="suggestion-list">
              {suggestions.map((job) => (
                <li key={job.id}>
                  <CompanyMark company={job.company} />
                  <div><b>{job.title}</b><span>{job.company} · {job.questions.length} questions</span></div>
                  <Link className="text-link" to={`/jobs/${job.id}`}>Apply <Icon name="arrow" size={14} /></Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
