import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db, firebaseConfigured } from './firebase.js'

const STORAGE_PREFIX = 'trackr-applications-'

const demoApplications = [
  { company: 'Linear', role: 'Product Designer', status: 'Interview', dateApplied: '2026-11-18', location: 'Remote', salary: '$105k – $130k', jobUrl: '', notes: 'Portfolio review with the design team.' },
  { company: 'Notion', role: 'UX Designer', status: 'Applied', dateApplied: '2026-11-16', location: 'San Francisco, CA', salary: '$100k – $125k', jobUrl: '', notes: '' },
  { company: 'Stripe', role: 'Senior Product Designer', status: 'Interview', dateApplied: '2026-11-13', location: 'Remote', salary: '$130k – $160k', jobUrl: '', notes: 'Recruiter screen went well. Follow up Friday.' },
  { company: 'Figma', role: 'Design Systems Designer', status: 'Offer', dateApplied: '2026-11-09', location: 'New York, NY', salary: '$145k – $175k', jobUrl: '', notes: 'Offer received — compare benefits.' },
  { company: 'Arc', role: 'Product Designer', status: 'Applied', dateApplied: '2026-11-06', location: 'Remote', salary: '$95k – $120k', jobUrl: '', notes: '' },
]

function demoKey(userId) {
  return `${STORAGE_PREFIX}${userId}`
}

function readDemoApplications(userId) {
  const stored = localStorage.getItem(demoKey(userId))
  if (stored) return JSON.parse(stored)
  const seeded = demoApplications.map((item, index) => ({ ...item, id: `sample-${index + 1}`, ownerId: userId }))
  localStorage.setItem(demoKey(userId), JSON.stringify(seeded))
  return seeded
}

function writeDemoApplications(userId, items) {
  localStorage.setItem(demoKey(userId), JSON.stringify(items))
  window.dispatchEvent(new Event(`trackr-applications-${userId}`))
}

export function subscribeToApplications(userId, onData, onError) {
  if (firebaseConfigured) {
    const applicationsQuery = query(
      collection(db, 'applications'),
      where('ownerId', '==', userId),
      orderBy('dateApplied', 'desc'),
    )
    return onSnapshot(applicationsQuery, (snapshot) => {
      onData(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })))
    }, onError)
  }

  const sync = () => onData(readDemoApplications(userId).sort((a, b) => b.dateApplied.localeCompare(a.dateApplied)))
  sync()
  const eventName = `trackr-applications-${userId}`
  window.addEventListener(eventName, sync)
  return () => window.removeEventListener(eventName, sync)
}

export async function createApplication(userId, application) {
  const { id, ...fields } = application
  if (firebaseConfigured) {
    await addDoc(collection(db, 'applications'), {
      ...fields,
      ownerId: userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    return
  }
  const items = readDemoApplications(userId)
  items.unshift({ ...fields, id: `application-${Date.now()}`, ownerId: userId })
  writeDemoApplications(userId, items)
}

export async function updateApplication(userId, applicationId, application) {
  const { id, ...fields } = application
  if (firebaseConfigured) {
    await updateDoc(doc(db, 'applications', applicationId), { ...fields, updatedAt: serverTimestamp() })
    return
  }
  const items = readDemoApplications(userId).map((item) => item.id === applicationId ? { ...item, ...fields } : item)
  writeDemoApplications(userId, items)
}

export async function deleteApplication(userId, applicationId) {
  if (firebaseConfigured) {
    await deleteDoc(doc(db, 'applications', applicationId))
    return
  }
  writeDemoApplications(userId, readDemoApplications(userId).filter((item) => item.id !== applicationId))
}
