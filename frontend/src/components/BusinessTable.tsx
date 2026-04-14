import { type Business } from '../types'
import BusinessRow from './BusinessRow'

interface Props {
  businesses: Business[]
  loading: boolean
  onDelete: (id: number) => void
}

function SkeletonRow() {
  return (
    <tr className="border-b border-gray-100">
      {Array.from({ length: 8 }).map((_, i) => (
        <td key={i} className="px-3 py-3">
          <div className="h-4 bg-gray-200 rounded animate-pulse" />
        </td>
      ))}
    </tr>
  )
}

export default function BusinessTable({ businesses, loading, onDelete }: Props) {
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 shadow-sm">
      <table className="min-w-full text-left">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="px-3 py-2.5 text-xs font-semibold text-gray-600 uppercase tracking-wide">Business</th>
            <th className="px-3 py-2.5 text-xs font-semibold text-gray-600 uppercase tracking-wide">Category</th>
            <th className="px-3 py-2.5 text-xs font-semibold text-gray-600 uppercase tracking-wide">Area</th>
            <th className="px-3 py-2.5 text-xs font-semibold text-gray-600 uppercase tracking-wide">Phone</th>
            <th className="px-3 py-2.5 text-xs font-semibold text-gray-600 uppercase tracking-wide">Status</th>
            <th className="px-3 py-2.5 text-xs font-semibold text-gray-600 uppercase tracking-wide">Callback</th>
            <th className="px-3 py-2.5 text-xs font-semibold text-gray-600 uppercase tracking-wide">Notes</th>
            <th className="px-3 py-2.5 text-xs font-semibold text-gray-600 uppercase tracking-wide"></th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-50">
          {loading ? (
            Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)
          ) : businesses.length === 0 ? (
            <tr>
              <td colSpan={8} className="px-4 py-12 text-center text-gray-400">
                No businesses found. Adjust filters or run a scan to get started.
              </td>
            </tr>
          ) : (
            businesses.map((b) => (
              <BusinessRow key={b.id} business={b} onDelete={onDelete} />
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
