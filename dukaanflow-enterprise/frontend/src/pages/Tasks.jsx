import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { 
  Search, 
  Filter, 
  ClipboardList, 
  CheckCircle, 
  Clock,
  AlertTriangle,
  Plus,
  ChevronDown,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { TableSkeleton } from '../components/Skeleton'

const statuses = ['pending', 'assigned', 'in_progress', 'waiting_approval', 'completed', 'rejected', 'escalated']
const priorities = ['low', 'normal', 'high', 'urgent', 'critical']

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

export default function Tasks() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0, total_pages: 0 })
  const [filters, setFilters] = useState({ search: '', status: '', priority: '', assigned_to: '' })
  const [filterOpen, setFilterOpen] = useState(false)
  const [myTasksOnly, setMyTasksOnly] = useState(false)

  useEffect(() => {
    fetchTasks()
  }, [pagination.page, filters, myTasksOnly])

  const fetchTasks = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: pagination.page,
        page_size: pagination.page_size,
        ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
      })
      const endpoint = myTasksOnly ? '/tasks/my-tasks' : '/tasks'
      const res = await api.get(`${endpoint}?${params}`)
      setTasks(res.data.items || res.data)
      if (res.data.total) {
        setPagination(prev => ({ ...prev, total: res.data.total, total_pages: res.data.total_pages }))
      }
    } catch (error) {
      toast.error('Failed to load tasks')
    } finally {
      setLoading(false)
    }
  }

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }))
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  const updateTaskStatus = async (taskId, newStatus) => {
    try {
      await api.patch(`/tasks/${taskId}`, { status: newStatus })
      toast.success('Task updated')
      fetchTasks()
    } catch (error) {
      toast.error('Failed to update task')
    }
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleDateString()
  }

  const isOverdue = (task) => {
    if (!task.due_date) return false
    return new Date(task.due_date) < new Date() && !['completed', 'rejected'].includes(task.status)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Tasks</h1>
          <p className="text-secondary-500">Manage and track operational tasks</p>
        </div>
        <div className="flex gap-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={myTasksOnly}
              onChange={(e) => setMyTasksOnly(e.target.checked)}
              className="rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
            />
            <span className="text-sm text-secondary-700">My Tasks Only</span>
          </label>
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
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="label">Search</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
                  <input
                    type="text"
                    placeholder="Search tasks..."
                    value={filters.search}
                    onChange={(e) => handleFilterChange('search', e.target.value)}
                    className="input pl-10"
                  />
                </div>
              </div>
              <div>
                <label className="label">Status</label>
                <select value={filters.status} onChange={(e) => handleFilterChange('status', e.target.value)} className="input">
                  <option value="">All Statuses</option>
                  {statuses.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Priority</label>
                <select value={filters.priority} onChange={(e) => handleFilterChange('priority', e.target.value)} className="input">
                  <option value="">All Priorities</option>
                  {priorities.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Assignee</label>
                <input type="text" placeholder="Assignee name" value={filters.assigned_to} onChange={(e) => handleFilterChange('assigned_to', e.target.value)} className="input" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tasks Table */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-secondary-50 border-b border-secondary-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Task</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Source Report</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Assignee</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Priority</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Due Date</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-200">
              {loading ? (
                <TableSkeleton rows={5} columns={7} />
              ) : tasks.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-secondary-500"><ClipboardList className="w-12 h-12 mx-auto mb-3 text-secondary-300" /><p>No tasks found</p></td></tr>
              ) : (
                tasks.map(task => (
                  <tr key={task.id} className={`hover:bg-secondary-50 ${isOverdue(task) ? 'bg-red-50' : ''}`}>
                    <td className="px-4 py-3">
                      <Link to={`/tasks/${task.id}`} className="font-medium text-secondary-900 hover:text-primary-600">{task.task_title}</Link>
                      <p className="text-sm text-secondary-500 truncate max-w-xs">{task.description}</p>
                    </td>
                    <td className="px-4 py-3">
                      {task.report ? (
                        <Link to={`/reports/${task.report.id}`} className="text-sm text-primary-600 hover:underline">
                          {task.report.report_type.replace('_', ' ')} #{task.report.id}
                        </Link>
                      ) : 'Standalone'}
                    </td>
                    <td className="px-4 py-3 text-sm text-secondary-600">{task.assignee?.name || 'Unassigned'}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${priorityColors[task.priority]}`}>{task.priority}</span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={task.status}
                        onChange={(e) => updateTaskStatus(task.id, e.target.value)}
                        className={`badge ${statusColors[task.status]} border border-transparent cursor-pointer`}
                      >
                        {statuses.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-sm text-secondary-600">
                      {formatDate(task.due_date)}
                      {isOverdue(task) && <span className="ml-2 badge bg-red-100 text-red-700">Overdue</span>}
                    </td>
                    <td className="px-4 py-3">
                      <Link to={`/tasks/${task.id}`} className="text-sm text-primary-600 hover:text-primary-700">View</Link>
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