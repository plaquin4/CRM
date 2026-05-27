import { useEffect, useState } from 'react'
import { STAGES, PRIORITIES } from '../lib/helpers'

const empty = {
  first_name: '',
  last_name: '',
  company: '',
  role: '',
  phone: '',
  email: '',
  notes: '',
  stage: 'New Lead',
  priority: 'Medium',
  tags: [],
  next_follow_up: '',
}

export default function ContactForm({ initial, onSubmit, onCancel, submitLabel = 'Save' }) {
  const [form, setForm] = useState(empty)
  const [tagsInput, setTagsInput] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (initial) {
      setForm({
        ...empty,
        ...initial,
        tags: initial.tags || [],
        next_follow_up: initial.next_follow_up || '',
      })
      setTagsInput((initial.tags || []).join(', '))
    } else {
      setForm(empty)
      setTagsInput('')
    }
  }, [initial])

  function update(k, v) {
    setForm((f) => ({ ...f, [k]: v }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true)
    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
    const payload = { ...form, tags, next_follow_up: form.next_follow_up || null }
    try {
      await onSubmit(payload)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-gray-400 mb-1">First name *</label>
          <input required value={form.first_name} onChange={(e) => update('first_name', e.target.value)} className="w-full" />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">Last name</label>
          <input value={form.last_name || ''} onChange={(e) => update('last_name', e.target.value)} className="w-full" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-gray-400 mb-1">Company</label>
          <input value={form.company || ''} onChange={(e) => update('company', e.target.value)} className="w-full" />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">Role</label>
          <input value={form.role || ''} onChange={(e) => update('role', e.target.value)} className="w-full" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-gray-400 mb-1">Phone</label>
          <input type="tel" value={form.phone || ''} onChange={(e) => update('phone', e.target.value)} className="w-full" />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">Email</label>
          <input type="email" value={form.email || ''} onChange={(e) => update('email', e.target.value)} className="w-full" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-gray-400 mb-1">Stage</label>
          <select value={form.stage} onChange={(e) => update('stage', e.target.value)} className="w-full">
            {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">Priority</label>
          <select value={form.priority} onChange={(e) => update('priority', e.target.value)} className="w-full">
            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="block text-xs text-gray-400 mb-1">Next follow-up</label>
        <input
          type="date"
          value={form.next_follow_up || ''}
          onChange={(e) => update('next_follow_up', e.target.value)}
          className="w-full"
        />
      </div>
      <div>
        <label className="block text-xs text-gray-400 mb-1">Tags (comma-separated)</label>
        <input value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} className="w-full" placeholder="cold, vc, intro" />
      </div>
      <div>
        <label className="block text-xs text-gray-400 mb-1">Notes</label>
        <textarea
          rows={3}
          value={form.notes || ''}
          onChange={(e) => update('notes', e.target.value)}
          className="w-full resize-none"
        />
      </div>

      <div className="flex gap-2 pt-2">
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn btn-secondary flex-1">
            Cancel
          </button>
        )}
        <button type="submit" disabled={busy} className="btn btn-primary flex-1">
          {busy ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
