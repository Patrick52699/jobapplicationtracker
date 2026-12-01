import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { CompanyMark, EmptyState, PageLoading } from '../../components/ui.jsx'
import { useData } from '../../context/DataContext.jsx'
import { OPTION_LETTERS } from '../../lib/helpers.js'

export default function ApplyPage() {
  const { jobId } = useParams()
  const navigate = useNavigate()
  const { jobsById, submissions, loading, apply } = useData()
  const [answers, setAnswers] = useState({})
  const [coverNote, setCoverNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const job = jobsById[jobId]
  const existing = submissions.find((item) => item.jobId === jobId)

  if (loading) return <section className="panel"><PageLoading message="Loading job…" /></section>
  if (existing && !busy) return <Navigate to={`/applications/${existing.id}`} replace />
  if (!job || job.status !== 'open') {
    return (
      <section className="panel">
        <EmptyState icon="briefcase" title={job ? 'This role is closed' : 'Job not found'} text="It may have been filled or removed by the hiring team.">
          <Link className="text-link empty-action" to="/jobs"><Icon name="back" size={14} /> Back to jobs</Link>
        </EmptyState>
      </section>
    )
  }

  const answeredCount = job.questions.filter((question) => answers[question.id] !== undefined).length
  const progress = Math.round((answeredCount / job.questions.length) * 100)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (answeredCount < job.questions.length) {
      setError(`Please answer all ${job.questions.length} questions before submitting.`)
      return
    }
    setBusy(true)
    try {
      const id = await apply(job, answers, coverNote.trim())
      navigate(`/applications/${id}`, { replace: true })
    } catch (reason) {
      setError(reason.message || 'Could not submit your application. Please try again.')
      setBusy(false)
    }
  }

  return (
    <>
      <Link className="back-link" to="/jobs"><Icon name="back" size={14} /> All jobs</Link>
      <section className="panel apply-header">
        <CompanyMark company={job.company} />
        <div className="apply-header-main">
          <span className="eyebrow">APPLY FOR</span>
          <h1>{job.title}</h1>
          <p>{job.company} · {job.location} · {job.type}{job.salary ? ` · ${job.salary}` : ''}</p>
          <p className="apply-description">{job.description}</p>
        </div>
      </section>

      <form className="apply-form" onSubmit={handleSubmit} noValidate>
        <div className="apply-progress" aria-live="polite">
          <div><b>Screening questions</b><span>{answeredCount} of {job.questions.length} answered · pass mark {job.passScore}%</span></div>
          <div className="pipeline-track" aria-hidden="true"><span className="pipeline-fill" style={{ width: `${progress}%` }} /></div>
        </div>

        {job.questions.map((question, index) => (
          <fieldset className="question-card" key={question.id}>
            <legend><span className="question-number">{index + 1}</span><span>{question.text}</span></legend>
            <div className="option-list">
              {question.options.map((option, optionIndex) => (
                <label key={optionIndex} className={`option-choice ${answers[question.id] === optionIndex ? 'option-selected' : ''}`}>
                  <input type="radio" name={`question-${question.id}`} checked={answers[question.id] === optionIndex} onChange={() => setAnswers({ ...answers, [question.id]: optionIndex })} />
                  <span className="option-letter" aria-hidden="true">{OPTION_LETTERS[optionIndex]}</span>
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        <section className="question-card">
          <label className="cover-label" htmlFor="cover-note">Why are you a great fit? <span>(optional)</span></label>
          <textarea id="cover-note" rows="4" value={coverNote} onChange={(event) => setCoverNote(event.target.value)} maxLength={1200} placeholder="A short note for the hiring team…" />
        </section>

        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="apply-actions">
          <p>You can only apply once. Your score is shown right after you submit.</p>
          <button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit application'} <Icon name="arrow" size={15} /></button>
        </div>
      </form>
    </>
  )
}
