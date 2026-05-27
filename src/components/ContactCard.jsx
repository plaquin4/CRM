import { Link } from 'react-router-dom'
import { priorityColor, stageBadgeColor, formatRelative, isMobile } from '../lib/helpers'

export default function ContactCard({
  contact,
  lastActivity,
  onLogActivity,
  onEmail,
  onSnooze,
  showFollowUp = true,
}) {
  function handleCall() {
    if (!contact.phone) return
    if (isMobile()) {
      window.location.href = `tel:${contact.phone}`
    } else {
      navigator.clipboard?.writeText(contact.phone)
      // Brief inline feedback
      const el = document.getElementById(`call-${contact.id}`)
      if (el) {
        const orig = el.textContent
        el.textContent = 'Copied!'
        setTimeout(() => { el.textContent = orig }, 1200)
      }
    }
  }

  return (
    <div className="card p-4">
      <div className="flex items-start gap-3">
        <div className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${priorityColor(contact.priority)}`}
             title={`${contact.priority} priority`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Link
                to={`/contacts/${contact.id}`}
                className="font-medium text-white hover:underline block truncate"
              >
                {contact.first_name} {contact.last_name}
              </Link>
              {(contact.company || contact.role) && (
                <div className="text-sm text-gray-400 truncate">
                  {[contact.role, contact.company].filter(Boolean).join(' · ')}
                </div>
              )}
            </div>
            <span className={`text-[11px] px-2 py-0.5 rounded ${stageBadgeColor(contact.stage)} whitespace-nowrap`}>
              {contact.stage}
            </span>
          </div>

          {contact.phone && (
            <a
              href={`tel:${contact.phone}`}
              className="inline-block mt-2 text-accent text-sm"
              onClick={(e) => {
                if (!isMobile()) {
                  e.preventDefault()
                  handleCall()
                }
              }}
            >
              {contact.phone}
            </a>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-400">
            <span>Attempt #{contact.attempt_count || 0}</span>
            {showFollowUp && contact.next_follow_up && (
              <span>Due: {formatRelative(contact.next_follow_up)}</span>
            )}
          </div>

          {lastActivity && (
            <div className="mt-2 text-xs text-gray-500 border-l-2 border-gray-800 pl-2">
              <span className="text-gray-400">
                {lastActivity.activity_type} · {lastActivity.outcome}
              </span>
              {lastActivity.notes && <> — {lastActivity.notes}</>}
              <span className="block text-gray-600">
                {formatRelative(lastActivity.created_at)}
              </span>
            </div>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              id={`call-${contact.id}`}
              onClick={handleCall}
              disabled={!contact.phone}
              className="btn btn-secondary text-sm disabled:opacity-40"
            >
              Call
            </button>
            <button onClick={() => onLogActivity(contact)} className="btn btn-primary text-sm">
              Log Activity
            </button>
            <button
              onClick={() => onEmail(contact)}
              disabled={!contact.email}
              className="btn btn-secondary text-sm disabled:opacity-40"
            >
              Email
            </button>
            {onSnooze && (
              <SnoozeMenu onSelect={(days) => onSnooze(contact, days)} />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function SnoozeMenu({ onSelect }) {
  return (
    <div className="relative group">
      <select
        onChange={(e) => {
          const v = e.target.value
          if (!v) return
          onSelect(Number(v))
          e.target.value = ''
        }}
        defaultValue=""
        className="btn btn-secondary text-sm appearance-none pr-8 cursor-pointer"
      >
        <option value="" disabled>Snooze…</option>
        <option value="1">Tomorrow</option>
        <option value="7">Next week</option>
        <option value="30">Next month</option>
      </select>
    </div>
  )
}
