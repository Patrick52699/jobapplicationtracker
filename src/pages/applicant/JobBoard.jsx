import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { CompanyMark, EmptyState, PageHeader, PageLoading, ScoreBadge } from '../../components/ui.jsx'
import { useData } from '../../context/DataContext.jsx'

export default function JobBoard() {
  const { jobs, submissions, getScore, loading, error } = useData()
  const [query, setQuery] = useState('')
  const submissionByJob = Object.fromEntries(submissions.map((item) => [item.jobId, item]))
  const openJobs = jobs.filter((job) => job.status === 'open')
  const filtered = openJobs.filter((job) => `${job.title} ${job.company} ${job.location} ${job.type}`.toLowerCase().includes(query.toLowerCase()))

  return (
    <>
      <PageHeader eyebrow="OPEN ROLES" title="Browse jobs" description="Every role includes a few screening questions. Your score appears right after you apply." />
      {error && <div className="error-banner" role="alert">{error}</div>}
      <div className="board-tools">
        <span className="application-count"><b>{openJobs.length}</b> open {openJobs.length === 1 ? 'role' : 'roles'}</span>
        <label className="search-field"><Icon name="search" size={17} /><input type="search" aria-label="Search jobs" placeholder="Search title, company, location…" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      </div>
      {loading ? <section className="panel"><PageLoading message="Loading open roles…" /></section> : filtered.length === 0 ? (
        <section className="panel"><EmptyState icon="search" title="No matching roles" text={openJobs.length ? 'Try a different search term.' : 'No jobs are open right now. Check back soon.'} /></section>
      ) : (
        <ul className="job-grid">
          {filtered.map((job) => {
            const submission = submissionByJob[job.id]
            return (
              <li key={job.id} className="job-card">
                <div className="job-card-top">
                  <CompanyMark company={job.company} />
                  <div><h2>{job.title}</h2><span>{job.company}</span></div>
                </div>
                <p className="job-description">{job.description}</p>
                <ul className="job-meta" aria-label="Job details">
                  <li><Icon name="pin" size={13} /> {job.location || 'Flexible'}</li>
                  <li><Icon name="clock" size={13} /> {job.type}</li>
                  {job.salary && <li>{job.salary}</li>}
                </ul>
                <div className="job-card-footer">
                  <span className="question-count"><Icon name="help" size={14} /> {job.questions.length} questions · pass {job.passScore}%</span>
                  {submission ? (
                    <Link className="applied-link" to={`/applications/${submission.id}`}><ScoreBadge score={getScore(submission)} /> View result</Link>
                  ) : (
                    <Link className="button button-primary" to={`/jobs/${job.id}`}>Apply now <Icon name="arrow" size={15} /></Link>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
