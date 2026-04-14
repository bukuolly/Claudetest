import ScannerPanel from '../components/ScannerPanel'

export default function Scanner() {
  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Business Scanner</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Find every business in Swansea that doesn't have a website
        </p>
      </div>
      <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-800">
        <strong>Before scanning:</strong> Make sure your{' '}
        <code className="font-mono bg-amber-100 px-1 rounded">.env</code> file contains a valid{' '}
        <code className="font-mono bg-amber-100 px-1 rounded">GOOGLE_PLACES_API_KEY</code>.
        A full scan makes thousands of API calls — check your Google Cloud billing limits first.
      </div>
      <ScannerPanel />
    </div>
  )
}
