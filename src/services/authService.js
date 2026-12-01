import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db, firebaseConfigured } from './firebase.js'

export const DEMO_ADMIN_CODE = 'TRACKR-ADMIN'
export const DEMO_ACCOUNTS = [
  { uid: 'demo-admin', email: 'admin@trackr.dev', password: 'admin123', displayName: 'Jordan Lee', role: 'admin' },
  { uid: 'demo-alex', email: 'alex@trackr.dev', password: 'applicant123', displayName: 'Alex Morgan', role: 'applicant' },
]

const SESSION_KEY = 'trackr-demo-session'
const USERS_KEY = 'trackr-demo-users'
const listeners = new Set()

function emit(user) {
  listeners.forEach((listener) => listener(user))
}

function toPublicUser(account) {
  return { uid: account.uid, email: account.email, displayName: account.displayName, role: account.role }
}

function readDemoUsers() {
  const stored = localStorage.getItem(USERS_KEY)
  if (stored) return JSON.parse(stored)
  localStorage.setItem(USERS_KEY, JSON.stringify(DEMO_ACCOUNTS))
  return DEMO_ACCOUNTS
}

function readDemoSession() {
  const stored = localStorage.getItem(SESSION_KEY)
  return stored ? JSON.parse(stored) : null
}

function setDemoSession(user) {
  if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user))
  else localStorage.removeItem(SESSION_KEY)
  emit(user)
}

async function loadProfile(firebaseUser) {
  if (!firebaseUser) return null
  const snapshot = await getDoc(doc(db, 'users', firebaseUser.uid))
  const data = snapshot.exists() ? snapshot.data() : {}
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email,
    displayName: data.displayName || firebaseUser.displayName || '',
    role: data.role || null,
  }
}

function roleMismatch(role) {
  return new Error(role === 'admin'
    ? 'This is an admin account. Switch to the Admin tab to sign in.'
    : 'This is an applicant account. Switch to the Applicant tab to sign in.')
}

export function subscribeToAuth(onChange, onError) {
  listeners.add(onChange)
  let unsubscribeFirebase = () => {}
  if (firebaseConfigured) {
    unsubscribeFirebase = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        onChange(await loadProfile(firebaseUser))
      } catch (reason) {
        onError(reason)
      }
    }, onError)
  } else {
    onChange(readDemoSession())
  }
  return () => {
    listeners.delete(onChange)
    unsubscribeFirebase()
  }
}

export async function signIn(email, password, expectedRole) {
  if (firebaseConfigured) {
    const credential = await signInWithEmailAndPassword(auth, email, password)
    const profile = await loadProfile(credential.user)
    if (profile.role !== expectedRole) {
      await firebaseSignOut(auth)
      throw profile.role ? roleMismatch(profile.role) : new Error('This account has no role assigned yet.')
    }
    emit(profile)
    return profile
  }
  const account = readDemoUsers().find((item) => item.email.toLowerCase() === email.toLowerCase())
  if (!account || account.password !== password) throw new Error('That email and password combination is not right.')
  if (account.role !== expectedRole) throw roleMismatch(account.role)
  const user = toPublicUser(account)
  setDemoSession(user)
  return user
}

export async function signUp({ displayName, email, password, role, adminCode = '' }) {
  if (firebaseConfigured) {
    const credential = await createUserWithEmailAndPassword(auth, email, password)
    try {
      await updateProfile(credential.user, { displayName })
      await setDoc(doc(db, 'users', credential.user.uid), {
        displayName,
        email: email.toLowerCase(),
        role,
        createdAt: serverTimestamp(),
      })
    } catch (reason) {
      await deleteUser(credential.user).catch(() => {})
      throw role === 'admin'
        ? new Error('This email is not approved for admin access. Ask the workspace owner to add it to the admins list.')
        : reason
    }
    const profile = await loadProfile(credential.user)
    emit(profile)
    return profile
  }
  const users = readDemoUsers()
  if (users.some((item) => item.email.toLowerCase() === email.toLowerCase())) {
    throw new Error('An account with this email already exists. Sign in instead.')
  }
  if (role === 'admin' && adminCode.trim() !== DEMO_ADMIN_CODE) throw new Error('That admin access code is not valid.')
  const account = { uid: `demo-${Date.now().toString(36)}`, email, password, displayName, role }
  localStorage.setItem(USERS_KEY, JSON.stringify([...users, account]))
  const user = toPublicUser(account)
  setDemoSession(user)
  return user
}

export async function signOut() {
  if (firebaseConfigured) {
    await firebaseSignOut(auth)
    return
  }
  setDemoSession(null)
}
