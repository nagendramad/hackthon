import { useState, useEffect } from 'react'
import api from '../services/api'
import {
  BarChart,
  LineChart,
  PieChart,
  Pie,
  Cell,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Line,
} from 'recharts'
import { 
  TrendingUp, 
  TrendingDown, 
  Clock, 
  Users, 
  CheckCircle, 
  AlertTriangle,
  FileText,
  Package,
} from 'lucide-react'

const COLORS = ['#0ea5e9', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16']

export default function Analytics() {
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState('30')

  useEffect(() => {
    fetchAnalytics()
  }, [timeRange])

  const fetchAnalytics = async () => {
    setLoading(true)
    try {
      const res = await api.get(`/analytics/summary?days=${timeRange}`)
      setAnalytics(res.data)
    } catch (error) {
      console.error('Failed to load analytics')
    } finally {
      setLoading(false)
    }
  }

  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
    return num.toString()
  }

  const statCards = [
    { label: 'Pending Reports', value: analytics?.dashboard_stats?.pending_reports || 0, icon: FileText, color: 'bg-amber-500', trend: null },
    { label: 'Completed Reports', value: analytics?.dashboard_stats?.completed_reports || 0, icon: CheckCircle, color: 'bg-green-500', trend: null },
    { label: 'Pending Tasks', value: analytics?.dashboard_stats?.pending_tasks || 0, icon: Package, color: 'bg-blue-500', trend: null },
    { label: 'Overdue Tasks', value: analytics?.dashboard_stats?.overdue_tasks || 0, icon: AlertTriangle, color: 'bg-red-500', trend: null },
    { label: 'Completion Rate', value: `${((analytics?.dashboard_stats?.completed_tasks || 0) / Math.max(1, (analytics?.dashboard_stats?.pending_tasks || 0) + (analytics?.dashboard_stats?.assigned_tasks || 0) + (analytics?.dashboard_stats?.in_progress_tasks || 0) + (analytics?.dashboard_stats?.completed_tasks || 0)) * 100).toFixed(1)}%`, icon: TrendingUp, color: 'bg-purple-500', trend: 'up' },
    { label: 'High Priority Issues', value: analytics?.dashboard_stats?.high_priority_issues || 0, icon: AlertTriangle, color: 'bg-red-500', trend: null },
  ]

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
          <h1 className="text-2xl font-bold text-secondary-900">Analytics</h1>
          <p className="text-secondary-500">Operational insights and trends</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-secondary-600">Time Range:</label>
          <select value={timeRange} onChange={e => setTimeRange(e.target.value)} className="input w-auto">
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((stat, i) => (
          <div key={i} className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-secondary-500">{stat.label}</p>
                <p className="text-2xl font-bold text-secondary-900 mt-1">{stat.value}</p>
              </div>
              <div className={`p-3 rounded-xl ${stat.color}`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Reports Trend */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-secondary-900 mb-4">Reports Trend</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics?.report_trends || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tickFormatter={date => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                  labelFormatter={date => new Date(date).toLocaleDateString()}
                />
                <Legend />
                <Line type="monotone" dataKey="count" stroke="#0ea5e9" strokeWidth={2} dot={false} activeDot={{ r: 6 }} name="Reports" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Priority Distribution */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-secondary-900 mb-4">Priority Distribution</h2>
          <div className="h-72 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics?.priority_distribution || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="count"
                  nameKey="priority"
                  label={({ priority, percent }) => `${priority} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {analytics?.priority_distribution?.map((_, i) => (
                    <Cell key={`cell-${i}`} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                  formatter={(value, name) => [value, name]}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Department Performance */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-secondary-900 mb-4">Department Performance</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.department_summaries || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" stroke="#94a3b8" fontSize={12} />
                <YAxis type="category" dataKey="department_name" width={120} stroke="#94a3b8" fontSize={12} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                />
                <Legend />
                <Bar dataKey="total_reports" fill="#0ea5e9" name="Total Reports" radius={[0, 4, 4, 0]} />
                <Bar dataKey="completed_reports" fill="#22c55e" name="Completed" radius={[0, 4, 4, 0]} />
                <Bar dataKey="pending_reports" fill="#f59e0b" name="Pending" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Department Resolution Time */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-secondary-900 mb-1">Resolution time by department</h2>
          <p className="mb-4 text-sm text-secondary-500">Average hours to resolve reports in this period.</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.department_resolution_times || []} layout="vertical" margin={{ left: 12, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" unit=" hrs" stroke="#94a3b8" fontSize={12} />
                <YAxis type="category" dataKey="department_name" width={120} stroke="#94a3b8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }} formatter={(value, name, item) => [`${value} hrs · ${item.payload.resolved_reports} reports`, name]} />
                <Bar dataKey="avg_hours" fill="#8b5cf6" name="Average resolution" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recurring Issue Trends */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-secondary-900 mb-1">Recurring issue trends</h2>
          <p className="mb-4 text-sm text-secondary-500">Compare this period with the previous period of equal length.</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.recurring_issue_trends || []} margin={{ left: 0, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="report_type" tickFormatter={value => value.replaceAll('_', ' ')} interval={0} angle={-18} textAnchor="end" height={64} stroke="#94a3b8" fontSize={10} />
                <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }} labelFormatter={value => value.replaceAll('_', ' ')} formatter={(value, name) => [value, name]} />
                <Legend />
                <Bar dataKey="current_count" fill="#0ea5e9" name="This period" radius={[4, 4, 0, 0]} />
                <Bar dataKey="previous_count" fill="#cbd5e1" name="Previous period" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-secondary-100 pt-3">
            {(analytics?.recurring_issue_trends || []).filter(issue => issue.current_count > 0 || issue.previous_count > 0).slice(0, 4).map(issue => <span key={issue.report_type} className="badge bg-secondary-100 text-secondary-700">{issue.report_type.replaceAll('_', ' ')}: {issue.change_percent > 0 ? '+' : ''}{issue.change_percent}%</span>)}
          </div>
        </div>

        {/* Report Types */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-secondary-900 mb-4">Report Types</h2>
          <div className="h-72 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics?.report_type_distribution || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="count"
                  nameKey="report_type"
                  label={({ report_type, percent }) => `${report_type.replace('_', ' ')} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {analytics?.report_type_distribution?.map((_, i) => (
                    <Cell key={`cell-${i}`} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Additional Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="card p-6 text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Clock className="w-8 h-8 text-blue-600" />
          </div>
          <h3 className="text-lg font-semibold text-secondary-900">Avg Resolution Time</h3>
          <p className="text-3xl font-bold text-secondary-900 mt-2">
            {analytics?.avg_resolution_time?.avg_hours ? `${analytics.avg_resolution_time.avg_hours.toFixed(1)} hrs` : 'N/A'}
          </p>
          <p className="text-sm text-secondary-500 mt-1">{analytics?.avg_resolution_time?.count || 0} resolved reports</p>
        </div>

        <div className="card p-6 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h3 className="text-lg font-semibold text-secondary-900">Task Completion Rate</h3>
          <p className="text-3xl font-bold text-secondary-900 mt-2">
            {analytics?.task_completion_rate?.completion_rate || 0}%
          </p>
          <p className="text-sm text-secondary-500 mt-1">{analytics?.task_completion_rate?.completed_tasks || 0} of {analytics?.task_completion_rate?.total_tasks || 0} completed</p>
        </div>

        <div className="card p-6 text-center">
          <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-purple-600" />
          </div>
          <h3 className="text-lg font-semibold text-secondary-900">Active Departments</h3>
          <p className="text-3xl font-bold text-secondary-900 mt-2">
            {analytics?.department_summaries?.filter(d => d.total_reports > 0).length || 0}
          </p>
          <p className="text-sm text-secondary-500 mt-1">Departments with activity</p>
        </div>
      </div>
    </div>
  )
}
