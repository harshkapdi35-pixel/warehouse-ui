import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { useEffect, useState, type FormEvent } from 'react'
import { apiFetch, ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import type { Role, User } from '../types'

export function UsersPage() {
  const { token } = useAuth()
  const [users, setUsers] = useState<User[]>([])
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('technician')
  const [email, setEmail] = useState('')

  async function refresh() {
    try {
      const data = await apiFetch<User[]>('/api/users/', {}, token)
      setUsers(data)
      setError(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load users')
    }
  }

  useEffect(() => {
    void refresh()
  }, [token])

  function openCreate() {
    setEditing(null)
    setUsername('')
    setPassword('')
    setRole('technician')
    setEmail('')
    setOpen(true)
  }

  function openEdit(user: User) {
    setEditing(user)
    setUsername(user.username)
    setPassword('')
    setRole(user.role)
    setEmail(user.email || '')
    setOpen(true)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setMessage(null)
    try {
      if (editing) {
        const body: Record<string, string> = { role, email }
        if (password) body.password = password
        await apiFetch(`/api/users/${editing.id}/`, {
          method: 'PATCH',
          body: JSON.stringify(body),
        }, token)
        setMessage(`Updated user ${editing.username}`)
      } else {
        await apiFetch('/api/users/', {
          method: 'POST',
          body: JSON.stringify({ username, password, role, email }),
        }, token)
        setMessage(`Created user ${username}`)
      }
      setOpen(false)
      await refresh()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Save failed')
    }
  }

  async function deactivate(user: User) {
    try {
      await apiFetch(`/api/users/${user.id}/`, { method: 'DELETE' }, token)
      setMessage(`Deactivated ${user.username}`)
      await refresh()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Deactivate failed')
    }
  }

  return (
    <Stack spacing={2}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
        <Typography variant="h4">User administration</Typography>
        <Button variant="contained" onClick={openCreate}>
          Create user
        </Button>
      </Box>
      {error && <Alert severity="error">{error}</Alert>}
      {message && <Alert severity="success">{message}</Alert>}
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Username</TableCell>
            <TableCell>Role</TableCell>
            <TableCell>Email</TableCell>
            <TableCell>Active</TableCell>
            <TableCell>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id}>
              <TableCell>{user.username}</TableCell>
              <TableCell>{user.role}</TableCell>
              <TableCell>{user.email}</TableCell>
              <TableCell>{user.is_active ? 'yes' : 'no'}</TableCell>
              <TableCell>
                <Button size="small" onClick={() => openEdit(user)}>
                  Edit
                </Button>
                <Button size="small" color="error" onClick={() => void deactivate(user)}>
                  Remove access
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <form onSubmit={handleSubmit}>
          <DialogTitle>{editing ? 'Edit user' : 'Create user'}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              {!editing && (
                <TextField
                  label="Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  fullWidth
                />
              )}
              <TextField
                label={editing ? 'New password (optional)' : 'Password'}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required={!editing}
                fullWidth
              />
              <TextField
                select
                label="Role"
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
                fullWidth
              >
                <MenuItem value="admin">Admin</MenuItem>
                <MenuItem value="auditor">Auditor</MenuItem>
                <MenuItem value="technician">Technician</MenuItem>
              </TextField>
              <TextField
                label="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                fullWidth
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">
              Save
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Stack>
  )
}
