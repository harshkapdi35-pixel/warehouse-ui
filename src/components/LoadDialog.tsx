import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material'
import { useState, type FormEvent } from 'react'
import { apiFetch, ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import type { Location } from '../types'

interface Props {
  open: boolean
  freeLocations: Location[]
  onClose: () => void
  onSuccess: () => void
}

export function LoadDialog({ open, freeLocations, onClose, onSuccess }: Props) {
  const { token } = useAuth()
  const [palletNumber, setPalletNumber] = useState('')
  const [barcode, setBarcode] = useState('')
  const [productName, setProductName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [destination, setDestination] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await apiFetch(
        '/api/warehouse/load/',
        {
          method: 'POST',
          body: JSON.stringify({
            pallet_number: palletNumber,
            barcode,
            product_name: productName,
            quantity: Number(quantity),
            destination,
          }),
        },
        token,
      )
      setPalletNumber('')
      setBarcode('')
      setProductName('')
      setQuantity('1')
      setDestination('')
      onSuccess()
      onClose()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Load failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit}>
        <DialogTitle>Load pallet</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Pallet number"
              value={palletNumber}
              onChange={(e) => setPalletNumber(e.target.value)}
              required
              fullWidth
            />
            <TextField
              label="Barcode"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              required
              fullWidth
            />
            <TextField
              label="Item / product name"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              required
              fullWidth
            />
            <TextField
              label="Quantity"
              type="number"
              slotProps={{ htmlInput: { min: 1 } }}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
              fullWidth
            />
            <TextField
              select
              label="Destination storage location"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              required
              fullWidth
            >
              {freeLocations.map((loc) => (
                <MenuItem key={loc.code} value={loc.code}>
                  {loc.code}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={submitting}>
            {submitting ? 'Loading…' : 'Submit load'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
