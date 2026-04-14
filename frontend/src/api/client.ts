import axios from 'axios'
import type {
  Business,
  BusinessFilters,
  BusinessListResponse,
  BusinessPatch,
  ScanJob,
  Stats,
  Status,
} from '../types'

const http = axios.create({ baseURL: '/api' })

// ── Businesses ────────────────────────────────────────────────────────────────

export async function fetchBusinesses(filters: Partial<BusinessFilters>): Promise<BusinessListResponse> {
  const params: Record<string, unknown> = {}
  if (filters.status?.length) params.status = filters.status
  if (filters.category) params.category = filters.category
  if (filters.area) params.area = filters.area
  if (filters.sort) params.sort = filters.sort
  if (filters.search) params.search = filters.search
  if (filters.page) params.page = filters.page

  const res = await http.get<BusinessListResponse>('/businesses', { params })
  return res.data
}

export async function patchBusiness(id: number, patch: BusinessPatch): Promise<Business> {
  const res = await http.patch<Business>(`/businesses/${id}`, patch)
  return res.data
}

export async function deleteBusiness(id: number): Promise<void> {
  await http.delete(`/businesses/${id}`)
}

// ── Scanner ───────────────────────────────────────────────────────────────────

export async function startScan(): Promise<{ job_id: number; message: string }> {
  const res = await http.post('/scanner/start')
  return res.data
}

export async function fetchScanStatus(): Promise<ScanJob | null> {
  const res = await http.get<ScanJob | null>('/scanner/status')
  return res.data
}

export async function fetchScanJobs(): Promise<ScanJob[]> {
  const res = await http.get<ScanJob[]>('/scanner/jobs')
  return res.data
}

// ── Meta ──────────────────────────────────────────────────────────────────────

export async function fetchCategories(): Promise<string[]> {
  const res = await http.get<string[]>('/meta/categories')
  return res.data
}

export async function fetchAreas(): Promise<string[]> {
  const res = await http.get<string[]>('/meta/areas')
  return res.data
}

export async function fetchStats(): Promise<Stats> {
  const res = await http.get<Stats>('/meta/stats')
  return res.data
}

export async function fetchStatusLabels(): Promise<Record<Status, string>> {
  const res = await http.get<Record<Status, string>>('/meta/status-labels')
  return res.data
}
