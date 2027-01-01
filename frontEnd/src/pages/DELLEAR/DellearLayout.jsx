import React from 'react'
import { LayoutDashboard, Package, Settings, ShoppingBag } from 'lucide-react'
import DashboardLayout from '@/pages/admin/dashboard/DashboardLayout'

// Sidebar links - these match the routes nested under /dealer in App.jsx.
const DEALER_NAV = [
  {
    label: 'Overview',
    items: [{ to: '/dealer', label: 'Dashboard', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Catalogue & sales',
    items: [
      { to: '/dealer/products', label: 'My products', icon: Package },
      { to: '/dealer/orders', label: 'Orders', icon: ShoppingBag },
    ],
  },
  {
    label: 'Shop',
    items: [{ to: '/dealer/settings', label: 'Shop settings', icon: Settings }],
  },
]

// Same shell as the admin workspace: sidebar, mobile drawer, colours and light/dark mode.
const DellearLayout = () => <DashboardLayout navGroups={DEALER_NAV} label="Dealer" />

export default DellearLayout
