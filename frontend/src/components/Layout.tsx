import { NavLink, Outlet } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { fetchScanStatus } from '../api/client'

export default function Layout() {
  const [scanning, setScanning] = useState(false)

  useEffect(() => {
    async function check() {
      try {
        const job = await fetchScanStatus()
        setScanning(job?.status === 'running')
      } catch {
        // ignore
      }
    }
    check()
    const interval = setInterval(check, 5000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Sidebar */}
      <aside className="w-56 bg-white border-r border-gray-200 flex flex-col shadow-sm flex-shrink-0">
        <div className="px-5 py-5 border-b border-gray-100">
          <div className="font-bold text-gray-800 text-base leading-tight">Swansea</div>
          <div className="text-xs text-gray-500">Business Lead Manager</div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-100'
              }`
            }
          >
            <span>📋</span> CRM Dashboard
          </NavLink>
          <NavLink
            to="/scanner"
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-100'
              }`
            }
          >
            <span>🔍</span> Scanner
            {scanning && (
              <span className="ml-auto w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
            )}
          </NavLink>
        </nav>

        <div className="px-4 py-3 border-t border-gray-100 text-xs text-gray-400">
          Businesses without websites only
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
