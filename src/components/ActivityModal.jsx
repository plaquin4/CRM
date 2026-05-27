import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import {
  ACTIVITY_TYPES,
  OUTCOMES,
  smartFollowUpDate,
  nextStage,
  todayISO,
} from '../lib/helpers'

export default function ActivityModal({ contact, onClose, onSaved }) {
  const { user } = useAuth()
  const [activityType, setActivityType] = useState('Call')
  const [outcome, setOutcome] = useState(null)
  const [notes, setNotes] = useState('')
  const [followUp, setFollowUp] = useState('')
  const [archive, setArchive] = useState(false)
  const [saving, setSaving] = useState(false)

  // When outcome changes, populate the smart default
  useEffect(() => {
    if (!outcome) return
    const def = smartFollowUpDate(outcome, contact.attempt_count || 0)
    setFollowUp(def || '')
    setArchive(outcome === 'Not Interested')
  }, [outcome, contact.attempt_count])

  // ESC closes
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  async function handleSave() {
    if (!outcome) return
    setSaving(true)

    // Insert activity
    const { error: actErr } = await supabase.from('activities').insert({
      contact_id: contact.id,
      activity_type: activityType,
      outcome,
      notes: notes || null,
      follow_up_date: followUp || null,
      user_id: user.id,
    })
    if (actErr) {
      console.error(actErr)
      alert('Failed to save activity: ' + actErr.message)
      setSaving(false)
      return
    }

    // Update contact
    const incrementsAttempt = activityType === 'Call' || activityType === 'Email'
    const update = {
      stage: nextStage(contact, outcome),
      next_follow_up: followUp || null,
      is_archived: archive ? true : contact.is_archived,
    }
    if (incrementsAttempt) {
      update.attempt_count = (contact.attempt_count || 0) + 1
    }

    const { error: upErr } = await supabase
      .from('contacts')
      .update(update)
      .eq('id', contact.id)

    setSaving(false)
    if (upErr) {
      console.error(upErr)
      alert('Failed to update contact: ' + upErr.message)
      return
    }
    onSaved?.()
    onClose()
  }

  return (
    <div
      className="fixed inset-0 bg-black/70 z-40 flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={onClose}
    >
      <div
        className="bg-bg-surface w-full md:max-w-lg md:rounded-lg rounded-t-lg border border-gray-800 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-gray-800 flex items-center justify-between">
          <div>
            <div className="font-semibold">Log activity</div>
            <div className="text-sm text-gray-400">
              {contact.first_name} {contact.last_name}
              {contact.company ? ` · ${contact.company}` : ''}
            </div>
          </div>
          <button onClick={onClose} className="btn btn-ghost px-3" aria-label="Close">✕</button>
        </div>

        <div className="p-4 space-y-4">
          {/* Activity type */}
          <div>
            <div className="text-xs uppercase tracking-wide text-gray-500 mb-2">Type</div>
            <div className="grid grid-cols-3 gap-2">
              {ACTIVITY_TYPES.map((t) => (
                <button
                  key={t}
                  onClick={() => setActivityType(t)}
                  className={`btn ${
                    activityType === t ? 'btn-primary' : 'btn-secondary'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Outcome */}
          <div>
            <div className="text-xs uppercase tracking-wide text-gray-500 mb-2">Outcome</div>
            <div className="grid grid-cols-2 gap-2">
              {OUTCOMES.map((o) => (
                <button
                  key={o}
                  onClick={() => setOutcome(o)}
                  className={`btn min-h-[56px] text-base ${
                    outcome === o ? 'btn-primary' : 'btn-secondary'
                  }`}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs uppercase tracking-wide text-gray-500 mb-2 block">
              Notes (optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="w-full resize-none"
              placeholder="Quick note…"
            />
          </div>

          {/* Follow-up */}
          <div>
            <label className="text-xs uppercase tracking-wide text-gray-500 mb-2 block">
              Next follow-up
            </label>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={followUp || ''}
                min={todayISO()}
                onChange={(e) => setFollowUp(e.target.value)}
                disabled={archive}
                className="flex-1"
              />
              {followUp && !archive && (
                <button
                  onClick={() => setFollowUp('')}
                  className="btn btn-ghost text-sm"
                >
                  Clear
                </button>
              )}
            </div>
            {archive && (
              <div className="text-xs text-amber-400 mt-2">
                Contact will be archived (no follow-up needed).
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-gray-800 flex gap-2">
          <button onClick={onClose} className="btn btn-secondary flex-1">Cancel</button>
          <button
            onClick={handleSave}
            disabled={!outcome || saving}
            className="btn btn-primary flex-1 disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}
