import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Papa from 'papaparse'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import ContactForm from '../components/ContactForm'
import ActivityModal from '../components/ActivityModal'
import EmailPickerModal from '../components/EmailPickerModal'
import {
  STAGES,
  PRIORITIES,
  PRIORITY_ORDER,
  priorityColor,
  stageBadgeColor,
  formatRelative,
  downloadCSV,
} from '../lib/helpers'

export default function ContactsView() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [contacts, setContacts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showArchived, setShowArchived] = useState(false)
  const [search, setSearch] = useState('')
  const [stageFilter, setStageFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [tagFilter, setTagFilter] = useState('')
  const [sortBy, setSortBy] = useState('next_follow_up') // name | company | next_follow_up | created_at
  const [showAdd, setShowAdd] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [activityFor, setActivityFor] = useState(null)
  const [emailFor, setEmailFor] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase.from('contacts').select('*')
    if (error) console.error(error)
    setContacts(data || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const allTags = useMemo(() => {
    const s = new Set()
    contacts.forEach((c) => (c.tags || []).forEach((t) => s.add(t)))
    return Array.from(s).sort()
  }, [contacts])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    let rows = contacts.filter((c) => showArchived ? c.is_archived : !c.is_archived)
    if (q) {
      rows = rows.filter((c) => {
        const haystack = [
          c.first_name, c.last_name, c.company, c.email, c.phone, c.notes,
        ].filter(Boolean).join(' ').toLowerCase()
        return haystack.includes(q)
      })
    }
    if (stageFilter) rows = rows.filter((c) => c.stage === stageFilter)
    if (priorityFilter) rows = rows.filter((c) => c.priority === priorityFilter)
    if (tagFilter) rows = rows.filter((c) => (c.tags || []).includes(tagFilter))

    rows.sort((a, b) => {
      if (sortBy === 'name') {
        return `${a.first_name} ${a.last_name || ''}`.localeCompare(`${b.first_name} ${b.last_name || ''}`)
      }
      if (sortBy === 'company') return (a.company || '').localeCompare(b.company || '')
      if (sortBy === 'created_at') return (b.created_at || '').localeCompare(a.created_at || '')
      // next_follow_up — soonest first, nulls last, then priority
      const af = a.next_follow_up || '9999-12-31'
      const bf = b.next_follow_up || '9999-12-31'
      const cmp = af.localeCompare(bf)
      if (cmp !== 0) return cmp
      return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
    })

    return rows
  }, [contacts, showArchived, search, stageFilter, priorityFilter, tagFilter, sortBy])

  async function handleAdd(payload) {
    const { data, error } = await supabase
      .from('contacts')
      .insert({ ...payload, user_id: user.id })
      .select()
      .single()
    if (error) {
      alert('Failed to create contact: ' + error.message)
      return
    }
    setShowAdd(false)
    setContacts((prev) => [data, ...prev])
  }

  function handleExportContacts() {
    const rows = filtered.map((c) => ({
      first_name: c.first_name,
      last_name: c.last_name || '',
      company: c.company || '',
      role: c.role || '',
      phone: c.phone || '',
      email: c.email || '',
      stage: c.stage,
      priority: c.priority,
      tags: (c.tags || []).join('; '),
      next_follow_up: c.next_follow_up || '',
      attempt_count: c.attempt_count || 0,
      is_archived: c.is_archived,
      notes: c.notes || '',
      created_at: c.created_at,
    }))
    downloadCSV(`contacts-${new Date().toISOString().slice(0,10)}.csv`, rows)
  }

  async function handleExportActivities() {
    const { data, error } = await supabase
      .from('activities')
      .select('*, contacts(first_name,last_name,company)')
      .order('created_at', { ascending: false })
    if (error) {
      alert('Failed to export: ' + error.message)
      return
    }
    const rows = (data || []).map((a) => ({
      created_at: a.created_at,
      contact: `${a.contacts?.first_name || ''} ${a.contacts?.last_name || ''}`.trim(),
      company: a.contacts?.company || '',
      activity_type: a.activity_type,
      outcome: a.outcome,
      notes: a.notes || '',
      follow_up_date: a.follow_up_date || '',
    }))
    downloadCSV(`activities-${new Date().toISOString().slice(0,10)}.csv`, rows)
  }

  return (
    <div>
      <header className="mb-4 flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">Contacts</h1>
          <p className="text-sm text-gray-400">
            {loading ? 'Loading…' : `${filtered.length} of ${contacts.length}`}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowImport(true)} className="btn btn-secondary text-sm">Import</button>
          <button onClick={() => setShowAdd(true)} className="btn btn-primary text-sm">Add</button>
        </div>
      </header>

      <div className="card p-3 mb-4 space-y-2">
        <input
          placeholder="Search name, company, email, phone, notes…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full"
        />
        <div className="flex flex-wrap gap-2">
          <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="text-sm">
            <option value="">All stages</option>
            {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="text-sm">
            <option value="">All priorities</option>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          {allTags.length > 0 && (
            <select value={tagFilter} onChange={(e) => setTagFilter(e.target.value)} className="text-sm">
              <option value="">All tags</option>
              {allTags.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          )}
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="text-sm">
            <option value="next_follow_up">Sort: follow-up</option>
            <option value="name">Sort: name</option>
            <option value="company">Sort: company</option>
            <option value="created_at">Sort: created</option>
          </select>
          <label className="text-sm text-gray-400 inline-flex items-center gap-2 ml-auto">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="!w-auto"
            />
            Show archived
          </label>
        </div>
        <div className="flex gap-2 pt-1">
          <button onClick={handleExportContacts} className="btn btn-ghost text-xs">Export contacts CSV</button>
          <button onClick={handleExportActivities} className="btn btn-ghost text-xs">Export activities CSV</button>
        </div>
      </div>

      <div className="space-y-2">
        {filtered.map((c) => (
          <Link
            key={c.id}
            to={`/contacts/${c.id}`}
            className="card p-3 flex items-center gap-3 hover:border-gray-700"
          >
            <span className={`w-2 h-2 rounded-full shrink-0 ${priorityColor(c.priority)}`} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium truncate">
                  {c.first_name} {c.last_name}
                </span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded ${stageBadgeColor(c.stage)}`}>
                  {c.stage}
                </span>
              </div>
              <div className="text-xs text-gray-400 truncate">
                {[c.company, c.role].filter(Boolean).join(' · ') || '—'}
              </div>
            </div>
            <div className="text-xs text-gray-500 shrink-0 text-right">
              {c.next_follow_up ? formatRelative(c.next_follow_up) : 'No follow-up'}
            </div>
          </Link>
        ))}
        {!loading && filtered.length === 0 && (
          <div className="card p-6 text-center text-sm text-gray-500">
            No contacts match.
          </div>
        )}
      </div>

      {showAdd && (
        <Modal title="Add contact" onClose={() => setShowAdd(false)}>
          <ContactForm
            onSubmit={handleAdd}
            onCancel={() => setShowAdd(false)}
            submitLabel="Create"
          />
        </Modal>
      )}

      {showImport && (
        <ImportModal
          onClose={() => setShowImport(false)}
          onDone={() => { setShowImport(false); load() }}
          userId={user.id}
        />
      )}

      {activityFor && (
        <ActivityModal
          contact={activityFor}
          onClose={() => setActivityFor(null)}
          onSaved={load}
        />
      )}
      {emailFor && (
        <EmailPickerModal contact={emailFor} onClose={() => setEmailFor(null)} />
      )}
    </div>
  )
}

// ----- helpers -----

function Modal({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/70 z-40 flex items-end md:items-center justify-center p-0 md:p-4"
         onClick={onClose}>
      <div className="bg-bg-surface w-full md:max-w-lg md:rounded-lg rounded-t-lg border border-gray-800 max-h-[90vh] overflow-y-auto"
           onClick={(e) => e.stopPropagation()}>
        <div className="p-4 border-b border-gray-800 flex items-center justify-between">
          <div className="font-semibold">{title}</div>
          <button onClick={onClose} className="btn btn-ghost px-3" aria-label="Close">✕</button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  )
}

// ----- CSV import -----

const CONTACT_FIELDS = ['first_name', 'last_name', 'company', 'role', 'phone', 'email']
const FIELD_ALIASES = {
  first_name: ['first', 'firstname', 'first name', 'first_name', 'given name', 'fname'],
  last_name: ['last', 'lastname', 'last name', 'last_name', 'surname', 'lname'],
  company: ['company', 'organization', 'org', 'employer', 'business'],
  role: ['role', 'title', 'job', 'job title', 'position'],
  phone: ['phone', 'phone number', 'mobile', 'cell', 'tel'],
  email: ['email', 'e-mail', 'email address'],
}

function autoMap(headers) {
  const map = {}
  for (const field of CONTACT_FIELDS) {
    const aliases = FIELD_ALIASES[field]
    const found = headers.find((h) => aliases.includes(h.toLowerCase().trim()))
    if (found) map[field] = found
  }
  return map
}

function ImportModal({ onClose, onDone, userId }) {
  const [rows, setRows] = useState([])
  const [headers, setHeaders] = useState([])
  const [map, setMap] = useState({})
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setErr('')
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        const hs = res.meta.fields || []
        setHeaders(hs)
        setRows(res.data || [])
        setMap(autoMap(hs))
      },
      error: (e) => setErr(e.message),
    })
  }

  async function handleImport() {
    if (!map.first_name) {
      setErr('You must map a column to First name.')
      return
    }
    setBusy(true)
    const toInsert = rows.map((r) => {
      const c = { user_id: userId, stage: 'New Lead', priority: 'Medium' }
      for (const field of CONTACT_FIELDS) {
        if (map[field]) c[field] = (r[map[field]] || '').trim() || null
      }
      // first_name is required & non-null
      if (!c.first_name) c.first_name = '(Unknown)'
      return c
    })
    // Insert in chunks to avoid payload limits
    const chunk = 200
    for (let i = 0; i < toInsert.length; i += chunk) {
      const slice = toInsert.slice(i, i + chunk)
      const { error } = await supabase.from('contacts').insert(slice)
      if (error) {
        setErr(`Error importing batch ${i / chunk + 1}: ${error.message}`)
        setBusy(false)
        return
      }
    }
    setBusy(false)
    onDone()
  }

  return (
    <Modal title="Import CSV" onClose={onClose}>
      {rows.length === 0 ? (
        <div className="space-y-3">
          <p className="text-sm text-gray-400">
            Upload a CSV file. Columns can be mapped to contact fields in the next step.
          </p>
          <input type="file" accept=".csv,text/csv" onChange={handleFile} className="w-full" />
          {err && <div className="text-sm text-red-400">{err}</div>}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="text-sm text-gray-400">
            {rows.length} rows found. Map columns:
          </div>
          {CONTACT_FIELDS.map((f) => (
            <div key={f} className="flex items-center gap-2">
              <label className="w-28 text-sm text-gray-300 capitalize">{f.replace('_', ' ')}</label>
              <select
                value={map[f] || ''}
                onChange={(e) => setMap((m) => ({ ...m, [f]: e.target.value || undefined }))}
                className="flex-1 text-sm"
              >
                <option value="">— skip —</option>
                {headers.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </div>
          ))}

          <div className="border-t border-gray-800 pt-3">
            <div className="text-xs text-gray-500 mb-2">Preview (first 5 rows):</div>
            <div className="overflow-x-auto">
              <table className="text-xs w-full">
                <thead>
                  <tr className="text-gray-500">
                    {CONTACT_FIELDS.map((f) => (
                      <th key={f} className="text-left pr-3 pb-1">{f}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 5).map((r, i) => (
                    <tr key={i} className="border-t border-gray-800">
                      {CONTACT_FIELDS.map((f) => (
                        <td key={f} className="pr-3 py-1 text-gray-300">
                          {map[f] ? (r[map[f]] || '') : <span className="text-gray-600">—</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {err && <div className="text-sm text-red-400">{err}</div>}

          <div className="flex gap-2">
            <button onClick={onClose} className="btn btn-secondary flex-1">Cancel</button>
            <button onClick={handleImport} disabled={busy} className="btn btn-primary flex-1">
              {busy ? 'Importing…' : `Import ${rows.length}`}
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}
