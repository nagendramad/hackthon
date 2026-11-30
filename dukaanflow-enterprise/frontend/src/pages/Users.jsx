import { useState, useEffect } from 'react'
import api from '../services/api'
import { 
  Plus, 
  Search, 
  Filter, 
  User, 
  Building2, 
  Building, 
  Edit, 
  Trash2,
  Eye,
  Mail,
  Lock,
  Shield,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { TableSkeleton } from '../components/Skeleton'

const roles = ['admin', 'manager', 'supervisor', 'employee']
const statuses = ['active', 'inactive']

export default function Users() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0, total_pages: 0 })
  const [filters, setFilters] = useState({ search: '', role: '', status: '' })
  const [filterOpen, setFilterOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [editUser, setEditUser] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'employee',
    store_id: 1,
    department_id: '',
    status: 'active',
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetchUsers()
  }, [pagination.page, filters])

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: pagination.page,
        page_size: pagination.page_size,
        ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
      })
      const res = await api.get(`/users?${params}`)
      setUsers(res.data.items)
      setPagination(prev => ({ ...prev, total: res.data.total, total_pages: res.data.total_pages }))
    } catch (error) {
      toast.error('Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (editUser) {
        await api.patch(`/users/${editUser.id}`, formData)
        toast.success('User updated')
      } else {
        await api.post('/users', formData)
        toast.success('User created')
      }
      setCreateOpen(false)
      setEditUser(null)
      setFormData({ name: '', email: '', password: '', role: 'employee', store_id: 1, department_id: '', status: 'active' })
      fetchUsers()
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save user')
    } finally {
      setSubmitting(false)
    }
  }

  const openEdit = (user) => {
    setEditUser(user)
    setFormData({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role?.role_name,
      store_id: user.store_id,
      department_id: user.department_id || '',
      status: user.status,
    })
    setCreateOpen(true)
  }

  const openCreate = () => {
    setEditUser(null)
    setFormData({ name: '', email: '', password: '', role: 'employee', store_id: 1, department_id: '', status: 'active' })
    setCreateOpen(true)
  }

  const handleDelete = async (userId) => {
    if (!confirm('Are you sure you want to deactivate this user?')) return
    try {
      await api.patch(`/users/${userId}`, { status: 'inactive' })
      toast.success('User deactivated')
      fetchUsers()
    } catch (error) {
      toast.error('Failed to deactivate user')
    }
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleDateString()
  }

  const roleColors = {
    admin: 'bg-purple-100 text-purple-700',
    manager: 'bg-blue-100 text-blue-700',
    supervisor: 'bg-green-100 text-green-700',
    employee: 'bg-secondary-100 text-secondary-700',
  }

  const statusColors = {
    active: 'bg-green-100 text-green-700',
    inactive: 'bg-red-100 text-red-700',
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">User Management</h1>
          <p className="text-secondary-500">Manage store employees and permissions</p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="w-4 h-4 mr-2" />
          Add User
        </button>
      </div>

      {/* Users Table */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-secondary-50 border-b border-secondary-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">User</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Role</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Department</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Joined</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-200">
              {loading ? (
                <TableSkeleton rows={5} columns={6} />
              ) : users.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-secondary-500"><User className="w-12 h-12 mx-auto mb-3 text-secondary-300" /><p>No users found</p></td></tr>
              ) : (
                users.map(user => (
                  <tr key={user.id} className="hover:bg-secondary-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-primary-700">{user.name?.charAt(0).toUpperCase()}</span>
                        </div>
                        <div>
                          <p className="font-medium text-secondary-900">{user.name}</p>
                          <p className="text-sm text-secondary-500">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${roleColors[user.role?.role_name]}`}>
                        <Shield className="w-3 h-3 mr-1" />
                        {user.role?.role_name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-secondary-600">{user.department?.department_name || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${statusColors[user.status]}`}>{user.status}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-secondary-500">{formatDate(user.created_at)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button onClick={() => openEdit(user)} className="p-2 hover:bg-secondary-100 rounded-lg" title="Edit">
                          <Edit className="w-4 h-4" />
                        </button>
                        {user.status === 'active' && (
                          <button onClick={() => handleDelete(user.id)} className="p-2 hover:bg-red-50 text-red-600 rounded-lg" title="Deactivate">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.total_pages > 1 && (
          <div className="px-4 py-3 border-t border-secondary-200 flex items-center justify-between">
            <p className="text-sm text-secondary-500">Showing {((pagination.page - 1) * pagination.page_size) + 1} to {Math.min(pagination.page * pagination.page_size, pagination.total)} of {pagination.total}</p>
            <div className="flex gap-2">
              <button onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))} disabled={pagination.page === 1} className="btn-outline text-sm">Previous</button>
              <button onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))} disabled={pagination.page === pagination.total_pages} className="btn-outline text-sm">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {createOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-secondary-200 flex items-center justify-between">
              <h2 className="text-xl font-semibold">{editUser ? 'Edit User' : 'Create User'}</h2>
              <button onClick={() => { setCreateOpen(false); setEditUser(null); setFormData({ name: '', email: '', password: '', role: 'employee', store_id: 1, department_id: '', status: 'active' }) }} className="p-2 hover:bg-secondary-100 rounded-lg"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="label">Name</label>
                <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="input" required />
              </div>
              <div>
                <label className="label">Email</label>
                <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="input" required />
              </div>
              {!editUser && (
                <div>
                  <label className="label">Password</label>
                  <input type="password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="input" required minLength={6} />
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Role</label>
                  <select value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className="input">
                    {roles.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Status</label>
                  <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} className="input">
                    {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Store ID</label>
                  <input type="number" value={formData.store_id} onChange={e => setFormData({...formData, store_id: parseInt(e.target.value)})} className="input" required />
                </div>
                <div>
                  <label className="label">Department ID (optional)</label>
                  <input type="number" value={formData.department_id} onChange={e => setFormData({...formData, department_id: e.target.value})} className="input" />
                </div>
              </div>
              <div className="flex gap-4 pt-4 border-t border-secondary-200">
                <button type="button" onClick={() => { setCreateOpen(false); setEditUser(null); setFormData({ name: '', email: '', password: '', role: 'employee', store_id: 1, department_id: '', status: 'active' }) }} className="btn-outline flex-1">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1">{submitting ? 'Saving...' : (editUser ? 'Update' : 'Create')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}