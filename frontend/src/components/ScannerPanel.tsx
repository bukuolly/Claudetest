import { useEffect, useState } from 'react'
import { startScan, fetchScanStatus, fetchScanJobs } from '../api/client'
import type { ScanJob } from '../types'

export default function ScannerPanel() {
  const [currentJob, setCurrentJob] = useState<ScanJob | null>(null)
  const [jobs, setJobs] = useState<ScanJob[]>([])
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function loadStatus() {
    const [status, history] = await Promise.all([fetchScanStatus(), fetchScanJobs()])
    setCurrentJob(status)
    setJobs(history)
  }

  useEffect(() => {
    loadStatus()
  }, [])

  // Poll every 3s while a scan is running
  useEffect(() => {
    if (currentJob?.status !== 'running') return
    const interval = setInterval(loadStatus, 3000)
    return () => clearInterval(interval)
  }, [currentJob?.status])

  async function handleStart() {
    setError(null)
    setStarting(true)
    try {
      await startScan()
      await loadStatus()
    } catch (e: unknown) {
      const msg =
        (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        'Failed to start scan'
      setError(msg)
    } finally {
      setStarting(false)
    }
  }

  const isRunning = currentJob?.status === 'running'

  function formatDate(iso: string | null) {
    if (!iso) return '—'
    return new Date(iso).toLocaleString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    })
  }

  return (
    <div className="space-y-6">
      {/* Start scan card */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-1">Scan Swansea Businesses</h2>
        <p className="text-sm text-gray-500 mb-4">
          Searches Google Places across 20 Swansea sub-areas and 25 business categories. Only
          businesses <strong>without</strong> a website will be added to your CRM.
        </p>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="flex items-center gap-4">
          <button
            onClick={handleStart}
            disabled={isRunning || starting}
            className="px-5 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isRunning ? 'Scan Running…' : starting ? 'Starting…' : 'Start New Scan'}
          </button>
          {isRunning && (
            <div className="flex items-center gap-2 text-sm text-blue-600">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              Scanning…
            </div>
          )}
        </div>
      </div>

      {/* Current job progress */}
      {currentJob && (
        <div className={`bg-white rounded-lg border shadow-sm p-5 ${
          currentJob.status === 'failed' ? 'border-red-200' :
          currentJob.status === 'running' ? 'border-blue-200' :
          'border-green-200'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-800">
              Latest Scan #{currentJob.id}
            </h3>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
              currentJob.status === 'running' ? 'bg-blue-100 text-blue-700' :
              currentJob.status === 'completed' ? 'bg-green-100 text-green-700' :
              'bg-red-100 text-red-700'
            }`}>
              {currentJob.status.charAt(0).toUpperCase() + currentJob.status.slice(1)}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-4 text-center mb-3">
            <div>
              <div className="text-2xl font-bold text-gray-800">{currentJob.total_found}</div>
              <div className="text-xs text-gray-500">Businesses found</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-600">{currentJob.new_added}</div>
              <div className="text-xs text-gray-500">New leads added</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-400">{currentJob.duplicates_skipped}</div>
              <div className="text-xs text-gray-500">Already known</div>
            </div>
          </div>

          <div className="text-xs text-gray-400">
            Started: {formatDate(currentJob.started_at)}
            {currentJob.finished_at && ` · Finished: ${formatDate(currentJob.finished_at)}`}
          </div>

          {currentJob.error_message && (
            <div className="mt-2 text-xs text-red-600 bg-red-50 rounded p-2">
              {currentJob.error_message}
            </div>
          )}
        </div>
      )}

      {/* Job history */}
      {jobs.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100">
            <h3 className="font-semibold text-gray-700 text-sm">Scan History</h3>
          </div>
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">#</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Started</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500 uppercase">Found</th>
                <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500 uppercase">Added</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {jobs.map((j) => (
                <tr key={j.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2 text-gray-500">{j.id}</td>
                  <td className="px-4 py-2 text-gray-600">{formatDate(j.started_at)}</td>
                  <td className="px-4 py-2">
                    <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                      j.status === 'running' ? 'bg-blue-100 text-blue-700' :
                      j.status === 'completed' ? 'bg-green-100 text-green-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {j.status}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right text-gray-600">{j.total_found}</td>
                  <td className="px-4 py-2 text-right text-green-600 font-medium">{j.new_added}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
