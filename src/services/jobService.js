import { collection, doc, onSnapshot, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { db, firebaseConfigured } from './firebase.js'

const JOBS_KEY = 'trackr-demo-jobs'
const KEYS_KEY = 'trackr-demo-answer-keys'
const CHANGE_EVENT = 'trackr-jobs-change'

const seedJobs = [
  {
    id: 'job-frontend',
    title: 'Frontend Developer',
    company: 'Northwind Labs',
    location: 'Remote',
    type: 'Full-time',
    salary: '$95k – $120k',
    passScore: 60,
    status: 'open',
    description: 'Build accessible, fast interfaces with React. You will work closely with design and product to ship features every week.',
    createdAtMs: Date.UTC(2026, 10, 20),
    questions: [
      { id: 'q1', text: 'Which hook manages local state in a React function component?', options: ['useEffect', 'useState', 'useMemo', 'useRef'] },
      { id: 'q2', text: 'What does "display: flex" create?', options: ['A grid container', 'A flex container', 'An inline element', 'A table layout'] },
      { id: 'q3', text: 'Which HTTP status code means "Not Found"?', options: ['200', '301', '404', '500'] },
      { id: 'q4', text: 'Which attribute gives an image a text alternative?', options: ['title', 'alt', 'src', 'loading'] },
    ],
  },
  {
    id: 'job-success',
    title: 'Customer Success Specialist',
    company: 'Brightpath',
    location: 'Austin, TX · Hybrid',
    type: 'Full-time',
    salary: '$60k – $72k',
    passScore: 65,
    status: 'open',
    description: 'Help customers get the most out of Brightpath. You will own onboarding, answer questions, and turn feedback into product improvements.',
    createdAtMs: Date.UTC(2026, 10, 18),
    questions: [
      { id: 'q1', text: 'A customer reports a bug you cannot reproduce. What is the best first step?', options: ['Close the ticket', 'Ask for steps, screenshots, and device details', 'Escalate to engineering immediately', 'Tell them it works for you'] },
      { id: 'q2', text: 'What does CSAT measure?', options: ['Customer satisfaction', 'Cost of sales', 'Churn rate', 'Ticket volume'] },
      { id: 'q3', text: 'What is the best way to handle an upset customer?', options: ['Match their tone', 'Acknowledge the issue and set clear next steps', 'Transfer them right away', 'Offer a refund without discussion'] },
    ],
  },
  {
    id: 'job-data',
    title: 'Data Analyst Intern',
    company: 'Cedar & Co.',
    location: 'New York, NY',
    type: 'Internship',
    salary: '$28 / hour',
    passScore: 50,
    status: 'open',
    description: 'Join our analytics team for a 12-week internship. Clean data, build dashboards, and present insights to stakeholders.',
    createdAtMs: Date.UTC(2026, 10, 12),
    questions: [
      { id: 'q1', text: 'Which SQL clause filters rows after grouping?', options: ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'] },
      { id: 'q2', text: 'What is the median of 3, 7, 9, 12, 20?', options: ['7', '9', '10.2', '12'] },
      { id: 'q3', text: 'Which chart best shows a trend over time?', options: ['Pie chart', 'Line chart', 'Treemap', 'Donut chart'] },
    ],
  },
]

const seedKeys = {
  'job-frontend': { q1: 1, q2: 1, q3: 2, q4: 1 },
  'job-success': { q1: 1, q2: 0, q3: 1 },
  'job-data': { q1: 1, q2: 1, q3: 1 },
}

function readDemo(key, seed) {
  const stored = localStorage.getItem(key)
  if (stored) return JSON.parse(stored)
  localStorage.setItem(key, JSON.stringify(seed))
  return seed
}

function writeDemo(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

function listenDemo(sync) {
  sync()
  window.addEventListener(CHANGE_EVENT, sync)
  window.addEventListener('storage', sync)
  return () => {
    window.removeEventListener(CHANGE_EVENT, sync)
    window.removeEventListener('storage', sync)
  }
}

export function subscribeToJobs(onData, onError) {
  if (firebaseConfigured) {
    return onSnapshot(collection(db, 'jobs'), (snapshot) => {
      onData(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })))
    }, onError)
  }
  return listenDemo(() => onData(readDemo(JOBS_KEY, seedJobs)))
}

export function subscribeToAnswerKeys(jobIds, onData, onError) {
  if (!jobIds.length) {
    onData({})
    return () => {}
  }
  if (firebaseConfigured) {
    const keys = {}
    const unsubscribers = jobIds.map((jobId) => onSnapshot(doc(db, 'jobKeys', jobId), (snapshot) => {
      keys[jobId] = snapshot.exists() ? snapshot.data().answers : null
      onData({ ...keys })
    }, onError))
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe())
  }
  return listenDemo(() => {
    const all = readDemo(KEYS_KEY, seedKeys)
    onData(Object.fromEntries(jobIds.map((jobId) => [jobId, all[jobId] || null])))
  })
}

export async function saveJob({ id, answerKey, ...job }, adminUid) {
  if (firebaseConfigured) {
    const jobRef = id ? doc(db, 'jobs', id) : doc(collection(db, 'jobs'))
    const batch = writeBatch(db)
    batch.set(jobRef, {
      ...job,
      updatedAt: serverTimestamp(),
      ...(id ? {} : { createdAtMs: Date.now(), createdBy: adminUid }),
    }, { merge: true })
    batch.set(doc(db, 'jobKeys', jobRef.id), { answers: answerKey })
    await batch.commit()
    return jobRef.id
  }
  const jobs = readDemo(JOBS_KEY, seedJobs)
  const keys = readDemo(KEYS_KEY, seedKeys)
  const jobId = id || `job-${Date.now().toString(36)}`
  const next = id
    ? jobs.map((item) => item.id === id ? { ...item, ...job } : item)
    : [{ ...job, id: jobId, createdAtMs: Date.now(), createdBy: adminUid }, ...jobs]
  localStorage.setItem(KEYS_KEY, JSON.stringify({ ...keys, [jobId]: answerKey }))
  writeDemo(JOBS_KEY, next)
  return jobId
}

export async function setJobStatus(jobId, status) {
  if (firebaseConfigured) {
    await updateDoc(doc(db, 'jobs', jobId), { status, updatedAt: serverTimestamp() })
    return
  }
  writeDemo(JOBS_KEY, readDemo(JOBS_KEY, seedJobs).map((item) => item.id === jobId ? { ...item, status } : item))
}

export async function deleteJob(jobId) {
  if (firebaseConfigured) {
    const batch = writeBatch(db)
    batch.delete(doc(db, 'jobs', jobId))
    batch.delete(doc(db, 'jobKeys', jobId))
    await batch.commit()
    return
  }
  const keys = readDemo(KEYS_KEY, seedKeys)
  delete keys[jobId]
  localStorage.setItem(KEYS_KEY, JSON.stringify(keys))
  writeDemo(JOBS_KEY, readDemo(JOBS_KEY, seedJobs).filter((item) => item.id !== jobId))
}
