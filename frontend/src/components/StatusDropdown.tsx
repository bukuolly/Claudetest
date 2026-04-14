import { useState } from 'react'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { STATUS_LABELS, type Status } from '../types'
import { patchBusiness } from '../api/client'

const STATUSES = Object.keys(STATUS_LABELS) as Status[]

interface Props {
  businessId: number
  currentStatus: Status
  currentCallbackAt: string | null
  currentWebsiteUrl: string | null
  onUpdate: (fields: {
    status?: Status
    callback_at?: string | null
    website_built_url?: string | null
  }) => void
}

export default function StatusDropdown({
  businessId,
  currentStatus,
  currentCallbackAt,
  currentWebsiteUrl,
  onUpdate,
}: Props) {
  const [status, setStatus] = useState<Status>(currentStatus)
  const [callbackAt, setCallbackAt] = useState<Date | null>(
    currentCallbackAt ? new Date(currentCallbackAt) : null
  )
  const [websiteUrl, setWebsiteUrl] = useState(currentWebsiteUrl ?? '')
  const [saving, setSaving] = useState(false)

  const needsCallback = status === 'manager_not_in' || status === 'scheduled_callback'
  const needsWhatsApp = status === 'interested_whatsapp'

  async function save(overrides?: Partial<Parameters<typeof patchBusiness>[1]>) {
    setSaving(true)
    try {
      const patch: Parameters<typeof patchBusiness>[1] = {
        status,
        callback_at: needsCallback && callbackAt ? callbackAt.toISOString() : null,
        website_built_url: needsWhatsApp ? websiteUrl || null : null,
        ...overrides,
      }
      await patchBusiness(businessId, patch)
      onUpdate({
        status: patch.status as Status,
        callback_at: patch.callback_at,
        website_built_url: patch.website_built_url,
      })
    } finally {
      setSaving(false)
    }
  }

  function handleStatusChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value as Status
    setStatus(next)
    // If switching away from callback-needing statuses, clear the date
    const nextNeedsCallback = next === 'manager_not_in' || next === 'scheduled_callback'
    if (!nextNeedsCallback) setCallbackAt(null)
    // Auto-save status change immediately unless sub-fields are needed
    const nextNeedsWhatsApp = next === 'interested_whatsapp'
    if (!nextNeedsCallback && !nextNeedsWhatsApp) {
      save({ status: next, callback_at: null, website_built_url: null })
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <select
        value={status}
        onChange={handleStatusChange}
        disabled={saving}
        className="text-sm border border-gray-300 rounded px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-blue-400 min-w-[190px]"
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABELS[s]}
          </option>
        ))}
      </select>

      {needsWhatsApp && (
        <div className="flex gap-1">
          <input
            type="url"
            placeholder="Website URL you built"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            onBlur={() => save()}
            className="text-sm border border-gray-300 rounded px-2 py-1 flex-1 focus:outline-none focus:ring-1 focus:ring-green-400"
          />
        </div>
      )}

      {needsCallback && (
        <div className="flex gap-1 items-center">
          <DatePicker
            selected={callbackAt}
            onChange={(date) => {
              setCallbackAt(date)
              if (date) save({ callback_at: date.toISOString() })
            }}
            showTimeSelect
            timeFormat="HH:mm"
            timeIntervals={15}
            dateFormat="dd/MM/yyyy HH:mm"
            placeholderText="Pick callback time"
            className="text-sm border border-gray-300 rounded px-2 py-1 w-44 focus:outline-none focus:ring-1 focus:ring-purple-400"
            minDate={new Date()}
          />
        </div>
      )}

      {saving && <span className="text-xs text-gray-400">Saving…</span>}
    </div>
  )
}
