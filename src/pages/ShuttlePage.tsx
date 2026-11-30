import { Alert, Card, CardContent, Stack, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { apiFetch, ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import type { Shuttle } from '../types'

export function ShuttlePage() {
  const { token } = useAuth()
  const [shuttle, setShuttle] = useState<Shuttle | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const data = await apiFetch<Shuttle>('/api/shuttle/', {}, token)
        if (!cancelled) {
          setShuttle(data)
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Failed to load shuttle')
        }
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [token])

  return (
    <Stack spacing={2}>
      <Typography variant="h4">Shuttle status</Typography>
      {error && <Alert severity="error">{error}</Alert>}
      {shuttle && (
        <Card>
          <CardContent>
            <Typography>Identifier: {shuttle.identifier}</Typography>
            <Typography>Status: {shuttle.status}</Typography>
            <Typography>Battery: {shuttle.battery_percent}%</Typography>
          </CardContent>
        </Card>
      )}
    </Stack>
  )
}
