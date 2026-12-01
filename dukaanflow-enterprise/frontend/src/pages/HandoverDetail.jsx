import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../services/api'
import { ArrowLeft, ArrowRightLeft, AlertTriangle, CheckCircle, Clock, User } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'

function parseItems(raw) {
  if (!raw) return []
  if (Array.isArray(raw)) return raw.map((item, index) => typeof item === 'string'
    ? { id: `legacy-${index + 1}`, text: item, status: 'pending', assigned_to: null }
    : item)
  if (typeof raw === 'string') {
    try { return parseItems(JSON.parse(raw)) } catch { return [{ id: 'legacy-1', text: raw, status: 'pending', assigned_to: null }] }
  }
  return []
}

function groupItems(items) {
  return {
    pending: items.filter(item => item.status === 'pending'),
    resolved: items.filter(item => item.status === 'resolved'),
    watch: items.filter(item => item.status === 'watch'),
  }
}

const followUpGroups = [
  { key: 'pending', title: 'Pending', tone: 'border-amber-200 bg-amber-50', icon: Clock },
  { key: 'resolved', title: 'Resolved this shift', tone: 'border-green-200 bg-green-50', icon: CheckCircle },
  { key: 'watch', title: 'Watch next shift', tone: 'border-blue-200 bg-blue-50', icon: AlertTriangle },
]

export default function HandoverDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const [handover, setHandover] = useState(null)
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [savingItemId, setSavingItemId] = useState(null)

  useEffect(() => {
    const fetchHandover = async () => {
      setLoading(true)
      try {
        const response = await api.get(`/handovers/${id}`)
        setHandover(response.data)
      } catch {
        toast.error('Could not load this handover. Try again.')
      } finally {
        setLoading(false)
      }
    }
    fetchHandover()
    api.get('/users?page=1&page_size=100').then(response => setUsers(response.data.items || [])).catch(() => {})
  }, [id])

  const updateFollowUp = async (item, changes) => {
    setSavingItemId(item.id)
    try {
      const response = await api.patch(`/handovers/${handover.id}/items/${item.id}`, changes)
      setHandover(response.data)
      toast.success('Follow-up updated')
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Could not update follow-up')
    } finally {
      setSavingItemId(null)
    }
  }

  if (loading) return <div className="space-y-5 animate-pulse"><div className="h-8 w-64 rounded bg-secondary-200" /><div className="grid gap-5 lg:grid-cols-3"><div className="space-y-5 lg:col-span-2"><div className="h-48 rounded-xl bg-secondary-200" /><div className="h-64 rounded-xl bg-secondary-200" /></div><div className="h-64 rounded-xl bg-secondary-200" /></div></div>
  if (!handover) return <div className="card empty-state py-12"><ArrowRightLeft className="empty-state-icon" /><h2 className="text-lg font-semibold text-secondary-900">Handover not found</h2><Link to="/handovers" className="btn-primary mt-4">Back to handovers</Link></div>

  const items = parseItems(handover.pending_items)
  const groups = groupItems(items)
  const hasItems = items.length > 0
  const role = user?.role?.role_name
  const canManageItems = ['admin', 'manager'].includes(role)
    || (role === 'supervisor' && user?.department_id === handover.department_id)
    || (role === 'employee' && [handover.outgoing_employee_id, handover.incoming_employee_id].includes(user?.id))
  const createdAt = handover.created_at ? new Date(handover.created_at).toLocaleString() : 'Date unavailable'

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-4">
        <Link to="/handovers" aria-label="Back to handovers" className="rounded-lg p-2 hover:bg-secondary-100"><ArrowLeft className="h-5 w-5" /></Link>
        <div>
          <p className="eyebrow">Team continuity · {createdAt}</p>
          <h1 className="page-title">{handover.shift_name} shift handover</h1>
          <p className="text-secondary-500">{handover.department?.department_name || 'All departments'}</p>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-6">
            <h2 className="mb-4 text-lg font-semibold text-secondary-900">Shift summary</h2>
            <div className="rounded-xl border border-secondary-200 bg-secondary-50 p-4"><p className="whitespace-pre-wrap leading-6 text-secondary-700">{handover.handover_summary || 'No summary provided.'}</p></div>
          </section>

          <section className="card p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div><h2 className="text-lg font-semibold text-secondary-900">Follow-ups</h2><p className="text-sm text-secondary-500">Assign an owner and update status as work moves forward.</p></div>
              {hasItems && <span className="badge bg-primary-50 text-primary-700">{items.length} items</span>}
            </div>
            {!hasItems ? <div className="empty-state py-8"><CheckCircle className="empty-state-icon text-green-500" /><p className="text-secondary-600">No follow-up items recorded for this shift.</p></div> : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {followUpGroups.map(({ key, title, tone, icon: Icon }) => (
                  <section key={key} className={`rounded-xl border p-4 ${tone}`}>
                    <h3 className="flex items-center gap-2 font-semibold text-secondary-900"><Icon className="h-4 w-4" />{title}<span className="ml-auto rounded-full bg-white/80 px-2 py-0.5 text-xs">{groups[key].length}</span></h3>
                    {groups[key].length ? <ul className="mt-3 space-y-3">{groups[key].map(item => (
                      <li key={item.id} className="rounded-lg bg-white/90 p-3">
                        <p className="text-sm leading-5 text-secondary-800">{item.text}</p>
                        <p className="mt-2 flex items-center gap-1 text-xs text-secondary-500"><User className="h-3 w-3" />{users.find(person => person.id === item.assigned_to)?.name || 'No owner'}</p>
                        {canManageItems && <div className="mt-3 space-y-2">
                          <select aria-label={`Owner for ${item.text}`} value={item.assigned_to || ''} disabled={savingItemId === item.id} onChange={event => updateFollowUp(item, { assigned_to: event.target.value ? Number(event.target.value) : null })} className="input bg-white py-1 text-xs">
                            <option value="">Unassigned</option>{users.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
                          </select>
                          <select aria-label={`Status for ${item.text}`} value={item.status} disabled={savingItemId === item.id} onChange={event => updateFollowUp(item, { status: event.target.value })} className="input bg-white py-1 text-xs">
                            <option value="pending">Pending</option><option value="resolved">Resolved</option><option value="watch">Watch next shift</option>
                          </select>
                        </div>}
                      </li>
                    ))}</ul> : <p className="mt-3 text-sm text-secondary-500">Nothing listed</p>}
                  </section>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="card h-fit p-6">
          <h2 className="mb-5 text-lg font-semibold text-secondary-900">Handover details</h2>
          <dl className="space-y-4">
            <Info label="Department" value={handover.department?.department_name || 'All departments'} />
            <Info label="Outgoing teammate" value={handover.outgoing_employee?.name || 'Team member'} icon={User} />
            <Info label="Incoming teammate" value={handover.incoming_employee?.name || 'Not assigned'} icon={User} />
            <Info label="Created" value={createdAt} icon={Clock} />
          </dl>
        </aside>
      </div>
    </div>
  )
}

function Info({ label, value, icon: Icon }) {
  return <div><dt className="text-sm text-secondary-500">{label}</dt><dd className="mt-1 flex items-center gap-2 font-medium text-secondary-800">{Icon && <Icon className="h-4 w-4 text-secondary-400" />}{value}</dd></div>
}
