import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { 
  ArrowRightLeft, 
  Plus, 
  Search, 
  Filter, 
  User, 
  Clock, 
  Calendar,
  MessageSquare,
  Mic,
  Loader2,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { TableSkeleton } from '../components/Skeleton'
import { useAuth } from '../context/AuthContext'

export default function Handovers() {
  const { user } = useAuth()
  const [handovers, setHandovers] = useState([])
  const [departments, setDepartments] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0, total_pages: 0 })
  const [filters, setFilters] = useState({ shift_name: '', department_id: '' })
  const [filterOpen, setFilterOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [formData, setFormData] = useState({
    shift_name: '',
    department_id: '',
    handover_summary: '',
    pending_items: '',
    resolved_items: '',
    watch_items: '',
    incoming_employee_id: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [parsing, setParsing] = useState(false)

  useEffect(() => {
    fetchHandovers()
  }, [pagination.page, filters])

  useEffect(() => {
    Promise.all([api.get('/users/departments'), api.get('/users?page=1&page_size=100')])
      .then(([departmentRes, userRes]) => {
        setDepartments(departmentRes.data)
        setUsers(userRes.data.items || [])
      })
      .catch(() => toast.error('Could not load handover assignment options'))
  }, [])

  const fetchHandovers = async () => {
    setLoading(true)
    setLoadError(false)
    try {
      const params = new URLSearchParams({
        page: pagination.page,
        page_size: pagination.page_size,
        ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
      })
      const res = await api.get(`/handovers?${params}`)
      setHandovers(res.data.items)
      setPagination(prev => ({ ...prev, total: res.data.total, total_pages: res.data.total_pages }))
    } catch (error) {
      setLoadError(true)
      toast.error('Failed to load handovers')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const data = {
        ...formData,
        store_id: user.store_id,
        department_id: formData.department_id ? Number(formData.department_id) : null,
        incoming_employee_id: formData.incoming_employee_id ? Number(formData.incoming_employee_id) : null,
        pending_items: [
          ...formData.pending_items.split('\n').map(item => ({ text: item.trim(), status: 'pending' })),
          ...formData.resolved_items.split('\n').map(item => ({ text: item.trim(), status: 'resolved' })),
          ...formData.watch_items.split('\n').map(item => ({ text: item.trim(), status: 'watch' })),
        ].filter(item => item.text).map((item, index) => ({ ...item, id: `${Date.now()}-${index}`, assigned_to: null })),
      }
      const res = await api.post('/handovers', data)
      toast.success('Handover created')
      setCreateOpen(false)
      setFormData({ shift_name: '', department_id: '', handover_summary: '', pending_items: '', resolved_items: '', watch_items: '', incoming_employee_id: '' })
      fetchHandovers()
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create handover')
    } finally {
      setSubmitting(false)
    }
  }

  const parseHandover = async () => {
    if (!formData.handover_summary.trim()) {
      toast.error('Enter handover text first')
      return
    }
    setParsing(true)
    try {
      const res = await api.post('/handovers/parse-handover', { text: formData.handover_summary })
      if (res.data.success) {
        const items = res.data.extracted.pending_items || {}
        setFormData(prev => ({
          ...prev,
          pending_items: (items.pending_tasks || []).join('\n'),
          resolved_items: (items.resolved_items || []).join('\n'),
          watch_items: (items.watch_next_shift || [...(items.unresolved_issues || []), ...(items.expected_deliveries || []), ...(items.notes || [])]).join('\n'),
        }))
        toast.success('Parsed successfully — review the extracted items')
      }
    } catch (error) {
      toast.error('Failed to parse')
    } finally {
      setParsing(false)
    }
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleString()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="eyebrow">Team continuity</p>
          <h1 className="page-title">Shift handovers</h1>
          <p className="text-secondary-500">See what’s open, what’s resolved, and what the next shift should watch.</p>
        </div>
        <button onClick={() => setCreateOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4 mr-2" />
          Create Handover
        </button>
      </div>

      <section className="card">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div><h2 className="font-semibold text-secondary-900">Find a handover</h2><p className="text-sm text-secondary-500">Filter by shift and department.</p></div>
          <button type="button" className="btn-secondary text-sm" onClick={() => setFilterOpen(open => !open)}><Filter className="mr-2 h-4 w-4" />{filterOpen ? 'Hide filters' : 'Show filters'}</button>
        </div>
        {filterOpen && <div className="grid grid-cols-1 gap-4 border-t border-secondary-200 p-4 sm:grid-cols-2">
          <div><label className="label">Shift</label><select className="input" value={filters.shift_name} onChange={event => { setFilters(current => ({ ...current, shift_name: event.target.value })); setPagination(current => ({ ...current, page: 1 })) }}><option value="">All shifts</option>{['Morning', 'Afternoon', 'Evening', 'Night'].map(shift => <option key={shift} value={shift}>{shift}</option>)}</select></div>
          <div><label className="label">Department</label><select className="input" value={filters.department_id} onChange={event => { setFilters(current => ({ ...current, department_id: event.target.value })); setPagination(current => ({ ...current, page: 1 })) }}><option value="">All departments</option>{departments.map(department => <option key={department.id} value={department.id}>{department.department_name}</option>)}</select></div>
        </div>}
      </section>

      {/* Handovers List */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-secondary-50 border-b border-secondary-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Shift</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Department</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Outgoing</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Incoming</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Shift notes</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Created</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-200">
              {loading ? (
                <TableSkeleton rows={5} columns={7} />
              ) : loadError ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center"><ArrowRightLeft className="mx-auto mb-3 h-10 w-10 text-amber-500" /><p className="font-medium text-secondary-800">Could not load handovers</p><p className="mt-1 text-sm text-secondary-500">Check your connection and try again.</p><button onClick={fetchHandovers} className="mt-3 text-sm font-semibold text-primary-700">Retry</button></td></tr>
              ) : handovers.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center"><ArrowRightLeft className="mx-auto mb-3 h-10 w-10 text-secondary-300" /><p className="font-medium text-secondary-800">No handovers found</p><p className="mt-1 text-sm text-secondary-500">Create a handover to give the next shift clear context.</p><button onClick={() => setCreateOpen(true)} className="mt-3 text-sm font-semibold text-primary-700">Create a handover</button></td></tr>
              ) : (
                handovers.map(h => (
                  <tr key={h.id} className="hover:bg-secondary-50">
                    <td className="px-4 py-3 font-medium">{h.shift_name}</td>
                    <td className="px-4 py-3 text-sm text-secondary-600">{h.department?.department_name || 'All'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-secondary-400" />
                        <span>{h.outgoing_employee?.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-secondary-400" />
                        <span>{h.incoming_employee?.name || 'Not assigned'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="max-w-xs truncate text-sm text-secondary-700">{h.handover_summary || 'No summary'}</p>
                      <HandoverCounts items={h.pending_items} />
                    </td>
                    <td className="px-4 py-3 text-sm text-secondary-500"><span>{formatDate(h.created_at)}</span><p className="mt-1 text-xs text-secondary-400">By {h.outgoing_employee?.name || 'Team member'}</p></td>
                    <td className="px-4 py-3">
                      <Link to={`/handovers/${h.id}`} className="text-sm text-primary-600 hover:text-primary-700">View</Link>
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

      {/* Create Modal */}
      {createOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-secondary-200 flex items-center justify-between">
              <h2 className="text-xl font-semibold">Create Shift Handover</h2>
              <button onClick={() => setCreateOpen(false)} className="p-2 hover:bg-secondary-100 rounded-lg"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Shift Name</label>
                  <select value={formData.shift_name} onChange={e => setFormData({...formData, shift_name: e.target.value})} className="input" required>
                    <option value="">Select Shift</option>
                    <option value="Morning">Morning (6AM - 2PM)</option>
                    <option value="Afternoon">Afternoon (2PM - 10PM)</option>
                    <option value="Night">Night (10PM - 6AM)</option>
                  </select>
                </div>
                <div>
                  <label className="label">Department (optional)</label>
                  <select value={formData.department_id} onChange={e => setFormData({...formData, department_id: e.target.value})} className="input">
                    <option value="">All Departments</option>
                    {departments.map(department => <option key={department.id} value={department.id}>{department.department_name}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="label">Incoming Employee (optional)</label>
                <select value={formData.incoming_employee_id} onChange={e => setFormData({...formData, incoming_employee_id: e.target.value})} className="input">
                  <option value="">Select incoming employee (optional)</option>
                  {users.map(user => <option key={user.id} value={user.id}>{user.name}</option>)}
                </select>
              </div>

              <div>
                <label className="label">Handover Summary</label>
                <div className="relative">
                  <textarea
                    value={formData.handover_summary}
                    onChange={e => setFormData({...formData, handover_summary: e.target.value})}
                    rows={4}
                    className="input resize-none"
                    placeholder="Describe what happened during your shift... e.g. 'Three replenishment tasks pending, freezer issue unresolved, milk delivery expected at 6PM.'"
                  />
                  <div className="absolute bottom-2 right-2 flex gap-1">
                    <button type="button" onClick={parseHandover} disabled={parsing} className="btn-secondary text-sm">
                      {parsing ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Mic className="w-4 h-4 mr-1" /> Parse with AI</>}
                    </button>
                    <button type="button" onClick={() => setFormData({...formData, handover_summary: ''})} disabled={!formData.handover_summary} className="btn-outline text-sm"><X className="w-4 h-4" /></button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                <label className="label">Pending (one per line)</label>
                <textarea
                  value={formData.pending_items}
                  onChange={e => setFormData({...formData, pending_items: e.target.value})}
                  rows={4}
                  className="input resize-none font-mono text-sm"
                  placeholder="Restock shelf 4&#10;Finish stock count"
                />
                </div>
                <div>
                  <label className="label">Resolved this shift</label>
                  <textarea value={formData.resolved_items} onChange={e => setFormData({...formData, resolved_items: e.target.value})} rows={4} className="input resize-none" placeholder="Freezer repaired&#10;Damaged goods removed" />
                </div>
                <div>
                  <label className="label">Watch next shift</label>
                  <textarea value={formData.watch_items} onChange={e => setFormData({...formData, watch_items: e.target.value})} rows={4} className="input resize-none" placeholder="Milk delivery due at 6 PM&#10;Monitor dairy cooler" />
                </div>
              </div>

              <div className="flex gap-4 pt-4 border-t border-secondary-200">
                <button type="button" onClick={() => setCreateOpen(false)} className="btn-outline flex-1">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1">
                  {submitting ? 'Creating...' : 'Create Handover'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function HandoverCounts({ items }) {
  let groups = items
  if (typeof groups === 'string') {
    try { groups = JSON.parse(groups) } catch { groups = [] }
  }
  const count = key => {
    if (Array.isArray(groups) && groups.some(item => typeof item === 'object')) {
      const status = key === 'watch_next_shift' ? 'watch' : key
      return groups.filter(item => item.status === status).length
    }
    if (Array.isArray(groups)) return key === 'pending' ? groups.length : 0
    if (key === 'pending') return groups?.pending?.length || groups?.pending_tasks?.length || 0
    if (key === 'resolved') return groups?.resolved?.length || groups?.resolved_items?.length || 0
    return groups?.watch_next_shift?.length || groups?.unresolved_issues?.length || 0
  }
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {[
        ['Pending', 'pending', 'bg-amber-50 text-amber-800'],
        ['Resolved', 'resolved', 'bg-green-50 text-green-800'],
        ['Watch', 'watch_next_shift', 'bg-blue-50 text-blue-800'],
      ].map(([label, key, color]) => <span key={key} className={`rounded-md px-2 py-0.5 text-xs ${color}`}>{label} {count(key)}</span>)}
    </div>
  )
}
