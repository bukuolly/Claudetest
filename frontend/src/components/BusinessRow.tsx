import { useState } from 'react'
import { type Business, STATUS_COLORS, type Status } from '../types'
import { patchBusiness, deleteBusiness } from '../api/client'
import StatusDropdown from './StatusDropdown'
import CallbackBadge from './CallbackBadge'

interface Props {
  business: Business
  onDelete: (id: number) => void
}

export default function BusinessRow({ business, onDelete }: Props) {
  const [b, setB] = useState<Business>(business)
  const [editingNotes, setEditingNotes] = useState(false)
  const [notes, setNotes] = useState(b.notes ?? '')
  const [confirmDelete, setConfirmDelete] = useState(false)

  function handleStatusUpdate(fields: {
    status?: Status
    callback_at?: string | null
    website_built_url?: string | null
  }) {
    setB((prev) => ({ ...prev, ...fields }))
  }

  async function saveNotes() {
    setEditingNotes(false)
    if (notes === (b.notes ?? '')) return
    const updated = await patchBusiness(b.id, { notes: notes || null })
    setB(updated)
  }

  async function handleDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true)
      setTimeout(() => setConfirmDelete(false), 3000)
      return
    }
    await deleteBusiness(b.id)
    onDelete(b.id)
  }

  const categoryLabel = b.category
    ? b.category.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    : '—'

  return (
    <tr className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
      {/* Name */}
      <td className="px-3 py-2.5">
        <div className="font-medium text-gray-900 text-sm">{b.name}</div>
        {b.address && (
          <div className="text-xs text-gray-500 mt-0.5 max-w-xs truncate">{b.address}</div>
        )}
      </td>

      {/* Category */}
      <td className="px-3 py-2.5 text-sm text-gray-600 whitespace-nowrap">{categoryLabel}</td>

      {/* Area */}
      <td className="px-3 py-2.5 text-sm text-gray-600 whitespace-nowrap">{b.area ?? '—'}</td>

      {/* Phone */}
      <td className="px-3 py-2.5">
        {b.phone ? (
          <a
            href={`tel:${b.phone}`}
            className="text-sm text-blue-600 hover:underline font-medium whitespace-nowrap"
          >
            {b.phone}
          </a>
        ) : (
          <span className="text-gray-400 text-sm">No phone</span>
        )}
      </td>

      {/* Status */}
      <td className="px-3 py-2.5">
        <StatusDropdown
          businessId={b.id}
          currentStatus={b.status}
          currentCallbackAt={b.callback_at}
          currentWebsiteUrl={b.website_built_url}
          onUpdate={handleStatusUpdate}
        />
        {b.website_built_url && (
          <a
            href={b.website_built_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-green-600 hover:underline mt-0.5 block truncate max-w-[190px]"
          >
            {b.website_built_url}
          </a>
        )}
      </td>

      {/* Callback */}
      <td className="px-3 py-2.5">
        <CallbackBadge callbackAt={b.callback_at} />
      </td>

      {/* Notes */}
      <td className="px-3 py-2.5 max-w-[200px]">
        {editingNotes ? (
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={saveNotes}
            autoFocus
            rows={2}
            className="text-sm border border-gray-300 rounded px-2 py-1 w-full resize-none focus:outline-none focus:ring-1 focus:ring-blue-400"
          />
        ) : (
          <button
            onClick={() => setEditingNotes(true)}
            className="text-left text-sm text-gray-600 hover:text-blue-600 w-full truncate"
            title={notes || 'Click to add notes'}
          >
            {notes || <span className="text-gray-300 italic">Add notes…</span>}
          </button>
        )}
      </td>

      {/* Delete */}
      <td className="px-3 py-2.5">
        <button
          onClick={handleDelete}
          className={`text-xs px-2 py-1 rounded transition-colors ${
            confirmDelete
              ? 'bg-red-500 text-white hover:bg-red-600'
              : 'text-gray-400 hover:text-red-500'
          }`}
          title={confirmDelete ? 'Click again to confirm' : 'Remove from list'}
        >
          {confirmDelete ? 'Confirm?' : '✕'}
        </button>
      </td>
    </tr>
  )
}
