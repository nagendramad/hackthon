import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../services/api'
import { 
  ClipboardList, 
  User, 
  Clock, 
  Calendar,
  Flag,
  ArrowLeft,
  CheckCircle,
  AlertTriangle,
  Edit,
  MessageSquare,
} from 'lucide-react'
import toast from 'react-hot-toast'

const statusColors = {
  pending: 'bg-amber-100 text-amber-700',
  assigned: 'bg-blue-100 text-blue-700',
  in_progress: 'bg-purple-100 text-purple-700',
  waiting_approval: 'bg-indigo-100 text-indigo-700',
  completed: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  escalated: 'bg-red-100 text-red-700',
}

const priorityColors = {
  low: 'bg-green-100 text-green-700',
  normal: 'bg-secondary-100 text-secondary-700',
  high: 'bg-amber-100 text-amber-700',
  urgent: 'bg-red-100 text-red-700',
  critical: 'bg-red-100 text-red-700',
}

export default function TaskDetail() {
  const { id } = useParams()
  const [task, setTask] = useState(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    fetchTask()
  }, [id])

  const fetchTask = async () => {
    setLoading(true)
    try {
      const res = await api.get(`/tasks/${id}`)
      setTask(res.data)
    } catch (error) {
      toast.error('Failed to load task')
    } finally {
      setLoading(false)
    }
  }

  const updateStatus = async (newStatus) => {
    setUpdating(true)
    try {
      await api.patch(`/tasks/${id}`, { status: newStatus })
      toast.success('Task status updated')
      fetchTask()
    } catch (error) {
      toast.error('Failed to update task')
    } finally {
      setUpdating(false)
    }
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleString()
  }

  const isOverdue = () => {
    if (!task?.due_date) return false
    return new Date(task.due_date) < new Date() && !['completed', 'rejected'].includes(task.status)
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent"></div></div>
  }

  if (!task) {
    return (
      <div className="text-center py-12">
        <ClipboardList className="w-16 h-16 text-secondary-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-secondary-900">Task not found</h2>
        <Link to="/tasks" className="btn-primary mt-4 inline-block">Back to Tasks</Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/tasks" className="p-2 hover:bg-secondary-100 rounded-lg">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className={`badge ${priorityColors[task.priority]}`}>{task.priority}</span>
              <span className={`badge ${statusColors[task.status]}`}>{task.status.replace('_', ' ')}</span>
            </div>
            <h1 className="text-2xl font-bold text-secondary-900">{task.task_title}</h1>
          </div>
        </div>
        {isOverdue() && (
          <span className="badge bg-red-100 text-red-700 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            Overdue
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-secondary-900 mb-4">Description</h2>
            <p className="text-secondary-700 whitespace-pre-wrap">{task.description || 'No description provided'}</p>
          </div>

          {/* Source Report */}
          {task.report && (
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-secondary-900 mb-4">Source Report</h2>
              <Link to={`/reports/${task.report.id}`} className="flex items-center gap-4 p-4 bg-secondary-50 rounded-lg hover:bg-secondary-100 transition-colors">
                <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                  <MessageSquare className="w-5 h-5 text-primary-600" />
                </div>
                <div>
                  <p className="font-medium text-secondary-900">{task.report.report_type.replace('_', ' ')} #{task.report.id}</p>
                  <p className="text-sm text-secondary-500">{task.report.description}</p>
                </div>
              </Link>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Task Info */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-secondary-900 mb-4">Task Details</h2>
            <dl className="space-y-4">
              <div>
                <dt className="text-sm text-secondary-500">Assignee</dt>
                <dd className="flex items-center gap-2 mt-1">
                  <User className="w-4 h-4 text-secondary-400" />
                  <span>{task.assignee?.name || 'Unassigned'}</span>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-secondary-500">Created By</dt>
                <dd className="flex items-center gap-2 mt-1">
                  <User className="w-4 h-4 text-secondary-400" />
                  <span>{task.creator?.name || 'Unknown'}</span>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-secondary-500">Due Date</dt>
                <dd className="flex items-center gap-2 mt-1">
                  <Calendar className="w-4 h-4 text-secondary-400" />
                  <span>{task.due_date ? formatDate(task.due_date) : 'No due date'}</span>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-secondary-500">Created</dt>
                <dd className="flex items-center gap-2 mt-1">
                  <Clock className="w-4 h-4 text-secondary-400" />
                  <span>{formatDate(task.created_at)}</span>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-secondary-500">Completed</dt>
                <dd className="flex items-center gap-2 mt-1">
                  <CheckCircle className="w-4 h-4 text-secondary-400" />
                  <span>{task.completed_at ? formatDate(task.completed_at) : 'Not completed'}</span>
                </dd>
              </div>
            </dl>
          </div>

          {/* Status Update */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-secondary-900 mb-4">Update Status</h2>
            <div className="space-y-2">
              {[
                { value: 'pending', label: 'Pending', color: 'bg-amber-100 text-amber-700' },
                { value: 'assigned', label: 'Assigned', color: 'bg-blue-100 text-blue-700' },
                { value: 'in_progress', label: 'In Progress', color: 'bg-purple-100 text-purple-700' },
                { value: 'waiting_approval', label: 'Waiting for Approval', color: 'bg-indigo-100 text-indigo-700' },
                { value: 'completed', label: 'Completed', color: 'bg-green-100 text-green-700' },
                { value: 'rejected', label: 'Rejected', color: 'bg-red-100 text-red-700' },
                { value: 'escalated', label: 'Escalated', color: 'bg-red-100 text-red-700' },
              ].map(status => (
                <button
                  key={status.value}
                  onClick={() => updateStatus(status.value)}
                  disabled={updating || task.status === status.value}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${task.status === status.value ? 'bg-primary-50 border-primary-200' : 'border-secondary-200 hover:bg-secondary-50'}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-secondary-900">{status.label}</span>
                    <span className={`badge ${status.color}`}>{task.status === status.value ? 'Current' : ''}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}