import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import JobEditorModal from '../../components/JobEditorModal.jsx'
import { CompanyMark, EmptyState, PageHeader, PageLoading } from '../../components/ui.jsx'
import { useData } from '../../context/DataContext.jsx'
import { formatDate } from '../../lib/helpers.js'

export default function AdminJobs() {
  const { jobs, submissions, loading, error, setJobStatus, deleteJob } = useData()
  const [editing, setEditing] = useState(null)
  const [notice, setNotice] = useState('')

  function flash(message) {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 2600)
  }

  async function toggle(job) {
    try {
      await setJobStatus(job.id, job.status === 'open' ? 'closed' : 'open')
      flash(job.status === 'open' ? `${job.title} is now closed to new applicants.` : `${job.title} is open again.`)
    } catch (reason) {
      flash(reason.message || 'Could not update this job.')
    }
  }

  async function remove(job) {
    if (!window.confirm(`Delete the ${job.title} posting? Existing applications stay, but their questions can no longer be shown.`)) return
    try {
      await deleteJob(job.id)
      flash('Job posting deleted.')
    } catch (reason) {
      flash(reason.message || 'Could not delete this job.')
    }
  }

  return (
    <>
      <PageHeader eyebrow="HIRING" title="Job postings" description="Create roles with screening questions. Applicants are scored automatically.">
        <button className="button button-primary" type="button" onClick={() => setEditing({})}><Icon name="plus" size={18} /> Post a job</button>
      </PageHeader>
      {(error || notice) && <div className={error ? 'error-banner' : 'success-banner'} role="status">{error || notice}</div>}
      <section className="panel applications-panel">
        {loading ? <PageLoading message="Loading postings…" /> : jobs.length === 0 ? (
          <EmptyState icon="list" title="No jobs posted yet" text="Post your first role with a few screening questions.">
            <button className="text-link empty-action" type="button" onClick={() => setEditing({})}>Post a job <Icon name="arrow" size={14} /></button>
          </EmptyState>
        ) : (
          <div className="table-scroll">
            <table className="applications-table">
              <thead><tr><th>Role</th><th>Location</th><th>Questions</th><th>Applicants</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td><div className="company-cell"><CompanyMark company={job.company} /><div><b>{job.title}</b><span>{job.company} · posted {formatDate(job.createdAtMs)}</span></div></div></td>
                    <td className="location-cell">{job.location || '—'}<span className="role-salary">{job.type}</span></td>
                    <td>{job.questions.length} · pass {job.passScore}%</td>
                    <td>{submissions.filter((item) => item.jobId === job.id).length}</td>
                    <td><span className={`status-pill status-${job.status}`}><i />{job.status === 'open' ? 'Open' : 'Closed'}</span></td>
                    <td>
                      <div className="row-actions">
                        <button type="button" className="icon-button" aria-label={`Edit ${job.title}`} title="Edit" onClick={() => setEditing(job)}><Icon name="edit" size={16} /></button>
                        <button type="button" className="icon-button" aria-label={job.status === 'open' ? `Close ${job.title}` : `Reopen ${job.title}`} title={job.status === 'open' ? 'Close posting' : 'Reopen posting'} onClick={() => toggle(job)}><Icon name={job.status === 'open' ? 'pause' : 'play'} size={16} /></button>
                        <button type="button" className="icon-button delete-action" aria-label={`Delete ${job.title}`} title="Delete" onClick={() => remove(job)}><Icon name="trash" size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {editing && <JobEditorModal job={editing.id ? editing : null} onClose={() => setEditing(null)} onSaved={flash} />}
    </>
  )
}
