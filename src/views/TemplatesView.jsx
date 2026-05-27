import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

export default function TemplatesView() {
  const { user } = useAuth()
  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null) // template object or 'new'

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase.from('email_templates').select('*').order('name')
    setTemplates(data || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function handleSave(payload, id) {
    if (id) {
      const { error } = await supabase.from('email_templates').update(payload).eq('id', id)
      if (error) { alert(error.message); return }
    } else {
      const { error } = await supabase.from('email_templates').insert({ ...payload, user_id: user.id })
      if (error) { alert(error.message); return }
    }
    setEditing(null)
    load()
  }

  async function handleDelete(id) {
    if (!confirm('Delete this template?')) return
    const { error } = await supabase.from('email_templates').delete().eq('id', id)
    if (error) { alert(error.message); return }
    load()
  }

  return (
    <div>
      <header className="mb-4 flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">Email Templates</h1>
          <p className="text-sm text-gray-400">
            Use <code className="text-xs bg-bg-elevated px-1 rounded">{'{{first_name}}'}</code>,{' '}
            <code className="text-xs bg-bg-elevated px-1 rounded">{'{{last_name}}'}</code>,{' '}
            <code className="text-xs bg-bg-elevated px-1 rounded">{'{{company}}'}</code> as merge fields.
          </p>
        </div>
        <button onClick={() => setEditing('new')} className="btn btn-primary text-sm">Add</button>
      </header>

      {loading ? (
        <div className="text-sm text-gray-500">Loading…</div>
      ) : templates.length === 0 ? (
        <div className="card p-6 text-center text-sm text-gray-500">
          No templates yet.
        </div>
      ) : (
        <div className="space-y-2">
          {templates.map((t) => (
            <div key={t.id} className="card p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-medium">{t.name}</div>
                  {t.subject && <div className="text-sm text-gray-400 truncate">{t.subject}</div>}
                </div>
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => setEditing(t)} className="btn btn-secondary text-xs">Edit</button>
                  <button onClick={() => handleDelete(t.id)} className="btn btn-ghost text-xs text-red-400">Delete</button>
                </div>
              </div>
              {t.body && (
                <pre className="mt-2 text-xs text-gray-400 whitespace-pre-wrap font-sans bg-bg-elevated p-2 rounded">
                  {t.body.length > 200 ? t.body.slice(0, 200) + '…' : t.body}
                </pre>
              )}
            </div>
          ))}
        </div>
      )}

      {editing && (
        <TemplateModal
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSave={(payload) => handleSave(payload, editing === 'new' ? null : editing.id)}
        />
      )}
    </div>
  )
}

function TemplateModal({ initial, onClose, onSave }) {
  const [name, setName] = useState(initial?.name || '')
  const [subject, setSubject] = useState(initial?.subject || '')
  const [body, setBody] = useState(initial?.body || '')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    await onSave({ name: name.trim(), subject: subject || null, body: body || null })
    setBusy(false)
  }

  return (
    <div className="fixed inset-0 bg-black/70 z-40 flex items-end md:items-center justify-center p-0 md:p-4"
         onClick={onClose}>
      <div className="bg-bg-surface w-full md:max-w-lg md:rounded-lg rounded-t-lg border border-gray-800 max-h-[90vh] overflow-y-auto"
           onClick={(e) => e.stopPropagation()}>
        <div className="p-4 border-b border-gray-800 flex items-center justify-between">
          <div className="font-semibold">{initial ? 'Edit template' : 'New template'}</div>
          <button onClick={onClose} className="btn btn-ghost px-3">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Name *</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full" />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Subject</label>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full" />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Body</label>
            <textarea
              rows={10}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full resize-none font-mono text-sm"
              placeholder={'Hi {{first_name}},\n\nQuick note about {{company}}…'}
            />
          </div>
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onClose} className="btn btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={busy} className="btn btn-primary flex-1">
              {busy ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
