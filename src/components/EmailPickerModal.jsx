import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { mergeTemplate, gmailComposeUrl } from '../lib/helpers'

export default function EmailPickerModal({ contact, onClose }) {
  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('email_templates')
      .select('*')
      .order('name')
      .then(({ data }) => {
        setTemplates(data || [])
        setLoading(false)
      })
  }, [])

  function openCompose(template) {
    const subject = template ? mergeTemplate(template.subject, contact) : ''
    const body = template ? mergeTemplate(template.body, contact) : ''
    const url = gmailComposeUrl(contact.email, subject, body)
    window.open(url, '_blank', 'noopener,noreferrer')
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/70 z-40 flex items-end md:items-center justify-center p-0 md:p-4"
         onClick={onClose}>
      <div className="bg-bg-surface w-full md:max-w-md md:rounded-lg rounded-t-lg border border-gray-800 max-h-[80vh] overflow-y-auto"
           onClick={(e) => e.stopPropagation()}>
        <div className="p-4 border-b border-gray-800 flex items-center justify-between">
          <div>
            <div className="font-semibold">Email</div>
            <div className="text-sm text-gray-400 truncate">
              {contact.email || 'no email on file'}
            </div>
          </div>
          <button onClick={onClose} className="btn btn-ghost px-3" aria-label="Close">✕</button>
        </div>

        <div className="p-4 space-y-2">
          {loading ? (
            <div className="text-sm text-gray-500">Loading…</div>
          ) : (
            <>
              <button
                onClick={() => openCompose(null)}
                className="w-full text-left p-3 rounded-md bg-bg-elevated hover:bg-gray-700 min-h-[44px]"
              >
                <div className="font-medium">Blank email</div>
                <div className="text-xs text-gray-400">Open Gmail with just the address</div>
              </button>
              {templates.map((t) => (
                <button
                  key={t.id}
                  onClick={() => openCompose(t)}
                  className="w-full text-left p-3 rounded-md bg-bg-elevated hover:bg-gray-700 min-h-[44px]"
                >
                  <div className="font-medium">{t.name}</div>
                  {t.subject && (
                    <div className="text-xs text-gray-400 truncate">
                      {mergeTemplate(t.subject, contact)}
                    </div>
                  )}
                </button>
              ))}
              {templates.length === 0 && (
                <div className="text-sm text-gray-500 px-1">
                  No templates yet — add one in the Templates tab.
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
