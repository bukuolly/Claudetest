import { useCallback, useEffect, useState } from 'react'
import { fetchBusinesses, fetchCategories, fetchAreas, fetchStats } from '../api/client'
import type { Business, BusinessFilters, Stats } from '../types'
import { STATUS_LABELS } from '../types'
import FilterBar from '../components/FilterBar'
import BusinessTable from '../components/BusinessTable'

const DEFAULT_FILTERS: BusinessFilters = {
  status: [],
  category: '',
  area: '',
  sort: 'created_at_desc',
  search: '',
  page: 1,
}

const PAGE_SIZE = 50

export default function Dashboard() {
  const [filters, setFilters] = useState<BusinessFilters>(DEFAULT_FILTERS)
  const [businesses, setBusinesses] = useState<Business[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [categories, setCategories] = useState<string[]>([])
  const [areas, setAreas] = useState<string[]>([])
  const [stats, setStats] = useState<Stats | null>(null)

  const loadMeta = useCallback(async () => {
    const [cats, areasData, statsData] = await Promise.all([
      fetchCategories(),
      fetchAreas(),
      fetchStats(),
    ])
    setCategories(cats)
    setAreas(areasData)
    setStats(statsData)
  }, [])

  const loadBusinesses = useCallback(async (f: BusinessFilters) => {
    setLoading(true)
    try {
      const res = await fetchBusinesses({ ...f, page_size: PAGE_SIZE } as BusinessFilters & { page_size: number })
      setBusinesses(res.items)
      setTotal(res.total)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadMeta()
  }, [loadMeta])

  useEffect(() => {
    loadBusinesses(filters)
  }, [filters, loadBusinesses])

  function handleDelete(id: number) {
    setBusinesses((prev) => prev.filter((b) => b.id !== id))
    setTotal((t) => t - 1)
    loadMeta()
  }

  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">CRM Dashboard</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Swansea businesses without websites — track your sales outreach
        </p>
      </div>

      {/* Stats summary */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-white rounded-lg border border-gray-200 p-3 text-center shadow-sm">
            <div className="text-2xl font-bold text-gray-800">{stats.total}</div>
            <div className="text-xs text-gray-500 mt-0.5">Total Leads</div>
          </div>
          {Object.entries(stats.by_status).map(([key, val]) => (
            <div key={key} className="bg-white rounded-lg border border-gray-200 p-3 text-center shadow-sm">
              <div className="text-2xl font-bold text-gray-700">{val.count}</div>
              <div className="text-xs text-gray-500 mt-0.5 leading-tight">{val.label}</div>
            </div>
          ))}
        </div>
      )}

      <FilterBar
        filters={filters}
        categories={categories}
        areas={areas}
        onChange={setFilters}
      />

      {/* Results info */}
      <div className="flex items-center justify-between text-sm text-gray-500">
        <span>
          {loading ? 'Loading…' : `${total.toLocaleString()} result${total !== 1 ? 's' : ''}`}
          {filters.status.length > 0 || filters.category || filters.area || filters.search
            ? ' (filtered)'
            : ''}
        </span>
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
              disabled={filters.page <= 1}
              className="px-3 py-1 border border-gray-300 rounded text-sm disabled:opacity-40 hover:bg-gray-50"
            >
              ← Prev
            </button>
            <span>
              Page {filters.page} of {totalPages}
            </span>
            <button
              onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
              disabled={filters.page >= totalPages}
              className="px-3 py-1 border border-gray-300 rounded text-sm disabled:opacity-40 hover:bg-gray-50"
            >
              Next →
            </button>
          </div>
        )}
      </div>

      <BusinessTable
        businesses={businesses}
        loading={loading}
        onDelete={handleDelete}
      />
    </div>
  )
}
