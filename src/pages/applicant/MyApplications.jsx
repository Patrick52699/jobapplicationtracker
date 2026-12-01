import { Link } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { CompanyMark, EmptyState, PageHeader, PageLoading, ScoreBadge, StatusBadge } from '../../components/ui.jsx'
import { useData } from '../../context/DataContext.jsx'
import { formatDate } from '../../lib/helpers.js'

export default function MyApplications() {
  const { submissions, getScore, loading, error } = useData()

  return (
    <>
      <PageHeader eyebrow="YOUR HISTORY" title="My applications" description="Every job you've applied to, with your screening score and current status.">
        <Link className="button button-primary" to="/jobs"><Icon name="search" size={17} /> Find more jobs</Link>
      </PageHeader>
      {error && <div className="error-banner" role="alert">{error}</div>}
      <section className="panel applications-panel">
        {loading ? <PageLoading message="Loading your applications…" /> : submissions.length === 0 ? (
          <EmptyState title="No applications yet" text="Apply to an open role and your answers and score will be saved here.">
            <Link className="text-link empty-action" to="/jobs">Browse jobs <Icon name="arrow" size={14} /></Link>
          </EmptyState>
        ) : (
          <div className="table-scroll">
            <table className="applications-table">
              <thead><tr><th>Role</th><th>Submitted</th><th>Score</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {submissions.map((item) => (
                  <tr key={item.id}>
                    <td><div className="company-cell"><CompanyMark company={item.company} /><div><b>{item.jobTitle}</b><span>{item.company}</span></div></div></td>
                    <td className="date-cell">{formatDate(item.submittedAtMs)}</td>
                    <td><ScoreBadge score={getScore(item)} /></td>
                    <td><StatusBadge status={item.status} /></td>
                    <td><div className="row-actions"><Link className="text-link" to={`/applications/${item.id}`}>View answers <Icon name="arrow" size={13} /></Link></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
