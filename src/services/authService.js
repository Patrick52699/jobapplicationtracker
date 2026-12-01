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

export const ADMIN_EMAIL = 'patrickuwurukun@gmail.com'

// Stored as a SHA-256 hash so the admin password never appears in source control.
const ADMIN_ACCOUNT = {
  uid: 'admin-patrick',
  email: ADMIN_EMAIL,
  passwordHash: 'd2b99f24cda567fd06ac3bfc605b5cc035db67cc40940943dffa252e06b38ca1',
  displayName: 'Patrick',
  role: 'admin',
}

export const DEMO_ACCOUNTS = [
  { uid: 'demo-alex', email: 'alex@trackr.dev', password: 'applicant123', displayName: 'Alex Morgan', role: 'applicant' },
]

const SESSION_KEY = 'trackr-demo-session'
const USERS_KEY = 'trackr-demo-users'
const listeners = new Set()

export function isAdminEmail(email) {
  return email.trim().toLowerCase() === ADMIN_EMAIL
}

async function sha256(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function emit(user) {
  listeners.forEach((listener) => listener(user))
}

function toPublicUser(account) {
  return { uid: account.uid, email: account.email, displayName: account.displayName, role: account.role }
}

function readDemoUsers() {
  const stored = localStorage.getItem(USERS_KEY)
  const users = stored ? JSON.parse(stored) : DEMO_ACCOUNTS
  const applicants = users.filter((item) => item.role === 'applicant' && !isAdminEmail(item.email))
  if (applicants.length !== users.length || !stored) localStorage.setItem(USERS_KEY, JSON.stringify(applicants))
  return applicants
}

function readDemoSession() {
  const stored = localStorage.getItem(SESSION_KEY)
  const session = stored ? JSON.parse(stored) : null
  if (session?.role === 'admin' && !isAdminEmail(session.email)) {
    localStorage.removeItem(SESSION_KEY)
    return null
  }
  return session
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
  if (expectedRole === 'admin' && !isAdminEmail(email)) {
    throw new Error('That email and password combination is not right.')
  }
  if (firebaseConfigured) {
    const credential = await signInWithEmailAndPassword(auth, email, password)
    const profile = await loadProfile(credential.user)
    if (profile.role === 'admin' && !isAdminEmail(profile.email)) profile.role = null
    if (profile.role !== expectedRole) {
      await firebaseSignOut(auth)
      throw profile.role ? roleMismatch(profile.role) : new Error('This account has no role assigned yet.')
    }
    emit(profile)
    return profile
  }
  if (isAdminEmail(email)) {
    if ((await sha256(password)) !== ADMIN_ACCOUNT.passwordHash) {
      throw new Error('That email and password combination is not right.')
    }
    if (expectedRole !== 'admin') throw roleMismatch('admin')
    const user = toPublicUser(ADMIN_ACCOUNT)
    setDemoSession(user)
    return user
  }
  const account = readDemoUsers().find((item) => item.email.toLowerCase() === email.toLowerCase())
  if (!account || account.password !== password) throw new Error('That email and password combination is not right.')
  if (account.role !== expectedRole) throw roleMismatch(account.role)
  const user = toPublicUser(account)
  setDemoSession(user)
  return user
}

export async function signUp({ displayName, email, password, role }) {
  if (role !== 'applicant') throw new Error('Admin accounts cannot be created. Only the workspace owner has admin access.')
  if (isAdminEmail(email)) throw new Error('An account with this email already exists. Sign in instead.')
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
      throw reason
    }
    const profile = await loadProfile(credential.user)
    emit(profile)
    return profile
  }
  const users = readDemoUsers()
  if (users.some((item) => item.email.toLowerCase() === email.toLowerCase())) {
    throw new Error('An account with this email already exists. Sign in instead.')
  }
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
