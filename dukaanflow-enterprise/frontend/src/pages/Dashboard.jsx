import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { 
  FileText, 
  ClipboardList, 
  AlertTriangle, 
  Clock, 
  TrendingUp,
  Users,
  Package,
  ArrowRightLeft,
  CheckCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'

const statCards = [
  { name: 'Pending Reports', key: 'pending_reports', icon: FileText, color: 'bg-amber-500', href: '/reports?status=pending' },
  { name: 'In Progress', key: 'in_progress_reports', icon: ClipboardList, color: 'bg-blue-500', href: '/reports?status=in_review' },
  { key: 'completed_reports', name: 'Completed', icon: CheckCircle, color: 'bg-green-500', href: '/reports?status=resolved' },
  { name: 'Pending Tasks', key: 'pending_tasks', icon: ClipboardList, color: 'bg-purple-500', href: '/tasks?status=pending' },
  { name: 'Assigned Tasks', key: 'assigned_tasks', icon: Users, color: 'bg-indigo-500', href: '/tasks?status=assigned' },
  { name: 'Overdue Tasks', key: 'overdue_tasks', icon: AlertTriangle, color: 'bg-red-500', href: '/tasks?overdue=true' },
]

export default function Dashboard() {
  const [stats, setStats] = useState({})
  const [recentReports, setRecentReports] = useState([])
  const [recentTasks, setRecentTasks] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      const [statsRes, reportsRes, tasksRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/dashboard/recent-reports?limit=5'),
        api.get('/dashboard/recent-tasks?limit=5'),
      ])
      setStats(statsRes.data)
      setRecentReports(reportsRes.data)
      setRecentTasks(tasksRes.data)
    } catch (error) {
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Dashboard</h1>
          <p className="text-secondary-500">Overview of store operations</p>
        </div>
        <div className="flex gap-2">
          <Link to="/reports/create" className="btn-primary">
            <FileText className="w-4 h-4 mr-2" />
            New Report
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((stat) => (
          <Link
            key={stat.key}
            to={stat.href}
            className="card p-5 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-secondary-500">{stat.name}</p>
                <p className="text-2xl font-bold text-secondary-900 mt-1">{stats[stat.key] || 0}</p>
              </div>
              <div className={`p-3 rounded-xl ${stat.color}`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Reports */}
        <div className="card">
          <div className="p-4 border-b border-secondary-200 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-secondary-900">Recent Reports</h2>
            <Link to="/reports" className="text-sm text-primary-600 hover:text-primary-700">View all</Link>
          </div>
          <div className="divide-y divide-secondary-200">
            {recentReports.length === 0 ? (
              <div className="p-8 text-center text-secondary-500">
                <FileText className="w-12 h-12 mx-auto mb-3 text-secondary-300" />
                <p>No recent reports</p>
              </div>
            ) : (
              recentReports.map((report) => (
                <Link
                  key={report.id}
                  to={`/reports/${report.id}`}
                  className="p-4 hover:bg-secondary-50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="badge bg-primary-100 text-primary-700">
                          {report.report_type.replace('_', ' ')}
                        </span>
                        <span className={`badge ${
                          report.priority === 'critical' || report.priority === 'urgent' ? 'bg-red-100 text-red-700' :
                          report.priority === 'high' ? 'bg-amber-100 text-amber-700' :
                          'bg-secondary-100 text-secondary-700'
                        }`}>
                          {report.priority}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-secondary-900 truncate">{report.description || 'No description'}</p>
                      <p className="text-xs text-secondary-500 mt-1">
                        {report.employee_name} • {new Date(report.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span className={`badge ${
                      report.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                      report.status === 'approved' ? 'bg-blue-100 text-blue-700' :
                      report.status === 'resolved' ? 'bg-green-100 text-green-700' :
                      'bg-secondary-100 text-secondary-700'
                    }`}>
                      {report.status}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Recent Tasks */}
        <div className="card">
          <div className="p-4 border-b border-secondary-200 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-secondary-900">Recent Tasks</h2>
            <Link to="/tasks" className="text-sm text-primary-600 hover:text-primary-700">View all</Link>
          </div>
          <div className="divide-y divide-secondary-200">
            {recentTasks.length === 0 ? (
              <div className="p-8 text-center text-secondary-500">
                <ClipboardList className="w-12 h-12 mx-auto mb-3 text-secondary-300" />
                <p>No recent tasks</p>
              </div>
            ) : (
              recentTasks.map((task) => (
                <Link
                  key={task.id}
                  to={`/tasks/${task.id}`}
                  className="p-4 hover:bg-secondary-50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`badge ${
                          task.priority === 'critical' || task.priority === 'urgent' ? 'bg-red-100 text-red-700' :
                          task.priority === 'high' ? 'bg-amber-100 text-amber-700' :
                          'bg-secondary-100 text-secondary-700'
                        }`}>
                          {task.priority}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-secondary-900 truncate">{task.task_title}</p>
                      <p className="text-xs text-secondary-500 mt-1">
                        {task.assignee_name || 'Unassigned'} • {task.due_date ? new Date(task.due_date).toLocaleDateString() : 'No due date'}
                      </p>
                    </div>
                    <span className={`badge ${
                      task.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                      task.status === 'assigned' ? 'bg-blue-100 text-blue-700' :
                      task.status === 'in_progress' ? 'bg-purple-100 text-purple-700' :
                      task.status === 'completed' ? 'bg-green-100 text-green-700' :
                      'bg-secondary-100 text-secondary-700'
                    }`}>
                      {task.status.replace('_', ' ')}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}