import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle,
  ClipboardList,
  FileText,
  Users,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { DashboardSkeleton } from '../components/Skeleton'

const statCards = [
  { name: 'Needs review', key: 'pending_reports', icon: FileText, color: 'bg-amber-500', href: '/reports?status=pending' },
  { name: 'In progress', key: 'in_progress_reports', icon: ClipboardList, color: 'bg-blue-500', href: '/reports?status=in_review' },
  { name: 'Completed', key: 'completed_reports', icon: CheckCircle, color: 'bg-green-500', href: '/reports?status=resolved' },
  { name: 'Pending tasks', key: 'pending_tasks', icon: ClipboardList, color: 'bg-purple-500', href: '/tasks?status=pending' },
  { name: 'Assigned tasks', key: 'assigned_tasks', icon: Users, color: 'bg-indigo-500', href: '/tasks?status=assigned' },
  { name: 'Overdue tasks', key: 'overdue_tasks', icon: AlertTriangle, color: 'bg-red-500', href: '/tasks?overdue=true' },
]

const priorityScore = { critical: 5, urgent: 4, high: 3, normal: 2, low: 1 }
const humanize = value => (value || '').replaceAll('_', ' ')

export default function Dashboard() {
  const [stats, setStats] = useState({})
  const [recentReports, setRecentReports] = useState([])
  const [recentTasks, setRecentTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  const fetchDashboardData = useCallback(async () => {
    setLoading(true)
    setLoadError(false)
    try {
      const [statsRes, reportsRes, tasksRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/dashboard/recent-reports?limit=8'),
        api.get('/dashboard/recent-tasks?limit=8'),
      ])
      setStats(statsRes.data)
      setRecentReports(reportsRes.data)
      setRecentTasks(tasksRes.data)
    } catch {
      setLoadError(true)
      toast.error('Could not load store activity. Try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchDashboardData() }, [fetchDashboardData])

  const attention = useMemo(() => {
    const reports = recentReports
      .filter(report => ['pending', 'in_review', 'escalated'].includes(report.status))
      .map(report => ({
        id: `report-${report.id}`,
        href: `/reports/${report.id}`,
        kind: 'Report',
        title: report.description || `${humanize(report.report_type)} report`,
        meta: `${report.employee_name || 'Team member'} · ${humanize(report.status)}`,
        priority: report.priority,
        action: 'Review report',
      }))
    const tasks = recentTasks
      .filter(task => ['pending', 'assigned', 'in_progress', 'escalated'].includes(task.status))
      .map(task => {
        const overdue = task.due_date && new Date(task.due_date) < new Date()
        return {
          id: `task-${task.id}`,
          href: `/tasks/${task.id}`,
          kind: overdue ? 'Overdue task' : 'Task',
          title: task.task_title,
          meta: `${task.assignee_name || 'Unassigned'} · ${overdue ? 'Past due' : humanize(task.status)}`,
          priority: task.priority,
          action: 'Open task',
          overdue,
        }
      })
    return [...reports, ...tasks]
      .sort((a, b) => Number(b.overdue) - Number(a.overdue) || (priorityScore[b.priority] || 0) - (priorityScore[a.priority] || 0))
      .slice(0, 6)
  }, [recentReports, recentTasks])

  if (loading) return <DashboardSkeleton />

  if (loadError && !recentReports.length && !recentTasks.length) {
    return (
      <div className="card empty-state">
        <AlertTriangle className="empty-state-icon text-amber-500" />
        <h2 className="text-lg font-semibold text-secondary-900">Dashboard data is unavailable</h2>
        <p className="mt-1 text-sm text-secondary-500">Check your connection, then try loading the store activity again.</p>
        <button onClick={fetchDashboardData} className="btn-primary mt-4">Try again</button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="eyebrow">Store operations</p>
          <h1 className="page-title">Good shift. Here’s what needs attention.</h1>
          <p className="mt-1 text-secondary-500">Your highest priority reports and tasks, together in one place.</p>
        </div>
        <Link to="/reports/create" className="btn-primary"><FileText className="mr-2 h-4 w-4" />New report</Link>
      </div>

      <section aria-label="Operational counts" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {statCards.map(stat => (
          <Link key={stat.key} to={stat.href} className="card stat-card p-4 transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-secondary-500">{stat.name}</p>
                <p className="mt-1 text-2xl font-bold text-secondary-900">{stats[stat.key] ?? 0}</p>
              </div>
              <span className={`rounded-lg p-2 ${stat.color}`}><stat.icon className="h-4 w-4 text-white" /></span>
            </div>
          </Link>
        ))}
      </section>

      <section className="card overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-secondary-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-secondary-900">Needs attention</h2>
            <p className="text-sm text-secondary-500">Urgent items first, with a direct next step.</p>
          </div>
          <Link to="/tasks" className="text-sm font-medium text-primary-700 hover:text-primary-800">View all work <ArrowRight className="ml-1 inline h-4 w-4" /></Link>
        </div>
        {attention.length === 0 ? (
          <div className="empty-state py-10">
            <CheckCircle className="empty-state-icon text-green-500" />
            <h3 className="font-semibold text-secondary-900">You’re all caught up</h3>
            <p className="mt-1 text-sm text-secondary-500">No open reports or active tasks need attention right now.</p>
          </div>
        ) : (
          <div className="divide-y divide-secondary-100">
            {attention.map(item => (
              <div key={item.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <span className={`badge ${item.overdue ? 'bg-red-100 text-red-700' : 'bg-secondary-100 text-secondary-700'}`}>{item.kind}</span>
                    <span className={`badge ${['critical', 'urgent'].includes(item.priority) ? 'bg-red-100 text-red-700' : item.priority === 'high' ? 'bg-amber-100 text-amber-800' : 'bg-secondary-100 text-secondary-600'}`}>{humanize(item.priority)}</span>
                  </div>
                  <p className="truncate font-medium text-secondary-900">{item.title}</p>
                  <p className="mt-1 text-sm capitalize text-secondary-500">{item.meta}</p>
                </div>
                <Link to={item.href} className="btn-outline shrink-0 text-sm">{item.action}<ArrowRight className="ml-2 h-4 w-4" /></Link>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <ActivityCard title="Recent reports" href="/reports" items={recentReports} icon={FileText} empty="No reports have been created yet." renderItem={report => (
          <Link key={report.id} to={`/reports/${report.id}`} className="block px-5 py-4 transition hover:bg-secondary-50">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-medium text-secondary-900">{report.description || humanize(report.report_type)}</p>
                <p className="mt-1 text-sm capitalize text-secondary-500">{humanize(report.report_type)} · {report.employee_name || 'Team member'} · {report.created_at ? new Date(report.created_at).toLocaleDateString() : 'Date unavailable'}</p>
              </div>
              <StatusBadge value={report.status} />
            </div>
          </Link>
        )} />
        <ActivityCard title="Recent tasks" href="/tasks" items={recentTasks} icon={ClipboardList} empty="No tasks have been created yet." renderItem={task => (
          <Link key={task.id} to={`/tasks/${task.id}`} className="block px-5 py-4 transition hover:bg-secondary-50">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-medium text-secondary-900">{task.task_title}</p>
                <p className="mt-1 text-sm text-secondary-500">{task.assignee_name || 'Unassigned'} · {task.due_date ? `Due ${new Date(task.due_date).toLocaleDateString()}` : 'No due date'}</p>
              </div>
              <StatusBadge value={task.status} />
            </div>
          </Link>
        )} />
      </div>
    </div>
  )
}

function StatusBadge({ value }) {
  const styles = value === 'pending' || value === 'in_review' ? 'bg-amber-100 text-amber-800' : value === 'resolved' || value === 'completed' ? 'bg-green-100 text-green-800' : value === 'escalated' || value === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
  return <span className={`badge shrink-0 capitalize ${styles}`}>{humanize(value)}</span>
}

function ActivityCard({ title, href, items, icon: Icon, empty, renderItem }) {
  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-secondary-200 px-5 py-4">
        <h2 className="flex items-center gap-2 font-semibold text-secondary-900"><Icon className="h-5 w-5 text-primary-600" />{title}</h2>
        <Link to={href} className="text-sm font-medium text-primary-700 hover:text-primary-800">View all</Link>
      </div>
      {items.length ? <div className="divide-y divide-secondary-100">{items.slice(0, 5).map(renderItem)}</div> : (
        <div className="empty-state py-8">
          <Icon className="empty-state-icon" />
          <p className="text-sm text-secondary-500">{empty}</p>
          <Link to={href} className="mt-3 text-sm font-semibold text-primary-700">Go to {title.toLowerCase()} <ArrowRight className="ml-1 inline h-4 w-4" /></Link>
        </div>
      )}
    </section>
  )
}
