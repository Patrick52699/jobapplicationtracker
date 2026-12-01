import { collection, doc, onSnapshot, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { db, firebaseConfigured } from './firebase.js'

const JOBS_KEY = 'trackr-jobs'
const KEYS_KEY = 'trackr-answer-keys'
const CHANGE_EVENT = 'trackr-jobs-change'

const seedJobs = []

const seedKeys = {}

function readLocal(key, seed) {
  const stored = localStorage.getItem(key)
  if (stored) return JSON.parse(stored)
  localStorage.setItem(key, JSON.stringify(seed))
  return seed
}

function writeLocal(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

function listenLocal(sync) {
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
  return listenLocal(() => onData(readLocal(JOBS_KEY, seedJobs)))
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
  return listenLocal(() => {
    const all = readLocal(KEYS_KEY, seedKeys)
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
  const jobs = readLocal(JOBS_KEY, seedJobs)
  const keys = readLocal(KEYS_KEY, seedKeys)
  const jobId = id || `job-${Date.now().toString(36)}`
  const next = id
    ? jobs.map((item) => item.id === id ? { ...item, ...job } : item)
    : [{ ...job, id: jobId, createdAtMs: Date.now(), createdBy: adminUid }, ...jobs]
  localStorage.setItem(KEYS_KEY, JSON.stringify({ ...keys, [jobId]: answerKey }))
  writeLocal(JOBS_KEY, next)
  return jobId
}

export async function setJobStatus(jobId, status) {
  if (firebaseConfigured) {
    await updateDoc(doc(db, 'jobs', jobId), { status, updatedAt: serverTimestamp() })
    return
  }
  writeLocal(JOBS_KEY, readLocal(JOBS_KEY, seedJobs).map((item) => item.id === jobId ? { ...item, status } : item))
}

export async function deleteJob(jobId) {
  if (firebaseConfigured) {
    const batch = writeBatch(db)
    batch.delete(doc(db, 'jobs', jobId))
    batch.delete(doc(db, 'jobKeys', jobId))
    await batch.commit()
    return
  }
  const keys = readLocal(KEYS_KEY, seedKeys)
  delete keys[jobId]
  localStorage.setItem(KEYS_KEY, JSON.stringify(keys))
  writeLocal(JOBS_KEY, readLocal(JOBS_KEY, seedJobs).filter((item) => item.id !== jobId))
}
