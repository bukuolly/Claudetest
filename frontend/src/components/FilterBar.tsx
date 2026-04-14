import { useEffect, useRef, useState } from 'react'
import { STATUS_LABELS, type BusinessFilters, type Status } from '../types'

const STATUSES = Object.keys(STATUS_LABELS) as Status[]

const SORT_OPTIONS = [
  { value: 'created_at_desc', label: 'Newest first' },
  { value: 'created_at_asc', label: 'Oldest first' },
  { value: 'name_asc', label: 'Name A–Z' },
  { value: 'callback_at_asc', label: 'Callback (soonest)' },
  { value: 'callback_at_desc', label: 'Callback (latest)' },
]

interface Props {
  filters: BusinessFilters
  categories: string[]
  areas: string[]
  onChange: (filters: BusinessFilters) => void
}

export default function FilterBar({ filters, categories, areas, onChange }: Props) {
  const [search, setSearch] = useState(filters.search)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      if (search !== filters.search) {
        onChange({ ...filters, search, page: 1 })
      }
    }, 400)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [search])

  function toggleStatus(s: Status) {
    const next = filters.status.includes(s)
      ? filters.status.filter((x) => x !== s)
      : [...filters.status, s]
    onChange({ ...filters, status: next, page: 1 })
  }

  function clearFilters() {
    setSearch('')
    onChange({ status: [], category: '', area: '', sort: 'created_at_desc', search: '', page: 1 })
  }

  const hasFilters =
    filters.status.length > 0 ||
    filters.category ||
    filters.area ||
    filters.search ||
    filters.sort !== 'created_at_desc'

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm space-y-3">
      {/* Row 1: search + sort */}
      <div className="flex flex-wrap gap-3 items-center">
        <input
          type="text"
          placeholder="Search name, address, phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="text-sm border border-gray-300 rounded px-3 py-1.5 flex-1 min-w-[200px] focus:outline-none focus:ring-1 focus:ring-blue-400"
        />
        <select
          value={filters.sort}
          onChange={(e) => onChange({ ...filters, sort: e.target.value, page: 1 })}
          className="text-sm border border-gray-300 rounded px-3 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-blue-400"
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <select
          value={filters.category}
          onChange={(e) => onChange({ ...filters, category: e.target.value, page: 1 })}
          className="text-sm border border-gray-300 rounded px-3 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-blue-400"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase())}
            </option>
          ))}
        </select>
        <select
          value={filters.area}
          onChange={(e) => onChange({ ...filters, area: e.target.value, page: 1 })}
          className="text-sm border border-gray-300 rounded px-3 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-blue-400"
        >
          <option value="">All areas</option>
          {areas.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        {hasFilters && (
          <button
            onClick={clearFilters}
            className="text-sm text-gray-500 hover:text-red-500 underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Row 2: status chips */}
      <div className="flex flex-wrap gap-2">
        {STATUSES.map((s) => {
          const active = filters.status.includes(s)
          return (
            <button
              key={s}
              onClick={() => toggleStatus(s)}
              className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                active
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'
              }`}
            >
              {STATUS_LABELS[s]}
            </button>
          )
        })}
      </div>
    </div>
  )
}
