import { useState } from 'react'
import AnswerReview from './AnswerReview.jsx'
import { Modal, ScoreRing } from './ui.jsx'
import { useData } from '../context/DataContext.jsx'
import { SUBMISSION_STATUSES } from '../services/submissionService.js'
import { formatDate } from '../lib/helpers.js'

export default function SubmissionModal({ submission, onClose }) {
  const { jobsById, answerKeys, getScore, updateSubmissionStatus } = useData()
  const [status, setStatus] = useState(submission.status)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const job = jobsById[submission.jobId]
  const score = getScore(submission)
  const passed = score && job ? score.percent >= job.passScore : null

  async function saveStatus() {
    setBusy(true)
    setError('')
    try {
      await updateSubmissionStatus(submission.id, status)
      onClose()
    } catch (reason) {
      setError(reason.message || 'Could not update the status.')
      setBusy(false)
    }
  }

  return (
    <Modal wide busy={busy} onClose={onClose} eyebrow={`APPLIED ${formatDate(submission.submittedAtMs).toUpperCase()}`} title={submission.applicantName} description={`${submission.applicantEmail} · ${submission.jobTitle} at ${submission.company}`}>
      <div className="submission-summary">
        <ScoreRing percent={score?.percent} size={88} />
        <div>
          <b>{score ? `${score.correct} of ${score.total} correct` : 'Score unavailable'}</b>
          {passed !== null && <span className={`pass-tag ${passed ? 'pass-yes' : 'pass-no'}`}>{passed ? 'Meets' : 'Below'} pass mark ({job.passScore}%)</span>}
        </div>
        <label className="status-control">Application status
          <select value={status} onChange={(event) => setStatus(event.target.value)}>{SUBMISSION_STATUSES.map((item) => <option key={item}>{item}</option>)}</select>
        </label>
      </div>
      {submission.coverNote && <div className="cover-note"><b>Cover note</b><p>{submission.coverNote}</p></div>}
      <h3 className="section-title">Answers</h3>
      <AnswerReview questions={job?.questions} answerKey={answerKeys[submission.jobId]} answers={submission.answers} />
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-actions">
        <button className="button button-quiet" type="button" onClick={onClose} disabled={busy}>Close</button>
        <button className="button button-primary" type="button" onClick={saveStatus} disabled={busy || status === submission.status}>{busy ? 'Saving…' : 'Update status'}</button>
      </div>
    </Modal>
  )
}
