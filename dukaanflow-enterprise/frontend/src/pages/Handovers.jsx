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

export default function Handovers() {
  const [handovers, setHandovers] = useState([])
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0, total_pages: 0 })
  const [filters, setFilters] = useState({ shift_name: '', department_id: '' })
  const [filterOpen, setFilterOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [formData, setFormData] = useState({
    shift_name: '',
    department_id: '',
    handover_summary: '',
    pending_items: '',
    incoming_employee_id: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [parsing, setParsing] = useState(false)

  useEffect(() => {
    fetchHandovers()
  }, [pagination.page, filters])

  const fetchHandovers = async () => {
    setLoading(true)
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
        pending_items: formData.pending_items ? formData.pending_items.split('\n').filter(Boolean) : [],
      }
      const res = await api.post('/handovers', data)
      toast.success('Handover created')
      setCreateOpen(false)
      setFormData({ shift_name: '', department_id: '', handover_summary: '', pending_items: '', incoming_employee_id: '' })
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
        const allItems = [
          ...(items.pending_tasks || []),
          ...(items.unresolved_issues || []),
          ...(items.expected_deliveries || []),
          ...(items.notes || []),
        ].filter(Boolean)
        setFormData(prev => ({ ...prev, pending_items: allItems.join('\n') }))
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
          <h1 className="text-2xl font-bold text-secondary-900">Shift Handovers</h1>
          <p className="text-secondary-500">Manage shift transitions and handovers</p>
        </div>
        <button onClick={() => setCreateOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4 mr-2" />
          Create Handover
        </button>
      </div>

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
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Summary</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Date</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-200">
              {loading ? (
                <TableSkeleton rows={5} columns={7} />
              ) : handovers.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-secondary-500"><ArrowRightLeft className="w-12 h-12 mx-auto mb-3 text-secondary-300" /><p>No handovers found</p></td></tr>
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
                      <p className="text-sm text-secondary-600 truncate max-w-xs">{h.handover_summary || 'No summary'}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-secondary-500">{formatDate(h.created_at)}</td>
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
                  </select>
                </div>
              </div>

              <div>
                <label className="label">Incoming Employee (optional)</label>
                <input type="text" placeholder="Employee name or ID" value={formData.incoming_employee_id} onChange={e => setFormData({...formData, incoming_employee_id: e.target.value})} className="input" />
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

              <div>
                <label className="label">Pending Items (one per line)</label>
                <textarea
                  value={formData.pending_items}
                  onChange={e => setFormData({...formData, pending_items: e.target.value})}
                  rows={4}
                  className="input resize-none font-mono text-sm"
                  placeholder="Pending task 1&#10;Unresolved issue 2&#10;Expected delivery 3"
                />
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