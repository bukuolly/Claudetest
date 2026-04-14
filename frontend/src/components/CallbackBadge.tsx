import { formatDistanceToNow, isPast, isWithinInterval, addHours, parseISO } from 'date-fns'

interface Props {
  callbackAt: string | null
}

export default function CallbackBadge({ callbackAt }: Props) {
  if (!callbackAt) {
    return <span className="text-gray-400 text-xs">—</span>
  }

  let date: Date
  try {
    date = parseISO(callbackAt)
  } catch {
    return <span className="text-gray-400 text-xs">Invalid date</span>
  }

  const now = new Date()
  const overdue = isPast(date)
  const soonWindow = isWithinInterval(date, { start: now, end: addHours(now, 24) })

  let colorClass = 'bg-green-100 text-green-800'
  if (overdue) colorClass = 'bg-red-100 text-red-800'
  else if (soonWindow) colorClass = 'bg-amber-100 text-amber-800'

  const label = overdue
    ? `Overdue – ${formatDistanceToNow(date, { addSuffix: true })}`
    : formatDistanceToNow(date, { addSuffix: true })

  const fullDate = date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${colorClass}`}
      title={fullDate}
    >
      {label}
    </span>
  )
}
