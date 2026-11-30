import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../services/api'
import { 
  ArrowRightLeft, 
  User, 
  Clock, 
  Calendar,
  MessageSquare,
  ArrowLeft,
  CheckCircle,
  AlertTriangle,
  Package,
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function HandoverDetail() {
  const { id } = useParams()
  const [handover, setHandover] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchHandover()
  }, [id])

  const fetchHandover = async () => {
    setLoading(true)
    try {
      const res = await api.get(`/handovers/${id}`)
      setHandover(res.data)
    } catch (error) {
      toast.error('Failed to load handover')
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleString()
  }

  const pendingItems = handover?.pending_items ? JSON.parse(handover.pending_items) : {}

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent"></div></div>
  }

  if (!handover) {
    return (
      <div className="text-center py-12">
        <ArrowRightLeft className="w-16 h-16 text-secondary-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-secondary-900">Handover not found</h2>
        <Link to="/handovers" className="btn-primary mt-4 inline-block">Back to Handovers</Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/handovers" className="p-2 hover:bg-secondary-100 rounded-lg">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-secondary-900">Shift Handover</h1>
            <p className="text-secondary-500">{handover.shift_name} Shift</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Summary */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-secondary-900 mb-4">Handover Summary</h2>
            <div className="p-4 bg-secondary-50 rounded-lg border border-secondary-200">
              <p className="text-secondary-700 whitespace-pre-wrap">{handover.handover_summary || 'No summary provided'}</p>
            </div>
          </div>

          {/* Pending Items */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-secondary-900 mb-4">Pending Items</h2>
            {Object.keys(pendingItems).length === 0 ? (
              <p className="text-secondary-500">No pending items recorded</p>
            ) : (
              <div className="space-y-4">
                {Object.entries(pendingItems).map(([category, items]) => (
                  items.length > 0 && (
                    <div key={category}>
                      <h3 className="font-medium text-secondary-900 mb-2 capitalize">{category.replace('_', ' ')}</h3>
                      <ul className="space-y-2">
                        {items.map((item, i) => (
                          <li key={i} className="flex items-start gap-3 p-3 bg-secondary-50 rounded-lg">
                            <span className="text-secondary-400 mt-1">•</span>
                            <span className="text-secondary-700">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-secondary-900 mb-4">Handover Info</h2>
            <dl className="space-y-4">
              <div>
                <dt className="text-sm text-secondary-500">Shift</dt>
                <dd className="mt-1 font-medium">{handover.shift_name}</dd>
              </div>
              <div>
                <dt className="text-sm text-secondary-500">Department</dt>
                <dd className="mt-1 font-medium">{handover.department?.department_name || 'All Departments'}</dd>
              </div>
              <div>
                <dt className="text-sm text-secondary-500">Outgoing Employee</dt>
                <dd className="flex items-center gap-2 mt-1">
                  <User className="w-4 h-4 text-secondary-400" />
                  <span>{handover.outgoing_employee?.name}</span>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-secondary-500">Incoming Employee</dt>
                <dd className="flex items-center gap-2 mt-1">
                  <User className="w-4 h-4 text-secondary-400" />
                  <span>{handover.incoming_employee?.name || 'Not assigned'}</span>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-secondary-500">Created</dt>
                <dd className="flex items-center gap-2 mt-1">
                  <Clock className="w-4 h-4 text-secondary-400" />
                  <span>{formatDate(handover.created_at)}</span>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  )
}