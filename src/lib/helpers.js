export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

export function scoreAnswers(questions, answerKey, answers) {
  if (!questions?.length || !answerKey) return null
  const correct = questions.filter((question) => answerKey[question.id] !== undefined && answers?.[question.id] === answerKey[question.id]).length
  return { correct, total: questions.length, percent: Math.round((correct / questions.length) * 100) }
}

export function scoreTone(percent) {
  if (percent == null) return 'none'
  if (percent >= 80) return 'high'
  if (percent >= 50) return 'mid'
  return 'low'
}

export function homePathFor(role) {
  return role === 'admin' ? '/admin' : '/dashboard'
}

export function formatToday() {
  return new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase()
}

export function formatDate(ms) {
  if (!ms) return '—'
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(ms))
}

export function initialsFor(user) {
  return (user?.displayName || user?.email || 'A')
    .split(/[\s@.]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

export function newId() {
  return Math.random().toString(36).slice(2, 10)
}
