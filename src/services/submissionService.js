import { collection, doc, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore'
import { db, firebaseConfigured } from './firebase.js'

export const SUBMISSION_STATUSES = ['Submitted', 'Shortlisted', 'Interview', 'Offer', 'Rejected']

const SUBMISSIONS_KEY = 'trackr-demo-submissions'
const CHANGE_EVENT = 'trackr-submissions-change'

const seedSubmissions = [
  {
    id: 'job-frontend_demo-alex',
    jobId: 'job-frontend',
    jobTitle: 'Frontend Developer',
    company: 'Northwind Labs',
    applicantId: 'demo-alex',
    applicantName: 'Alex Morgan',
    applicantEmail: 'alex@trackr.dev',
    answers: { q1: 1, q2: 1, q3: 0, q4: 1 },
    coverNote: 'I have two years of React experience and love building accessible products.',
    status: 'Shortlisted',
    submittedAtMs: Date.UTC(2026, 10, 24),
  },
]

function readDemo() {
  const stored = localStorage.getItem(SUBMISSIONS_KEY)
  if (stored) return JSON.parse(stored)
  localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(seedSubmissions))
  return seedSubmissions
}

function writeDemo(items) {
  localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(items))
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function submissionId(jobId, userId) {
  return `${jobId}_${userId}`
}

export function subscribeToSubmissions(user, onData, onError) {
  if (firebaseConfigured) {
    const source = user.role === 'admin'
      ? collection(db, 'submissions')
      : query(collection(db, 'submissions'), where('applicantId', '==', user.uid))
    return onSnapshot(source, (snapshot) => {
      onData(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })))
    }, onError)
  }
  const sync = () => {
    const items = readDemo()
    onData(user.role === 'admin' ? items : items.filter((item) => item.applicantId === user.uid))
  }
  sync()
  window.addEventListener(CHANGE_EVENT, sync)
  window.addEventListener('storage', sync)
  return () => {
    window.removeEventListener(CHANGE_EVENT, sync)
    window.removeEventListener('storage', sync)
  }
}

export async function submitApplication(user, job, answers, coverNote) {
  const id = submissionId(job.id, user.uid)
  const record = {
    jobId: job.id,
    jobTitle: job.title,
    company: job.company,
    applicantId: user.uid,
    applicantName: user.displayName || user.email,
    applicantEmail: user.email,
    answers,
    coverNote,
    status: 'Submitted',
    submittedAtMs: Date.now(),
  }
  if (firebaseConfigured) {
    await setDoc(doc(db, 'submissions', id), { ...record, submittedAt: serverTimestamp() })
    return id
  }
  const items = readDemo()
  if (items.some((item) => item.id === id)) throw new Error('You have already applied to this job.')
  writeDemo([{ ...record, id }, ...items])
  return id
}

export async function updateSubmissionStatus(id, status) {
  if (firebaseConfigured) {
    await updateDoc(doc(db, 'submissions', id), { status, updatedAt: serverTimestamp() })
    return
  }
  writeDemo(readDemo().map((item) => item.id === id ? { ...item, status } : item))
}
