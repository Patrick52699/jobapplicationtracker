import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import SubmissionModal from '../../components/SubmissionModal.jsx'
import { EmptyState, PageHeader, PageLoading, ScoreBadge, StatusBadge } from '../../components/ui.jsx'
import { useData } from '../../context/DataContext.jsx'
import { SUBMISSION_STATUSES } from '../../services/submissionService.js'
import { formatDate } from '../../lib/helpers.js'

export default function AdminApplicants() {
  const { jobs, submissions, getScore, loading, error } = useData()
  const [query, setQuery] = useState('')
  const [jobFilter, setJobFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sort, setSort] = useState('recent')
  const [viewingId, setViewingId] = useState(null)

  const rows = submissions
    .map((item) => ({ item, score: getScore(item) }))
    .filter(({ item }) => `${item.applicantName} ${item.applicantEmail} ${item.jobTitle}`.toLowerCase().includes(query.toLowerCase()))
    .filter(({ item }) => jobFilter === 'all' || item.jobId === jobFilter)
    .filter(({ item }) => statusFilter === 'all' || item.status === statusFilter)
    .sort((a, b) => sort === 'score' ? (b.score?.percent ?? -1) - (a.score?.percent ?? -1) : (b.item.submittedAtMs || 0) - (a.item.submittedAtMs || 0))

  const viewing = submissions.find((item) => item.id === viewingId)

  return (
    <>
      <PageHeader eyebrow="REVIEW" title="Applicants" description="See every applicant's answers and score, then move them through your pipeline." />
      {error && <div className="error-banner" role="alert">{error}</div>}
      <section className="panel applications-panel">
        <div className="application-tools">
          <div className="application-count"><b>{submissions.length}</b> applicants<span> · </span>{rows.length} shown</div>
          <div className="tool-controls">
            <label className="search-field"><Icon name="search" size={17} /><input type="search" aria-label="Search applicants" placeholder="Search name or email…" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
            <label className="filter-field"><span className="sr-only">Filter by job</span><select value={jobFilter} onChange={(event) => setJobFilter(event.target.value)}><option value="all">All jobs</option>{jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}</select></label>
            <label className="filter-field"><span className="sr-only">Filter by status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option>{SUBMISSION_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>
            <label className="filter-field"><span className="sr-only">Sort applicants</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="recent">Newest first</option><option value="score">Highest score</option></select></label>
          </div>
        </div>
        {loading ? <PageLoading message="Loading applicants…" /> : rows.length === 0 ? (
          <EmptyState icon="users" title={submissions.length ? 'No matching applicants' : 'No applicants yet'} text={submissions.length ? 'Try changing your filters.' : 'Applicants appear here as soon as they apply to a job.'} />
        ) : (
          <div className="table-scroll">
            <table className="applications-table">
              <thead><tr><th>Applicant</th><th>Role</th><th>Applied</th><th>Score</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {rows.map(({ item, score }) => (
                  <tr key={item.id}>
                    <td><div className="company-cell"><span className="company-mark company-color-3" aria-hidden="true">{(item.applicantName || '?').slice(0, 1).toUpperCase()}</span><div><b>{item.applicantName}</b><span>{item.applicantEmail}</span></div></div></td>
                    <td><span className="role-name">{item.jobTitle}</span><span className="role-salary">{item.company}</span></td>
                    <td className="date-cell">{formatDate(item.submittedAtMs)}</td>
                    <td><ScoreBadge score={score} /></td>
                    <td><StatusBadge status={item.status} /></td>
                    <td><div className="row-actions"><button className="text-link" type="button" onClick={() => setViewingId(item.id)}><Icon name="eye" size={14} /> Review</button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {viewing && <SubmissionModal submission={viewing} onClose={() => setViewingId(null)} />}
    </>
  )
}
