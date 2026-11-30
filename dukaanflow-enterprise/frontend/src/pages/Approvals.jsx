import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Clock, 
  FileText, 
  User, 
  Filter, 
  Search,
  RefreshCw,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { TableSkeleton } from '../components/Skeleton'

const decisionColors = {
  pending: 'bg-amber-100 text-amber-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
}

export default function Approvals() {
  const [approvals, setApprovals] = useState([])
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0, total_pages: 0 })
  const [filters, setFilters] = useState({ decision: '' })
  const [filterOpen, setFilterOpen] = useState(false)
  const [actionLoading, setActionLoading] = useState({})

  useEffect(() => {
    fetchApprovals()
  }, [pagination.page, filters])

  const fetchApprovals = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: pagination.page,
        page_size: pagination.page_size,
        ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
      })
      const res = await api.get(`/approvals?${params}`)
      setApprovals(res.data.items)
      setPagination(prev => ({ ...prev, total: res.data.total, total_pages: res.data.total_pages }))
    } catch (error) {
      toast.error('Failed to load approvals')
    } finally {
      setLoading(false)
    }
  }

  const handleDecision = async (approvalId, decision) => {
    setActionLoading(prev => ({ ...prev, [approvalId]: true }))
    try {
      await api.post(`/approvals/${approvalId}/decide`, { decision, comments: '' })
      toast.success(`Approval ${decision}`)
      fetchApprovals()
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Action failed')
    } finally {
      setActionLoading(prev => ({ ...prev, [approvalId]: false }))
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
          <h1 className="text-2xl font-bold text-secondary-900">Approvals</h1>
          <p className="text-secondary-500">Review and approve operational reports</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="p-4 border-b border-secondary-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-secondary-900">Filters</h2>
          <button
            className={`btn-secondary text-sm ${filterOpen ? 'bg-primary-50 text-primary-700' : ''}`}
            onClick={() => setFilterOpen(!filterOpen)}
          >
            <Filter className="w-4 h-4 mr-2" />
            {filterOpen ? 'Hide' : 'Show'} Filters
          </button>
        </div>
        {filterOpen && (
          <div className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="label">Decision</label>
                <select value={filters.decision} onChange={e => { setFilters({...filters, decision: e.target.value}); setPagination({...pagination, page: 1}) }} className="input">
                  <option value="">All</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Approvals List */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-secondary-50 border-b border-secondary-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Report</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Type</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Requested By</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Requested</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Decided</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-200">
              {loading ? (
                <TableSkeleton rows={5} columns={7} />
              ) : approvals.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-secondary-500"><CheckCircle className="w-12 h-12 mx-auto mb-3 text-secondary-300" /><p>No approvals found</p></td></tr>
              ) : (
                approvals.map(a => (
                  <tr key={a.id} className="hover:bg-secondary-50">
                    <td className="px-4 py-3">
                      <Link to={`/reports/${a.report?.id}`} className="font-medium text-secondary-900 hover:text-primary-600">
                        #{a.report?.id} - {a.report?.description || 'No description'}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <span className="badge bg-primary-100 text-primary-700 text-xs">{a.report?.report_type?.replace('_', ' ')}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-secondary-400" />
                        <span>{a.requester?.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${decisionColors[a.decision]}`}>{a.decision}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-secondary-500">{formatDate(a.created_at)}</td>
                    <td className="px-4 py-3 text-sm text-secondary-500">{a.decided_at ? formatDate(a.decided_at) : '—'}</td>
                    <td className="px-4 py-3">
                      {a.decision === 'pending' ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleDecision(a.id, 'approved')}
                            disabled={actionLoading[a.id]}
                            className="btn-primary text-sm"
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Approve
                          </button>
                          <button
                            onClick={() => handleDecision(a.id, 'rejected')}
                            disabled={actionLoading[a.id]}
                            className="btn-danger text-sm"
                          >
                            <XCircle className="w-4 h-4 mr-1" />
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-sm text-secondary-500">Decided by {a.approver?.name}</span>
                      )}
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
    </div>
  )
}