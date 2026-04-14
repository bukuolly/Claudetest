export type Status =
  | 'new'
  | 'not_interested'
  | 'interested_callback'
  | 'interested_whatsapp'
  | 'manager_not_in'
  | 'scheduled_callback'

export const STATUS_LABELS: Record<Status, string> = {
  new: 'New / Not Contacted',
  not_interested: 'Not Interested',
  interested_callback: 'Interested – Call Back',
  interested_whatsapp: 'Interested – Send WhatsApp',
  manager_not_in: 'Call Back – Manager Not In',
  scheduled_callback: 'Scheduled Callback',
}

export const STATUS_COLORS: Record<Status, string> = {
  new: 'bg-gray-100 text-gray-700',
  not_interested: 'bg-red-100 text-red-700',
  interested_callback: 'bg-blue-100 text-blue-700',
  interested_whatsapp: 'bg-green-100 text-green-700',
  manager_not_in: 'bg-yellow-100 text-yellow-700',
  scheduled_callback: 'bg-purple-100 text-purple-700',
}

export interface Business {
  id: number
  place_id: string
  name: string
  phone: string | null
  address: string | null
  category: string | null
  latitude: number | null
  longitude: number | null
  area: string | null
  status: Status
  website_built_url: string | null
  callback_at: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface BusinessListResponse {
  items: Business[]
  total: number
  page: number
  page_size: number
}

export interface BusinessPatch {
  status?: Status
  website_built_url?: string | null
  callback_at?: string | null
  notes?: string | null
}

export interface ScanJob {
  id: number
  started_at: string
  finished_at: string | null
  status: 'running' | 'completed' | 'failed'
  total_found: number
  new_added: number
  duplicates_skipped: number
  error_message: string | null
}

export interface Stats {
  total: number
  by_status: Record<string, { label: string; count: number }>
}

export interface BusinessFilters {
  status: Status[]
  category: string
  area: string
  sort: string
  search: string
  page: number
}
