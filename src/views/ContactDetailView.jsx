import { useCallback, useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import ContactForm from '../components/ContactForm'
import ActivityModal from '../components/ActivityModal'
import EmailPickerModal from '../components/EmailPickerModal'
import {
  stageBadgeColor,
  priorityColor,
  formatDate,
  formatRelative,
  isMobile,
} from '../lib/helpers'

export default function ContactDetailView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [contact, setContact] = useState(null)
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [logging, setLogging] = useState(false)
  const [emailing, setEmailing] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const [{ data: c }, { data: acts }] = await Promise.all([
      supabase.from('contacts').select('*').eq('id', id).single(),
      supabase.from('activities').select('*').eq('contact_id', id).order('created_at', { ascending: false }),
    ])
    setContact(c || null)
    setActivities(acts || [])
    setLoading(false)
  }, [id])

  useEffect(() => { load() }, [load])

  async function handleSave(payload) {
    const { data, error } = await supabase
      .from('contacts')
      .update(payload)
      .eq('id', id)
      .select()
      .single()
    if (error) {
      alert('Failed to update: ' + error.message)
      return
    }
    setContact(data)
    setEditing(false)
  }

  async function toggleArchive() {
    const newVal = !contact.is_archived
    if (newVal && !confirm('Archive this contact?')) return
    const { data, error } = await supabase
      .from('contacts')
      .update({ is_archived: newVal })
      .eq('id', id)
      .select()
      .single()
    if (error) {
      alert(error.message)
      return
    }
    setContact(data)
  }

  async function handleDelete() {
    if (!confirm('Permanently delete this contact and all their activities? This cannot be undone.')) return
    const { error } = await supabase.from('contacts').delete().eq('id', id)
    if (error) {
      alert(error.message)
      return
    }
    navigate('/contacts')
  }

  function handleCall() {
    if (!contact?.phone) return
    if (isMobile()) {
      window.location.href = `tel:${contact.phone}`
    } else {
      navigator.clipboard?.writeText(contact.phone)
      alert('Phone number copied: ' + contact.phone)
    }
  }

  if (loading) {
    return <div className="text-sm text-gray-500">Loading…</div>
  }
  if (!contact) {
    return (
      <div>
        <Link to="/contacts" className="text-accent text-sm">← Back to contacts</Link>
        <div className="card p-6 mt-4 text-center text-gray-500">Contact not found.</div>
      </div>
    )
  }

  return (
    <div>
      <Link to="/contacts" className="text-accent text-sm">← Back to contacts</Link>

      {!editing && (
        <div className="card p-4 mt-3">
          <div className="flex items-start gap-3">
            <span className={`mt-2 w-2.5 h-2.5 rounded-full shrink-0 ${priorityColor(contact.priority)}`} />
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div>
                  <h1 className="text-xl font-semibold">
                    {contact.first_name} {contact.last_name}
                  </h1>
                  <div className="text-sm text-gray-400">
                    {[contact.role, contact.company].filter(Boolean).join(' · ') || '—'}
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded ${stageBadgeColor(contact.stage)} whitespace-nowrap`}>
                  {contact.stage}
                </span>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 mt-3 text-sm">
                <div>
                  <dt className="text-xs text-gray-500">Phone</dt>
                  <dd>
                    {contact.phone ? (
                      <a href={`tel:${contact.phone}`} onClick={(e) => { if (!isMobile()) { e.preventDefault(); handleCall() } }} className="text-accent">
                        {contact.phone}
                      </a>
                    ) : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500">Email</dt>
                  <dd>{contact.email || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500">Priority</dt>
                  <dd>{contact.priority}</dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500">Attempts</dt>
                  <dd>{contact.attempt_count || 0}</dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500">Next follow-up</dt>
                  <dd>{contact.next_follow_up ? `${formatDate(contact.next_follow_up)} (${formatRelative(contact.next_follow_up)})` : '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500">Tags</dt>
                  <dd>{(contact.tags || []).length > 0 ? contact.tags.join(', ') : '—'}</dd>
                </div>
              </dl>

              {contact.notes && (
                <div className="mt-3 text-sm whitespace-pre-wrap bg-bg-elevated p-3 rounded-md">
                  {contact.notes}
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <button onClick={() => setLogging(true)} className="btn btn-primary text-sm">Log Activity</button>
                <button onClick={() => setEmailing(true)} disabled={!contact.email} className="btn btn-secondary text-sm disabled:opacity-40">Email</button>
                <button onClick={handleCall} disabled={!contact.phone} className="btn btn-secondary text-sm disabled:opacity-40">Call</button>
                <button onClick={() => setEditing(true)} className="btn btn-secondary text-sm">Edit</button>
                <button onClick={toggleArchive} className="btn btn-ghost text-sm">
                  {contact.is_archived ? 'Unarchive' : 'Archive'}
                </button>
                <button onClick={handleDelete} className="btn btn-ghost text-sm text-red-400 ml-auto">Delete</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <div className="card p-4 mt-3">
          <h2 className="font-semibold mb-3">Edit contact</h2>
          <ContactForm
            initial={contact}
            onSubmit={handleSave}
            onCancel={() => setEditing(false)}
          />
        </div>
      )}

      <section className="mt-6">
        <h2 className="text-sm uppercase tracking-wide text-gray-500 mb-2">Activity</h2>
        {activities.length === 0 ? (
          <div className="card p-4 text-sm text-gray-500">No activity logged yet.</div>
        ) : (
          <ol className="space-y-2">
            {activities.map((a) => (
              <li key={a.id} className="card p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-medium">
                    {a.activity_type} · <span className="text-accent">{a.outcome}</span>
                  </div>
                  <div className="text-xs text-gray-500">{formatRelative(a.created_at)}</div>
                </div>
                {a.notes && <div className="mt-1 text-gray-300 whitespace-pre-wrap">{a.notes}</div>}
                {a.follow_up_date && (
                  <div className="mt-1 text-xs text-gray-500">
                    Set follow-up: {formatDate(a.follow_up_date)}
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>

      {logging && (
        <ActivityModal
          contact={contact}
          onClose={() => setLogging(false)}
          onSaved={load}
        />
      )}
      {emailing && (
        <EmailPickerModal contact={contact} onClose={() => setEmailing(false)} />
      )}
    </div>
  )
}
