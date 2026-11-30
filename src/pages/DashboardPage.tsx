import { Alert, Box, Card, CardContent, Stack, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { apiFetch, ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import type { DashboardResponse } from '../types'

export function DashboardPage() {
  const { token } = useAuth()
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const result = await apiFetch<DashboardResponse>('/api/dashboard/', {}, token)
        if (!cancelled) {
          setData(result)
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Failed to load dashboard')
        }
      }
    }
    void load()
    const id = window.setInterval(() => void load(), 4000)
    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [token])

  return (
    <Stack spacing={2}>
      <Typography variant="h4">Auditor dashboard</Typography>
      {error && <Alert severity="error">{error}</Alert>}
      {data && (
        <>
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
            <StatCard title="Occupied" value={data.current.occupied} />
            <StatCard title="Free" value={data.current.free} />
            <StatCard title="Capacity" value={data.current.capacity} />
          </Box>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Occupancy over the past 7 days
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {data.history_definition}
              </Typography>
              <BoxChart history={data.history} />
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Current pallets
              </Typography>
              {data.pallets.length === 0 && (
                <Typography color="text.secondary">No pallets in storage.</Typography>
              )}
              {data.pallets.map((item) => (
                <Typography key={item.location}>
                  {item.location}: {item.pallet.pallet_number} — {item.pallet.product_name}{' '}
                  (qty {item.pallet.quantity})
                </Typography>
              ))}
            </CardContent>
          </Card>
        </>
      )}
    </Stack>
  )
}

function StatCard({ title, value }: { title: string; value: number }) {
  return (
    <Card sx={{ flex: 1 }}>
      <CardContent>
        <Typography color="text.secondary">{title}</Typography>
        <Typography variant="h4">{value}</Typography>
      </CardContent>
    </Card>
  )
}

function BoxChart({
  history,
}: {
  history: DashboardResponse['history']
}) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={history}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" />
        <YAxis allowDecimals={false} />
        <Tooltip />
        <Legend />
        <Line type="monotone" dataKey="occupied_count" name="Occupied" stroke="#c62828" />
        <Line type="monotone" dataKey="free_count" name="Free" stroke="#2e7d32" />
      </LineChart>
    </ResponsiveContainer>
  )
}
