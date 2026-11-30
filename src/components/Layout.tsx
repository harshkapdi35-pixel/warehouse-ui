import {
  AppBar,
  Box,
  Button,
  Container,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import { useState } from 'react'
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export function Layout() {
  const { user, logout, hasRole } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))
  const [open, setOpen] = useState(false)

  const links = [
    { to: '/', label: 'Warehouse Map' },
    { to: '/shuttle', label: 'Shuttle' },
    ...(hasRole('auditor', 'admin')
      ? [{ to: '/dashboard', label: 'Auditor Dashboard' }]
      : []),
    ...(hasRole('admin') ? [{ to: '/users', label: 'Users' }] : []),
  ]

  const nav = (
    <List>
      {links.map((link) => (
        <ListItemButton
          key={link.to}
          component={RouterLink}
          to={link.to}
          selected={location.pathname === link.to}
          onClick={() => setOpen(false)}
        >
          <ListItemText primary={link.label} />
        </ListItemButton>
      ))}
    </List>
  )

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f4f6f8' }}>
      <AppBar position="sticky" color="primary">
        <Toolbar sx={{ gap: 1 }}>
          {isMobile && (
            <IconButton color="inherit" edge="start" onClick={() => setOpen(true)}>
              <MenuIcon />
            </IconButton>
          )}
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Warehouse WMS
          </Typography>
          {!isMobile &&
            links.map((link) => (
              <Button
                key={link.to}
                color="inherit"
                component={RouterLink}
                to={link.to}
                sx={{
                  fontWeight: location.pathname === link.to ? 700 : 400,
                  textDecoration: location.pathname === link.to ? 'underline' : 'none',
                }}
              >
                {link.label}
              </Button>
            ))}
          <Typography variant="body2" sx={{ mx: 1 }}>
            {user?.username} ({user?.role})
          </Typography>
          <Button
            color="inherit"
            onClick={() => {
              logout()
              navigate('/login')
            }}
          >
            Logout
          </Button>
        </Toolbar>
      </AppBar>
      <Drawer open={open} onClose={() => setOpen(false)}>
        <Box sx={{ width: 240 }}>{nav}</Box>
      </Drawer>
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Outlet />
      </Container>
    </Box>
  )
}
