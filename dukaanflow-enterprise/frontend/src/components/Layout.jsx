import { Outlet, NavLink, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { 
  LayoutDashboard, 
  FileText, 
  ClipboardList, 
  ArrowRightLeft, 
  CheckCircle, 
  BarChart3, 
  Users, 
  Package, 
  Settings, 
  LogOut,
  Menu,
  X,
  Bell,
  Mic,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import api from '../services/api'

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'manager', 'supervisor', 'employee'] },
  { name: 'Reports', href: '/reports', icon: FileText, roles: ['admin', 'manager', 'supervisor', 'employee'] },
  { name: 'Tasks', href: '/tasks', icon: ClipboardList, roles: ['admin', 'manager', 'supervisor', 'employee'] },
  { name: 'Handovers', href: '/handovers', icon: ArrowRightLeft, roles: ['admin', 'manager', 'supervisor', 'employee'] },
  { name: 'Approvals', href: '/approvals', icon: CheckCircle, roles: ['admin', 'manager', 'supervisor'] },
  { name: 'Analytics', href: '/analytics', icon: BarChart3, roles: ['admin', 'manager', 'supervisor'] },
  { name: 'Users', href: '/users', icon: Users, roles: ['admin', 'manager'] },
  { name: 'Products', href: '/products', icon: Package, roles: ['admin', 'manager', 'supervisor'] },
  { name: 'Settings', href: '/settings', icon: Settings, roles: ['admin', 'manager', 'supervisor', 'employee'] },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [notificationsOpen, setNotificationsOpen] = useState(false)

  useEffect(() => {
    if (!user) return undefined
    let active = true
    const loadNotifications = async () => {
      try {
        const response = await api.get('/notifications?limit=12')
        if (active) setNotifications(response.data)
      } catch {
        // The app remains usable if notification loading is temporarily unavailable.
      }
    }
    loadNotifications()
    const interval = window.setInterval(loadNotifications, 60000)
    return () => { active = false; window.clearInterval(interval) }
  }, [user?.id])

  const filteredNav = navigation.filter(item => item.roles.includes(user?.role?.role_name))

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const markNotificationRead = async notificationId => {
    try {
      const response = await api.patch(`/notifications/${notificationId}/read`)
      setNotifications(current => current.map(item => item.id === notificationId ? response.data : item))
    } catch {
      // Keep the dropdown open so the user can retry after a connection issue.
    }
  }

  const notificationHref = notification => notification.entity_type === 'urgent_report'
    ? `/reports/${notification.entity_id}`
    : `/tasks/${notification.entity_id}`
  const unreadCount = notifications.filter(item => !item.read_at).length

  return (
    <div className="min-h-screen bg-secondary-50">
      {/* Mobile sidebar backdrop */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-secondary-200 transform transition-transform duration-300 lg:translate-x-0 ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between h-16 px-4 border-b border-secondary-200">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                <Mic className="w-5 h-5 text-white" />
              </div>
              <span className="font-semibold text-secondary-900">DukaanFlow</span>
            </div>
            <button
              className="lg:hidden p-2 rounded-lg hover:bg-secondary-100"
              onClick={() => setMobileMenuOpen(false)}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {filteredNav.map((item) => (
              <NavLink
                key={item.name}
                to={item.href}
                className={({ isActive }) => 
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-secondary-600 hover:bg-secondary-50 hover:text-secondary-900'
                  }`
                }
                onClick={() => setMobileMenuOpen(false)}
              >
                <item.icon className="w-5 h-5" />
                {item.name}
              </NavLink>
            ))}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t border-secondary-200">
            <div className="flex items-center gap-3 px-3 py-2">
              <div className="w-8 h-8 bg-secondary-100 rounded-full flex items-center justify-center">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-secondary-900 truncate">{user?.name}</p>
                <p className="text-xs text-secondary-500 capitalize">{user?.role?.role_name}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full mt-3 flex items-center gap-3 px-3 py-2 text-sm font-medium text-secondary-600 hover:text-secondary-900 hover:bg-secondary-50 rounded-lg transition-colors"
            >
              <LogOut className="w-5 h-5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-secondary-200">
          <div className="flex items-center justify-between h-16 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-4">
              <button
                className="lg:hidden p-2 rounded-lg hover:bg-secondary-100"
                onClick={() => setMobileMenuOpen(true)}
              >
                <Menu className="w-6 h-6" />
              </button>
              <h1 className="text-lg font-semibold text-secondary-900 hidden sm:block">
                {filteredNav.find(item => item.href === window.location.pathname)?.name || 'Dashboard'}
              </h1>
            </div>

            <div className="flex items-center gap-4">
              {/* Voice dictation button */}
              <button
                className="relative p-2 rounded-lg bg-primary-50 text-primary-700 hover:bg-primary-100 transition-colors"
                title="Voice Dictation (Wispr Flow)"
              >
                <Mic className="w-5 h-5" />
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full" />
              </button>

              {/* Notifications */}
              <div className="relative">
                <button aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`} aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(open => !open)} className="relative rounded-lg p-2 transition-colors hover:bg-secondary-100">
                  <Bell className="h-5 w-5 text-secondary-600" />
                  {unreadCount > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{unreadCount > 9 ? '9+' : unreadCount}</span>}
                </button>
                {notificationsOpen && <section className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-xl border border-secondary-200 bg-white shadow-xl sm:w-96">
                  <div className="flex items-center justify-between border-b border-secondary-200 px-4 py-3"><div><h2 className="font-semibold text-secondary-900">Notifications</h2><p className="text-xs text-secondary-500">Urgent reports and task updates</p></div><button onClick={() => setNotificationsOpen(false)} className="text-xs font-medium text-primary-700">Close</button></div>
                  <div className="max-h-96 overflow-y-auto">
                    {notifications.length ? notifications.map(notification => <Link key={notification.id} to={notificationHref(notification)} onClick={() => { if (!notification.read_at) markNotificationRead(notification.id); setNotificationsOpen(false) }} className={`block border-b border-secondary-100 px-4 py-3 hover:bg-secondary-50 ${notification.read_at ? '' : 'bg-primary-50/60'}`}>
                      <div className="flex items-start gap-3"><span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.read_at ? 'bg-secondary-300' : 'bg-primary-600'}`} /><div className="min-w-0"><p className="text-sm font-semibold text-secondary-900">{notification.title}</p><p className="mt-1 line-clamp-2 text-sm text-secondary-600">{notification.message}</p><p className="mt-1 text-xs text-secondary-400">{new Date(notification.created_at).toLocaleString()}</p></div></div>
                    </Link>) : <div className="px-4 py-10 text-center"><Bell className="mx-auto mb-2 h-8 w-8 text-secondary-300" /><p className="text-sm font-medium text-secondary-800">You're all caught up</p><p className="mt-1 text-xs text-secondary-500">New urgent reports and overdue tasks will appear here.</p></div>}
                  </div>
                </section>}
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
