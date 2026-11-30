import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiFetch, ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { LoadDialog } from '../components/LoadDialog'
import type { Location, MapResponse } from '../types'

const COLUMNS = ['A', 'B', 'C', 'D', 'E']
const ROWS = [1, 2, 3, 4, 5]

function cellColor(loc?: Location) {
  if (!loc) return '#ddd'
  if (loc.is_transfer_point) return '#1976d2'
  if (loc.status === 'occupied') return '#c62828'
  return '#2e7d32'
}

export function MapPage() {
  const { token, hasRole } = useAuth()
  const [map, setMap] = useState<MapResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [selected, setSelected] = useState<Location | null>(null)
  const [loadOpen, setLoadOpen] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const data = await apiFetch<MapResponse>('/api/warehouse/map/', {}, token)
      setMap(data)
      setError(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load map')
    }
  }, [token])

  useEffect(() => {
    void refresh()
    const id = window.setInterval(() => void refresh(), 4000)
    return () => window.clearInterval(id)
  }, [refresh])

  const byCode = useMemo(() => {
    const dict: Record<string, Location> = {}
    map?.locations.forEach((loc) => {
      dict[loc.code] = loc
    })
    return dict
  }, [map])

  const freeLocations = useMemo(
    () =>
      (map?.locations || []).filter(
        (loc) => !loc.is_transfer_point && loc.status === 'free',
      ),
    [map],
  )

  async function handleUnload(code: string) {
    setMessage(null)
    try {
      const result = await apiFetch<{ detail: string }>(
        '/api/warehouse/unload/',
        {
          method: 'POST',
          body: JSON.stringify({ location: code }),
        },
        token,
      )
      setMessage(result.detail)
      setSelected(null)
      await refresh()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unload failed')
    }
  }

  return (
    <Stack spacing={2}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'stretch', sm: 'center' },
          gap: 1,
        }}
      >
        <Box>
          <Typography variant="h4">Warehouse map</Typography>
          <Typography color="text.secondary">
            Occupied {map?.summary.occupied ?? '—'} / Free {map?.summary.free ?? '—'}
          </Typography>
        </Box>
        {hasRole('technician', 'admin') && (
          <Button variant="contained" onClick={() => setLoadOpen(true)}>
            Load
          </Button>
        )}
      </Box>

      {error && <Alert severity="error">{error}</Alert>}
      {message && <Alert severity="success">{message}</Alert>}

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
        <Legend color="#2e7d32" label="Free storage" />
        <Legend color="#c62828" label="Occupied storage" />
        <Legend color="#1976d2" label="A1 transfer point" />
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'auto repeat(5, minmax(56px, 1fr))',
          gap: 1,
          maxWidth: 640,
        }}
      >
        <Box />
        {COLUMNS.map((col) => (
          <Typography key={col} align="center" sx={{ fontWeight: 700 }}>
            {col}
          </Typography>
        ))}
        {ROWS.flatMap((row) => [
          <Typography
            key={`r-${row}`}
            align="center"
            sx={{ fontWeight: 700, alignSelf: 'center' }}
          >
            {row}
          </Typography>,
          ...COLUMNS.map((col) => {
            const code = `${col}${row}`
            const loc = byCode[code]
            const statusText = loc?.is_transfer_point
              ? 'Transfer'
              : loc?.status === 'occupied'
                ? 'Occupied'
                : 'Free'
            return (
              <Button
                key={code}
                data-testid={`cell-${code}`}
                data-status={loc?.status || 'unknown'}
                onClick={() => loc && setSelected(loc)}
                sx={{
                  minHeight: 64,
                  bgcolor: cellColor(loc),
                  color: '#fff',
                  flexDirection: 'column',
                  '&:hover': { bgcolor: cellColor(loc), filter: 'brightness(0.92)' },
                }}
              >
                <Typography sx={{ fontWeight: 700 }}>{code}</Typography>
                <Typography variant="caption">{statusText}</Typography>
              </Button>
            )
          }),
        ])}
      </Box>

      <Dialog open={Boolean(selected)} onClose={() => setSelected(null)} fullWidth maxWidth="sm">
        <DialogTitle>Location {selected?.code}</DialogTitle>
        <DialogContent>
          {selected?.is_transfer_point && (
            <Typography>
              A1 is the transfer point. Pallets enter and leave here transiently;
              storage is on the other 24 cells.
            </Typography>
          )}
          {selected && !selected.is_transfer_point && selected.pallet && (
            <Stack spacing={1} sx={{ mt: 1 }}>
              <Typography>Status: Occupied</Typography>
              <Typography>Pallet number: {selected.pallet.pallet_number}</Typography>
              <Typography>Barcode: {selected.pallet.barcode}</Typography>
              <Typography>Product: {selected.pallet.product_name}</Typography>
              <Typography>Quantity: {selected.pallet.quantity}</Typography>
            </Stack>
          )}
          {selected && !selected.is_transfer_point && !selected.pallet && (
            <Typography>Status: Free — no pallet stored.</Typography>
          )}
        </DialogContent>
        <DialogActions>
          {selected &&
            !selected.is_transfer_point &&
            selected.pallet &&
            hasRole('technician', 'admin') && (
              <Button
                color="error"
                variant="contained"
                onClick={() => void handleUnload(selected.code)}
              >
                Unload
              </Button>
            )}
          <Button onClick={() => setSelected(null)}>Close</Button>
        </DialogActions>
      </Dialog>

      <LoadDialog
        open={loadOpen}
        freeLocations={freeLocations}
        onClose={() => setLoadOpen(false)}
        onSuccess={() => {
          setMessage('Pallet loaded successfully.')
          void refresh()
        }}
      />
    </Stack>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Box sx={{ width: 18, height: 18, bgcolor: color, borderRadius: 0.5 }} />
      <Typography variant="body2">{label}</Typography>
    </Box>
  )
}
