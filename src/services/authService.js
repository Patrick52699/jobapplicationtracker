import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth'
import { auth, firebaseConfigured } from './firebase.js'

const SESSION_KEY = 'trackr-demo-user'

function getDemoUser() {
  const stored = localStorage.getItem(SESSION_KEY)
  return stored ? JSON.parse(stored) : null
}

export function subscribeToAuth(onChange, onError) {
  if (firebaseConfigured) return onAuthStateChanged(auth, onChange, onError)
  onChange(getDemoUser())
  return () => {}
}

export async function signIn(email, password) {
  if (firebaseConfigured) {
    const credential = await signInWithEmailAndPassword(auth, email, password)
    return credential.user
  }
  const user = { uid: `demo-${email.toLowerCase()}`, email, displayName: email.split('@')[0] }
  localStorage.setItem(SESSION_KEY, JSON.stringify(user))
  window.dispatchEvent(new Event('trackr-auth-change'))
  return user
}

export async function signUp(displayName, email, password) {
  if (firebaseConfigured) {
    const credential = await createUserWithEmailAndPassword(auth, email, password)
    await updateProfile(credential.user, { displayName })
    return credential.user
  }
  const user = { uid: `demo-${email.toLowerCase()}`, email, displayName }
  localStorage.setItem(SESSION_KEY, JSON.stringify(user))
  window.dispatchEvent(new Event('trackr-auth-change'))
  return user
}

export async function signOut() {
  if (firebaseConfigured) {
    await firebaseSignOut(auth)
    return
  }
  localStorage.removeItem(SESSION_KEY)
  window.dispatchEvent(new Event('trackr-auth-change'))
}
