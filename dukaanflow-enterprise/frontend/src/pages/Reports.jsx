import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { 
  Search, 
  Filter, 
  Plus, 
  FileText, 
  AlertTriangle,
  CheckCircle,
  Clock,
  X,
  ChevronDown,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { TableSkeleton } from '../components/Skeleton'

const reportTypes = [
  'goods_discrepancy',
  'damage_report',
  'expiry_report',
  'maintenance_report',
  'replenishment_request',
  'general_issue',
]

const statuses = [
  'pending',
  'in_review',
  'approved',
  'rejected',
  'escalated',
  'resolved',
]

export default function Reports() {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0, total_pages: 0 })
  const [filters, setFilters] = useState({
    search: '',
    report_type: '',
    status: '',
    department_id: '',
    start_date: '',
    end_date: '',
  })
  const [filterOpen, setFilterOpen] = useState(false)

  useEffect(() => {
    fetchReports()
  }, [pagination.page, filters])

  const fetchReports = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: pagination.page,
        page_size: pagination.page_size,
        ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
      })
      const res = await api.get(`/reports?${params}`)
      setReports(res.data.items)
      setPagination(prev => ({ ...prev, total: res.data.total, total_pages: res.data.total_pages }))
    } catch (error) {
      toast.error('Failed to load reports')
    } finally {
      setLoading(false)
    }
  }

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }))
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  const clearFilters = () => {
    setFilters({
      search: '',
      report_type: '',
      status: '',
      department_id: '',
      start_date: '',
      end_date: '',
    })
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  const hasActiveFilters = Object.values(filters).some(v => v)

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleDateString()
  }

  const getStatusBadge = (status) => {
    const styles = {
      pending: 'bg-amber-100 text-amber-700',
      in_review: 'bg-blue-100 text-blue-700',
      approved: 'bg-green-100 text-green-700',
      rejected: 'bg-red-100 text-red-700',
      escalated: 'bg-purple-100 text-purple-700',
      resolved: 'bg-emerald-100 text-emerald-700',
    }
    return styles[status] || 'bg-secondary-100 text-secondary-700'
  }

  const getPriorityBadge = (priority) => {
    const styles = {
      critical: 'bg-red-100 text-red-700',
      urgent: 'bg-red-100 text-red-700',
      high: 'bg-amber-100 text-amber-700',
      normal: 'bg-secondary-100 text-secondary-700',
      low: 'bg-green-100 text-green-700',
    }
    return styles[priority] || 'bg-secondary-100 text-secondary-700'
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Operational Reports</h1>
          <p className="text-secondary-500">View and manage all operational reports</p>
        </div>
        <div className="flex gap-2">
          <Link to="/reports/create" className="btn-primary">
            <Plus className="w-4 h-4 mr-2" />
            Create Report
          </Link>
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
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="label">Search</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
                  <input
                    type="text"
                    placeholder="Search reports..."
                    value={filters.search}
                    onChange={(e) => handleFilterChange('search', e.target.value)}
                    className="input pl-10"
                  />
                </div>
              </div>
              <div>
                <label className="label">Report Type</label>
                <select
                  value={filters.report_type}
                  onChange={(e) => handleFilterChange('report_type', e.target.value)}
                  className="input"
                >
                  <option value="">All Types</option>
                  {reportTypes.map(type => (
                    <option key={type} value={type}>{type.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Status</label>
                <select
                  value={filters.status}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                  className="input"
                >
                  <option value="">All Statuses</option>
                  {statuses.map(status => (
                    <option key={status} value={status}>{status.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Date Range</label>
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={filters.start_date}
                    onChange={(e) => handleFilterChange('start_date', e.target.value)}
                    className="input flex-1"
                  />
                  <input
                    type="date"
                    value={filters.end_date}
                    onChange={(e) => handleFilterChange('end_date', e.target.value)}
                    className="input flex-1"
                  />
                </div>
              </div>
            </div>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="btn-outline text-sm"
              >
                <X className="w-4 h-4 mr-2" />
                Clear Filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Reports Table */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-secondary-50 border-b border-secondary-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Type</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Description</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Priority</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Reporter</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Date</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-200">
              {loading ? (
                <TableSkeleton rows={5} columns={7} />
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-secondary-500">
                    <FileText className="w-12 h-12 mx-auto mb-3 text-secondary-300" />
                    <p>No reports found</p>
                  </td>
                </tr>
              ) : (
                reports.map((report) => (
                  <tr key={report.id} className="hover:bg-secondary-50">
                    <td className="px-4 py-3">
                      <span className="badge bg-primary-100 text-primary-700 text-xs">
                        {report.report_type.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Link to={`/reports/${report.id}`} className="font-medium text-secondary-900 hover:text-primary-600 truncate block max-w-xs">
                        {report.description || 'No description'}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${getPriorityBadge(report.priority)}`}>
                        {report.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${getStatusBadge(report.status)}`}>
                        {report.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-secondary-600">
                      {report.employee?.name || 'Unknown'}
                    </td>
                    <td className="px-4 py-3 text-sm text-secondary-500">
                      {formatDate(report.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/reports/${report.id}`}
                        className="text-sm text-primary-600 hover:text-primary-700 font-medium"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.total_pages > 1 && (
          <div className="px-4 py-3 border-t border-secondary-200 flex items-center justify-between">
            <p className="text-sm text-secondary-500">
              Showing {((pagination.page - 1) * pagination.page_size) + 1} to {Math.min(pagination.page * pagination.page_size, pagination.total)} of {pagination.total} results
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                disabled={pagination.page === 1}
                className="btn-outline text-sm"
              >
                Previous
              </button>
              <button
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                disabled={pagination.page === pagination.total_pages}
                className="btn-outline text-sm"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}