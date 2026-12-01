import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext.jsx'
import { deleteJob, saveJob, setJobStatus, subscribeToAnswerKeys, subscribeToJobs } from '../services/jobService.js'
import { submitApplication, subscribeToSubmissions, updateSubmissionStatus } from '../services/submissionService.js'
import { scoreAnswers } from '../lib/helpers.js'

const DataContext = createContext(null)

export function DataProvider({ children }) {
  const { user } = useAuth()
  const [jobsState, setJobsState] = useState({ items: [], loading: true, error: '' })
  const [submissionsState, setSubmissionsState] = useState({ items: [], loading: true, error: '' })
  const [answerKeys, setAnswerKeys] = useState({})

  useEffect(() => subscribeToJobs(
    (items) => setJobsState({ items, loading: false, error: '' }),
    (reason) => setJobsState({ items: [], loading: false, error: reason.message || 'Could not load jobs.' }),
  ), [])

  useEffect(() => {
    if (!user) return undefined
    return subscribeToSubmissions(user,
      (items) => setSubmissionsState({ items, loading: false, error: '' }),
      (reason) => setSubmissionsState({ items: [], loading: false, error: reason.message || 'Could not load applications.' }))
  }, [user])

  const jobs = useMemo(() => [...jobsState.items].sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)), [jobsState.items])
  const submissions = useMemo(() => [...submissionsState.items].sort((a, b) => (b.submittedAtMs || 0) - (a.submittedAtMs || 0)), [submissionsState.items])

  const keyJobIds = [...new Set(user?.role === 'admin' ? jobs.map((job) => job.id) : submissions.map((item) => item.jobId))].sort().join(',')

  useEffect(() => subscribeToAnswerKeys(keyJobIds ? keyJobIds.split(',') : [], setAnswerKeys, () => {}), [keyJobIds])

  const jobsById = useMemo(() => Object.fromEntries(jobs.map((job) => [job.id, job])), [jobs])

  const getScore = useCallback((submission) => {
    const job = jobsById[submission.jobId]
    return job ? scoreAnswers(job.questions, answerKeys[submission.jobId], submission.answers) : null
  }, [jobsById, answerKeys])

  const value = useMemo(() => ({
    jobs,
    jobsById,
    submissions,
    answerKeys,
    loading: jobsState.loading || submissionsState.loading,
    error: jobsState.error || submissionsState.error,
    getScore,
    saveJob: (job) => saveJob(job, user.uid),
    setJobStatus,
    deleteJob,
    apply: (job, answers, coverNote) => submitApplication(user, job, answers, coverNote),
    updateSubmissionStatus,
  }), [jobs, jobsById, submissions, answerKeys, jobsState, submissionsState, getScore, user])

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useData() {
  const value = useContext(DataContext)
  if (!value) throw new Error('useData must be used inside DataProvider')
  return value
}
