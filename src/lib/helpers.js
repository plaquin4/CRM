// ============================================================
// Date helpers
// ============================================================

/** Returns YYYY-MM-DD for a given Date (local time). */
export function toISODate(d) {
  if (!d) return null
  const date = d instanceof Date ? d : new Date(d)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function todayISO() {
  return toISODate(new Date())
}

export function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

/** Adds N business days (skips Sat/Sun). */
export function addBusinessDays(date, days) {
  let d = new Date(date)
  let added = 0
  while (added < days) {
    d.setDate(d.getDate() + 1)
    const dow = d.getDay() // 0 Sun, 6 Sat
    if (dow !== 0 && dow !== 6) added++
  }
  return d
}

export function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export function formatRelative(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const diffDays = Math.round((target - today) / 86400000)
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Tomorrow'
  if (diffDays === -1) return 'Yesterday'
  if (diffDays < 0) return `${Math.abs(diffDays)} days overdue`
  if (diffDays < 7) return `In ${diffDays} days`
  return formatDate(dateStr)
}

// ============================================================
// Smart follow-up defaults
// ============================================================

/**
 * Returns an ISO date string (YYYY-MM-DD) for the smart-default
 * follow-up based on outcome and current attempt_count, or null
 * if there should be no default.
 */
export function smartFollowUpDate(outcome, attemptCount) {
  const today = new Date()
  switch (outcome) {
    case 'No Answer':
    case 'Voicemail':
      if (attemptCount < 2) return toISODate(addBusinessDays(today, 3))
      if (attemptCount < 4) return toISODate(addDays(today, 14))
      return toISODate(addDays(today, 30))
    case 'Connected':
      return toISODate(addDays(today, 7))
    case 'Follow Up Later':
      return toISODate(addDays(today, 7))
    case 'Meeting Booked':
    case 'Not Interested':
    default:
      return null
  }
}

// ============================================================
// Stage transitions
// ============================================================

/**
 * Given a contact's current state and an outcome, returns the
 * new stage (or the existing one if no change applies).
 */
export function nextStage(contact, outcome) {
  let stage = contact.stage
  // First activity on a New Lead -> Attempting Contact
  if (stage === 'New Lead') stage = 'Attempting Contact'
  if (outcome === 'Connected') stage = 'In Conversation'
  if (outcome === 'Meeting Booked') stage = 'Meeting Scheduled'
  if (outcome === 'Not Interested') stage = 'Lost'
  return stage
}

// ============================================================
// Email merge + Gmail compose URL
// ============================================================

export function mergeTemplate(text, contact) {
  if (!text) return ''
  return text
    .replaceAll('{{first_name}}', contact.first_name || '')
    .replaceAll('{{last_name}}', contact.last_name || '')
    .replaceAll('{{company}}', contact.company || '')
}

export function gmailComposeUrl(to, subject, body) {
  const params = new URLSearchParams()
  params.set('view', 'cm')
  params.set('fs', '1')
  if (to) params.set('to', to)
  if (subject) params.set('su', subject)
  if (body) params.set('body', body)
  return `https://mail.google.com/mail/?${params.toString()}`
}

// ============================================================
// CSV export
// ============================================================

export function downloadCSV(filename, rows) {
  if (!rows || rows.length === 0) {
    alert('Nothing to export.')
    return
  }
  const headers = Object.keys(rows[0])
  const escape = (v) => {
    if (v === null || v === undefined) return ''
    const s = Array.isArray(v) ? v.join('; ') : String(v)
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replaceAll('"', '""')}"`
    }
    return s
  }
  const csv = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

// ============================================================
// UI helpers
// ============================================================

export const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 }

export const STAGES = [
  'New Lead',
  'Attempting Contact',
  'In Conversation',
  'Meeting Scheduled',
  'Proposal Sent',
  'Won',
  'Lost',
]

export const PRIORITIES = ['High', 'Medium', 'Low']

export const OUTCOMES = [
  'Connected',
  'No Answer',
  'Voicemail',
  'Meeting Booked',
  'Not Interested',
  'Follow Up Later',
]

export const ACTIVITY_TYPES = ['Call', 'Email', 'Meeting']

export function priorityColor(p) {
  if (p === 'High') return 'bg-priority-high'
  if (p === 'Medium') return 'bg-priority-medium'
  return 'bg-priority-low'
}

export function stageBadgeColor(stage) {
  switch (stage) {
    case 'New Lead': return 'bg-gray-700 text-gray-200'
    case 'Attempting Contact': return 'bg-blue-900 text-blue-200'
    case 'In Conversation': return 'bg-cyan-900 text-cyan-200'
    case 'Meeting Scheduled': return 'bg-purple-900 text-purple-200'
    case 'Proposal Sent': return 'bg-amber-900 text-amber-200'
    case 'Won': return 'bg-green-900 text-green-200'
    case 'Lost': return 'bg-red-900 text-red-200'
    default: return 'bg-gray-700 text-gray-200'
  }
}

export function isMobile() {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches
}
