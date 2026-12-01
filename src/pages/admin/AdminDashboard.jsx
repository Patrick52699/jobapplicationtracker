import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import JobEditorModal from '../../components/JobEditorModal.jsx'
import SubmissionModal from '../../components/SubmissionModal.jsx'
import { CompanyMark, EmptyState, PageLoading, ScoreBadge, StatCard, StatusBadge } from '../../components/ui.jsx'
import { useData } from '../../context/DataContext.jsx'
import { formatToday } from '../../lib/helpers.js'

export default function AdminDashboard() {
  const { jobs, submissions, getScore, loading, error } = useData()
  const [creating, setCreating] = useState(false)
  const [viewing, setViewing] = useState(null)
  const scored = submissions.map((item) => ({ item, score: getScore(item) }))
  const withScores = scored.filter((entry) => entry.score)
  const average = withScores.length ? Math.round(withScores.reduce((sum, entry) => sum + entry.score.percent, 0) / withScores.length) : null
  const advanced = submissions.filter((item) => ['Shortlisted', 'Interview', 'Offer'].includes(item.status)).length
  const topCandidates = [...withScores].sort((a, b) => b.score.percent - a.score.percent).slice(0, 5)

  return (
    <>
      <div className="welcome-row">
        <div><span className="eyebrow">{formatToday()}</span><h1>Hiring overview, <span>at a glance.</span></h1><p>Post roles, review applicants, and compare screening scores.</p></div>
        <button className="button button-primary" type="button" onClick={() => setCreating(true)}><Icon name="plus" size={18} /> Post a job</button>
      </div>
      {error && <div className="error-banner" role="alert">{error}</div>}
      <section className="stats-grid" aria-label="Hiring statistics">
        <StatCard label="Open roles" value={loading ? '—' : jobs.filter((job) => job.status === 'open').length} note={`${jobs.length} postings total`} icon="list" tone="blue" />
        <StatCard label="Applicants" value={loading ? '—' : submissions.length} note="All submissions" icon="users" tone="purple" />
        <StatCard label="Average score" value={loading || average == null ? '—' : `${average}%`} note="Across all screenings" icon="chart" tone="amber" />
        <StatCard label="Advanced" value={loading ? '—' : advanced} note="Shortlisted, interview, or offer" icon="award" tone="green" />
      </section>
      <div className="dashboard-grid">
        <section className="panel recent-panel">
          <div className="panel-heading"><div><h2>Top candidates</h2><p>Highest screening scores</p></div><Link className="text-link" to="/admin/applicants">All applicants <Icon name="arrow" size={15} /></Link></div>
          {loading ? <PageLoading /> : topCandidates.length === 0 ? (
            <EmptyState icon="users" title="No applicants yet" text="Once people apply, their scores will show up here." />
          ) : (
            <ul className="list-rows">
              {topCandidates.map(({ item, score }) => (
                <li key={item.id}>
                  <button className="list-row" type="button" onClick={() => setViewing(item)}>
                    <span className="sidebar-avatar avatar-light" aria-hidden="true">{(item.applicantName || '?').slice(0, 1).toUpperCase()}</span>
                    <div className="list-row-main"><b>{item.applicantName}</b><span>{item.jobTitle} · {item.company}</span></div>
                    <ScoreBadge score={score} />
                    <StatusBadge status={item.status} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="panel momentum-panel">
          <div className="panel-heading"><div><h2>Roles overview</h2><p>Applicants and average score per role</p></div><Link className="text-link" to="/admin/jobs">Manage <Icon name="arrow" size={15} /></Link></div>
          {loading ? <PageLoading /> : jobs.length === 0 ? (
            <EmptyState icon="list" title="No jobs posted" text="Post your first role to start receiving applicants." />
          ) : (
            <ul className="role-overview">
              {jobs.slice(0, 6).map((job) => {
                const jobScores = scored.filter((entry) => entry.item.jobId === job.id)
                const valid = jobScores.filter((entry) => entry.score)
                const jobAverage = valid.length ? Math.round(valid.reduce((sum, entry) => sum + entry.score.percent, 0) / valid.length) : 0
                return (
                  <li key={job.id}>
                    <CompanyMark company={job.company} />
                    <div className="role-overview-main">
                      <div><b>{job.title}</b><span>{jobScores.length} {jobScores.length === 1 ? 'applicant' : 'applicants'} · avg {valid.length ? `${jobAverage}%` : '—'}</span></div>
                      <div className="pipeline-track" aria-hidden="true"><span className="pipeline-fill" style={{ width: `${jobAverage}%` }} /></div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
      {creating && <JobEditorModal onClose={() => setCreating(false)} />}
      {viewing && <SubmissionModal submission={viewing} onClose={() => setViewing(null)} />}
    </>
  )
}
