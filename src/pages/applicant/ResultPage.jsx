import { Link, useParams } from 'react-router-dom'
import AnswerReview from '../../components/AnswerReview.jsx'
import Icon from '../../components/Icon.jsx'
import { EmptyState, PageLoading, ScoreRing, StatusBadge } from '../../components/ui.jsx'
import { useData } from '../../context/DataContext.jsx'
import { formatDate } from '../../lib/helpers.js'

export default function ResultPage() {
  const { submissionId } = useParams()
  const { submissions, jobsById, answerKeys, getScore, loading } = useData()
  const submission = submissions.find((item) => item.id === submissionId)

  if (loading) return <section className="panel"><PageLoading message="Loading your result…" /></section>
  if (!submission) {
    return (
      <section className="panel">
        <EmptyState title="Application not found" text="It may have been removed.">
          <Link className="text-link empty-action" to="/applications"><Icon name="back" size={14} /> My applications</Link>
        </EmptyState>
      </section>
    )
  }

  const job = jobsById[submission.jobId]
  const score = getScore(submission)
  const passScore = job?.passScore ?? 0
  const passed = score ? score.percent >= passScore : null

  return (
    <>
      <Link className="back-link" to="/applications"><Icon name="back" size={14} /> My applications</Link>
      <section className="panel result-hero">
        <ScoreRing percent={score?.percent} />
        <div className="result-main">
          <span className="eyebrow">APPLICATION SUBMITTED · {formatDate(submission.submittedAtMs).toUpperCase()}</span>
          <h1>{submission.jobTitle}</h1>
          <p>{submission.company}</p>
          <div className="result-tags">
            <StatusBadge status={submission.status} />
            {score && <span className={`pass-tag ${passed ? 'pass-yes' : 'pass-no'}`}>{passed ? 'Passed' : 'Below'} pass mark ({passScore}%)</span>}
            {score && <span className="muted-text">{score.correct} of {score.total} correct</span>}
          </div>
        </div>
      </section>
      <section className="panel review-panel">
        <div className="panel-heading"><div><h2>Your answers</h2><p>See which questions you got right</p></div></div>
        <AnswerReview questions={job?.questions} answerKey={answerKeys[submission.jobId]} answers={submission.answers} />
        {submission.coverNote && <div className="cover-note"><b>Your note to the hiring team</b><p>{submission.coverNote}</p></div>}
      </section>
    </>
  )
}
