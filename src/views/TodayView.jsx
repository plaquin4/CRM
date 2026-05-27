import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import ContactCard from '../components/ContactCard'
import ActivityModal from '../components/ActivityModal'
import EmailPickerModal from '../components/EmailPickerModal'
import {
  todayISO,
  PRIORITY_ORDER,
  toISODate,
  addDays,
} from '../lib/helpers'

export default function TodayView() {
  const { refreshTodayCount } = useOutletContext() || {}
  const [contacts, setContacts] = useState([])
  const [activitiesMap, setActivitiesMap] = useState({}) // contact_id -> latest activity
  const [loading, setLoading] = useState(true)
  const [activityFor, setActivityFor] = useState(null)
  const [emailFor, setEmailFor] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    // Contacts due today or earlier (or null = never contacted)
    const { data: c, error } = await supabase
      .from('contacts')
      .select('*')
      .eq('is_archived', false)
      .or(`next_follow_up.lte.${todayISO()},next_follow_up.is.null`)
    if (error) {
      console.error(error)
      setLoading(false)
      return
    }
    const sorted = [...(c || [])].sort((a, b) => {
      const p = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
      if (p !== 0) return p
      const af = a.next_follow_up || '9999-12-31'
      const bf = b.next_follow_up || '9999-12-31'
      return af.localeCompare(bf)
    })
    setContacts(sorted)

    // Latest activity per contact
    if (sorted.length > 0) {
      const ids = sorted.map((x) => x.id)
      const { data: acts } = await supabase
        .from('activities')
        .select('*')
        .in('contact_id', ids)
        .order('created_at', { ascending: false })
      const m = {}
      for (const a of acts || []) {
        if (!m[a.contact_id]) m[a.contact_id] = a
      }
      setActivitiesMap(m)
    } else {
      setActivitiesMap({})
    }
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  function handleSaved() {
    refreshTodayCount?.()
    load()
  }

  async function handleSnooze(contact, days) {
    const newDate = toISODate(addDays(new Date(), days))
    // Optimistic update
    setContacts((prev) => prev.filter((c) => c.id !== contact.id))
    refreshTodayCount?.()
    const { error } = await supabase
      .from('contacts')
      .update({ next_follow_up: newDate })
      .eq('id', contact.id)
    if (error) {
      console.error(error)
      alert('Failed to snooze: ' + error.message)
      load()
    }
  }

  return (
    <div>
      <header className="mb-4">
        <h1 className="text-2xl font-semibold">Today</h1>
        <p className="text-sm text-gray-400">
          {loading ? 'Loading…' : `${contacts.length} contact${contacts.length === 1 ? '' : 's'} to work through`}
        </p>
      </header>

      {!loading && contacts.length === 0 && (
        <div className="card p-8 text-center">
          <div className="text-lg mb-1">All caught up</div>
          <div className="text-sm text-gray-500">No follow-ups due today. Go take a break.</div>
        </div>
      )}

      <div className="space-y-3">
        {contacts.map((c) => (
          <ContactCard
            key={c.id}
            contact={c}
            lastActivity={activitiesMap[c.id]}
            onLogActivity={(ct) => setActivityFor(ct)}
            onEmail={(ct) => setEmailFor(ct)}
            onSnooze={handleSnooze}
          />
        ))}
      </div>

      {activityFor && (
        <ActivityModal
          contact={activityFor}
          onClose={() => setActivityFor(null)}
          onSaved={handleSaved}
        />
      )}
      {emailFor && (
        <EmailPickerModal contact={emailFor} onClose={() => setEmailFor(null)} />
      )}
    </div>
  )
}
