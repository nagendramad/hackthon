import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../services/api'
import { 
  FileText, 
  User, 
  Clock, 
  MapPin, 
  Flag, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  ArrowLeft,
  Edit,
  Download,
  RefreshCw,
  MessageSquare,
} from 'lucide-react'
import toast from 'react-hot-toast'

const statusColors = {
  pending: 'bg-amber-100 text-amber-700',
  in_review: 'bg-blue-100 text-blue-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  escalated: 'bg-purple-100 text-purple-700',
  resolved: 'bg-emerald-100 text-emerald-700',
}

const priorityColors = {
  low: 'bg-green-100 text-green-700',
  normal: 'bg-secondary-100 text-secondary-700',
  high: 'bg-amber-100 text-amber-700',
  urgent: 'bg-red-100 text-red-700',
  critical: 'bg-red-100 text-red-700',
}

export default function ReportDetail() {
  const { id } = useParams()
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    fetchReport()
  }, [id])

  const fetchReport = async () => {
    setLoading(true)
    try {
      const res = await api.get(`/reports/${id}`)
      setReport(res.data)
    } catch (error) {
      toast.error('Failed to load report')
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (decision) => {
    setActionLoading(true)
    try {
      await api.post(`/reports/${id}/approve`, { decision, comments: '' })
      toast.success(`Report ${decision}`)
      fetchReport()
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Action failed')
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent"></div>
      </div>
    )
  }

  if (!report) {
    return (
      <div className="text-center py-12">
        <FileText className="w-16 h-16 text-secondary-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-secondary-900">Report not found</h2>
        <Link to="/reports" className="btn-primary mt-4 inline-block">Back to Reports</Link>
      </div>
    )
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleString()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/reports" className="p-2 hover:bg-secondary-100 rounded-lg">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="badge bg-primary-100 text-primary-700">
                {report.report_type.replace('_', ' ')}
              </span>
              <span className={`badge ${priorityColors[report.priority]}`}>
                {report.priority}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-secondary-900 mt-1">{report.description || 'Untitled Report'}</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`badge ${statusColors[report.status]}`}>
            {report.status.replace('_', ' ')}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Original Report */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-secondary-900 mb-4">Original Report</h2>
            <div className="p-4 bg-secondary-50 rounded-lg border border-secondary-200">
              <p className="text-secondary-700 whitespace-pre-wrap">{report.original_text}</p>
            </div>
          </div>

          {/* Extracted Data */}
          {report.extracted_data && (
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-secondary-900 mb-4">AI Extracted Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Object.entries(JSON.parse(report.extracted_data)).map(([key, value]) => {
                  if (value === null || value === undefined || value === '') return null
                  const label = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
                  return (
                    <div key={key}>
                      <p className="text-sm text-secondary-500">{label}</p>
                      <p className="font-medium text-secondary-900">{Array.isArray(value) ? value.join(', ') : value}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Type-specific Details */}
          {(report.goods_receipt || report.damage_report || report.maintenance_ticket) && (
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-secondary-900 mb-4">Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {report.goods_receipt && (
                  <>
                    <div><p className="text-sm text-secondary-500">Supplier</p><p className="font-medium">{report.goods_receipt.supplier_name}</p></div>
                    <div><p className="text-sm text-secondary-500">Invoice</p><p className="font-medium">{report.goods_receipt.invoice_number || 'N/A'}</p></div>
                    <div><p className="text-sm text-secondary-500">Expected Qty</p><p className="font-medium">{report.goods_receipt.expected_quantity}</p></div>
                    <div><p className="text-sm text-secondary-500">Received Qty</p><p className="font-medium">{report.goods_receipt.received_quantity}</p></div>
                    <div><p className="text-sm text-secondary-500">Discrepancy</p><p className="font-medium text-red-600">{report.goods_receipt.discrepancy_quantity}</p></div>
                  </>
                )}
                {report.damage_report && (
                  <>
                    <div><p className="text-sm text-secondary-500">Product</p><p className="font-medium">{report.damage_report.product?.product_name || 'Unknown'}</p></div>
                    <div><p className="text-sm text-secondary-500">Quantity</p><p className="font-medium">{report.damage_report.quantity}</p></div>
                    <div><p className="text-sm text-secondary-500">Issue Type</p><p className="font-medium">{report.damage_report.issue_type}</p></div>
                    <div><p className="text-sm text-secondary-500">Location</p><p className="font-medium">{report.damage_report.location || 'N/A'}</p></div>
                  </>
                )}
                {report.maintenance_ticket && (
                  <>
                    <div><p className="text-sm text-secondary-500">Equipment</p><p className="font-medium">{report.maintenance_ticket.equipment_name}</p></div>
                    <div><p className="text-sm text-secondary-500">Issue</p><p className="font-medium">{report.maintenance_ticket.issue_description}</p></div>
                    <div><p className="text-sm text-secondary-500">Assigned To</p><p className="font-medium">{report.maintenance_ticket.assignee?.name || 'Unassigned'}</p></div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Associated Tasks */}
          {report.tasks?.length > 0 && (
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-secondary-900 mb-4">Associated Tasks</h2>
              <div className="space-y-2">
                {report.tasks.map(task => (
                  <Link
                    key={task.id}
                    to={`/tasks/${task.id}`}
                    className="flex items-center justify-between p-3 bg-secondary-50 rounded-lg hover:bg-secondary-100 transition-colors"
                  >
                    <div>
                      <p className="font-medium text-secondary-900">{task.task_title}</p>
                      <p className="text-sm text-secondary-500">{task.description}</p>
                    </div>
                    <span className={`badge ${priorityColors[task.priority]}`}>{task.status.replace('_', ' ')}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Info Panel */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-secondary-900 mb-4">Report Info</h2>
            <dl className="space-y-4">
              <div>
                <dt className="text-sm text-secondary-500">Reported By</dt>
                <dd className="flex items-center gap-2 mt-1">
                  <User className="w-4 h-4 text-secondary-400" />
                  <span className="font-medium">{report.employee?.name}</span>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-secondary-500">Department</dt>
                <dd className="mt-1 font-medium">{report.department?.department_name || 'N/A'}</dd>
              </div>
              <div>
                <dt className="text-sm text-secondary-500">Location</dt>
                <dd className="flex items-center gap-2 mt-1">
                  <MapPin className="w-4 h-4 text-secondary-400" />
                  <span>{report.location || 'Not specified'}</span>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-secondary-500">Created</dt>
                <dd className="flex items-center gap-2 mt-1">
                  <Clock className="w-4 h-4 text-secondary-400" />
                  <span>{formatDate(report.created_at)}</span>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-secondary-500">Last Updated</dt>
                <dd className="flex items-center gap-2 mt-1">
                  <Clock className="w-4 h-4 text-secondary-400" />
                  <span>{formatDate(report.updated_at)}</span>
                </dd>
              </div>
            </dl>
          </div>

          {/* Actions */}
          {['pending', 'in_review'].includes(report.status) && (
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-secondary-900 mb-4">Actions</h2>
              <div className="space-y-2">
                <button
                  onClick={() => handleApprove('approved')}
                  disabled={actionLoading}
                  className="btn-primary w-full"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Approve & Create Task
                </button>
                <button
                  onClick={() => handleApprove('rejected')}
                  disabled={actionLoading}
                  className="btn-danger w-full"
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Reject
                </button>
                <button
                  onClick={() => handleApprove('escalated')}
                  disabled={actionLoading}
                  className="btn-outline w-full"
                >
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  Escalate
                </button>
              </div>
            </div>
          )}

          {/* Related Reports */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-secondary-900 mb-4">Quick Actions</h2>
            <div className="space-y-2">
              <Link to="/reports/create" className="btn-outline w-full justify-start">
                <FileText className="w-4 h-4 mr-2" />
                Create Similar Report
              </Link>
              <Link to="/tasks" className="btn-outline w-full justify-start">
                <MessageSquare className="w-4 h-4 mr-2" />
                View Related Tasks
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}