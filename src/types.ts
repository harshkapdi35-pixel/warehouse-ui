export type Role = 'admin' | 'auditor' | 'technician'

export interface User {
  id: number
  username: string
  email: string
  role: Role
  first_name?: string
  last_name?: string
  is_active?: boolean
}

export interface Pallet {
  id: number
  pallet_number: string
  barcode: string
  product_name: string
  quantity: number
}

export interface Location {
  id: number
  code: string
  column: string
  row: number
  is_transfer_point: boolean
  status: 'free' | 'occupied' | 'transfer'
  pallet: Pallet | null
}

export interface MapResponse {
  locations: Location[]
  summary: {
    storage_capacity: number
    occupied: number
    free: number
  }
}

export interface Shuttle {
  id: number
  identifier: string
  status: string
  battery_percent: number
}

export interface DashboardResponse {
  current: { occupied: number; free: number; capacity: number }
  history: { date: string; occupied_count: number; free_count: number }[]
  history_definition: string
  pallets: { location: string; pallet: Omit<Pallet, 'id'> }[]
}
