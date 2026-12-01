import { useState } from 'react'
import Icon from './Icon.jsx'
import { Modal } from './ui.jsx'
import { useData } from '../context/DataContext.jsx'
import { newId, OPTION_LETTERS } from '../lib/helpers.js'

const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship']
const blankQuestion = () => ({ id: newId(), text: '', options: ['', ''], correct: 0 })

export default function JobEditorModal({ job, onClose, onSaved }) {
  const { saveJob, answerKeys } = useData()
  const [form, setForm] = useState({
    title: job?.title || '',
    company: job?.company || '',
    location: job?.location || '',
    type: job?.type || 'Full-time',
    salary: job?.salary || '',
    passScore: job?.passScore ?? 60,
    description: job?.description || '',
    status: job?.status || 'open',
  })
  const [questions, setQuestions] = useState(() => job
    ? job.questions.map((question) => ({ ...question, options: [...question.options], correct: answerKeys[job.id]?.[question.id] ?? 0 }))
    : [blankQuestion()])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value })
  const updateQuestion = (id, patch) => setQuestions(questions.map((question) => question.id === id ? { ...question, ...patch } : question))

  function updateOption(question, index, value) {
    updateQuestion(question.id, { options: question.options.map((option, i) => i === index ? value : option) })
  }

  function removeOption(question, index) {
    const correct = question.correct === index ? 0 : question.correct > index ? question.correct - 1 : question.correct
    updateQuestion(question.id, { options: question.options.filter((_, i) => i !== index), correct })
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    const passScore = Number(form.passScore)
    if (!form.title.trim() || !form.company.trim()) return setError('Job title and company are required.')
    if (!Number.isInteger(passScore) || passScore < 0 || passScore > 100) return setError('Pass mark must be a whole number between 0 and 100.')
    if (!questions.length) return setError('Add at least one screening question.')
    const incomplete = questions.findIndex((question) => !question.text.trim() || question.options.some((option) => !option.trim()))
    if (incomplete !== -1) return setError(`Question ${incomplete + 1} needs text and every option filled in.`)

    setBusy(true)
    try {
      await saveJob({
        id: job?.id,
        title: form.title.trim(),
        company: form.company.trim(),
        location: form.location.trim(),
        type: form.type,
        salary: form.salary.trim(),
        description: form.description.trim(),
        status: form.status,
        passScore,
        questions: questions.map(({ id, text, options }) => ({ id, text: text.trim(), options: options.map((option) => option.trim()) })),
        answerKey: Object.fromEntries(questions.map((question) => [question.id, question.correct])),
      })
      onSaved?.(job ? 'Job posting updated.' : 'Job posting published.')
      onClose()
    } catch (reason) {
      setError(reason.message || 'Could not save this job. Please try again.')
      setBusy(false)
    }
  }

  return (
    <Modal wide busy={busy} onClose={onClose} eyebrow={job ? 'EDIT POSTING' : 'NEW POSTING'} title={job ? 'Edit job posting' : 'Post a new job'} description="Applicants answer these questions when they apply. Mark the correct option for each.">
      <form className="application-form" onSubmit={submit} noValidate>
        <div className="form-grid">
          <label>Job title <span className="required">*</span><input name="title" value={form.title} onChange={change} placeholder="e.g. Product Designer" autoFocus /></label>
          <label>Company <span className="required">*</span><input name="company" value={form.company} onChange={change} placeholder="e.g. Acme Studio" /></label>
          <label>Location<input name="location" value={form.location} onChange={change} placeholder="e.g. Remote" /></label>
          <label>Job type<select name="type" value={form.type} onChange={change}>{JOB_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
          <label>Salary<input name="salary" value={form.salary} onChange={change} placeholder="e.g. $80k – $95k" /></label>
          <label>Pass mark (%)<input name="passScore" type="number" min="0" max="100" value={form.passScore} onChange={change} /></label>
          <label className="form-full">Description<textarea name="description" rows="3" value={form.description} onChange={change} placeholder="What will this person do?" /></label>
        </div>

        <div className="builder-heading">
          <div><b>Screening questions</b><span>{questions.length} {questions.length === 1 ? 'question' : 'questions'} · select the correct answer</span></div>
          <button className="button button-quiet" type="button" onClick={() => setQuestions([...questions, blankQuestion()])}><Icon name="plus" size={15} /> Add question</button>
        </div>

        <ol className="builder-list">
          {questions.map((question, index) => (
            <li key={question.id} className="builder-question">
              <div className="builder-question-top">
                <span className="question-number">{index + 1}</span>
                <label className="sr-only" htmlFor={`q-${question.id}`}>Question {index + 1}</label>
                <input id={`q-${question.id}`} value={question.text} onChange={(event) => updateQuestion(question.id, { text: event.target.value })} placeholder="Type your question…" />
                <button className="icon-button delete-action" type="button" aria-label={`Remove question ${index + 1}`} onClick={() => setQuestions(questions.filter((item) => item.id !== question.id))} disabled={questions.length === 1}><Icon name="trash" size={15} /></button>
              </div>
              <fieldset className="builder-options">
                <legend className="sr-only">Options for question {index + 1}. Select the correct answer.</legend>
                {question.options.map((option, optionIndex) => (
                  <div key={optionIndex} className={`builder-option ${question.correct === optionIndex ? 'builder-option-correct' : ''}`}>
                    <label className="correct-toggle" title="Mark as correct answer">
                      <input type="radio" name={`correct-${question.id}`} checked={question.correct === optionIndex} onChange={() => updateQuestion(question.id, { correct: optionIndex })} />
                      <span className="sr-only">Mark option {OPTION_LETTERS[optionIndex]} as correct</span>
                      <span aria-hidden="true">{question.correct === optionIndex ? <Icon name="check" size={13} /> : OPTION_LETTERS[optionIndex]}</span>
                    </label>
                    <input aria-label={`Option ${OPTION_LETTERS[optionIndex]}`} value={option} onChange={(event) => updateOption(question, optionIndex, event.target.value)} placeholder={`Option ${OPTION_LETTERS[optionIndex]}`} />
                    <button className="icon-button" type="button" aria-label={`Remove option ${OPTION_LETTERS[optionIndex]}`} onClick={() => removeOption(question, optionIndex)} disabled={question.options.length <= 2}><Icon name="minus" size={14} /></button>
                  </div>
                ))}
                {question.options.length < OPTION_LETTERS.length && (
                  <button className="add-option" type="button" onClick={() => updateQuestion(question.id, { options: [...question.options, ''] })}><Icon name="plus" size={13} /> Add option</button>
                )}
              </fieldset>
            </li>
          ))}
        </ol>

        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button className="button button-quiet" type="button" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : job ? 'Save changes' : 'Publish job'}</button>
        </div>
      </form>
    </Modal>
  )
}
