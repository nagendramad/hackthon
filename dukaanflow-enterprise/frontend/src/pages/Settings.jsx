import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { 
  User, 
  Bell, 
  Shield, 
  Palette, 
  Globe, 
  Mic,
  Save,
  Loader2,
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function Settings() {
  const { user } = useAuth()
  const [saving, setSaving] = useState(false)
  const [settings, setSettings] = useState({
    notifications: {
      email: true,
      push: true,
      reports: true,
      tasks: true,
      approvals: true,
    },
    preferences: {
      theme: 'light',
      language: 'en',
      timezone: 'Asia/Kolkata',
      dateFormat: 'DD/MM/YYYY',
    },
    voice: {
      wisprFlowEnabled: true,
      autoParse: true,
      confirmBeforeSubmit: true,
    },
  })

  const handleSave = async () => {
    setSaving(true)
    try {
      // In a real app, this would call an API
      await new Promise(resolve => setTimeout(resolve, 1000))
      toast.success('Settings saved successfully')
    } catch (error) {
      toast.error('Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  const sections = [
    {
      title: 'Profile',
      icon: User,
      fields: [
        { key: 'name', label: 'Full Name', type: 'text', value: user?.name },
        { key: 'email', label: 'Email', type: 'email', value: user?.email },
        { key: 'role', label: 'Role', type: 'text', value: user?.role?.role_name },
        { key: 'department', label: 'Department', type: 'text', value: user?.department?.department_name },
        { key: 'store', label: 'Store', type: 'text', value: user?.store?.store_name },
      ]
    },
    {
      title: 'Notifications',
      icon: Bell,
      fields: [
        { key: 'notifications.email', label: 'Email Notifications', type: 'toggle' },
        { key: 'notifications.push', label: 'Push Notifications', type: 'toggle' },
        { key: 'notifications.reports', label: 'New Report Alerts', type: 'toggle' },
        { key: 'notifications.tasks', label: 'Task Assignments', type: 'toggle' },
        { key: 'notifications.approvals', label: 'Approval Requests', type: 'toggle' },
      ]
    },
    {
      title: 'Voice Dictation (Wispr Flow)',
      icon: Mic,
      fields: [
        { key: 'voice.wisprFlowEnabled', label: 'Enable Wispr Flow Integration', type: 'toggle', description: 'Allow voice dictation in text fields' },
        { key: 'voice.autoParse', label: 'Auto-parse with AI', type: 'toggle', description: 'Automatically analyze dictated text' },
        { key: 'voice.confirmBeforeSubmit', label: 'Confirm before submitting', type: 'toggle', description: 'Always show review screen before final submission' },
      ]
    },
    {
      title: 'Preferences',
      icon: Palette,
      fields: [
        { key: 'preferences.theme', label: 'Theme', type: 'select', options: ['light', 'dark', 'system'] },
        { key: 'preferences.language', label: 'Language', type: 'select', options: ['en', 'hi', 'te', 'ta'] },
        { key: 'preferences.timezone', label: 'Timezone', type: 'select', options: ['Asia/Kolkata', 'UTC', 'America/New_York'] },
        { key: 'preferences.dateFormat', label: 'Date Format', type: 'select', options: ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'] },
      ]
    },
    {
      title: 'Security',
      icon: Shield,
      fields: [
        { key: 'changePassword', label: 'Change Password', type: 'button', action: 'changePassword' },
        { key: 'twoFactor', label: 'Two-Factor Authentication', type: 'button', action: 'twoFactor' },
        { key: 'sessions', label: 'Active Sessions', type: 'button', action: 'sessions' },
      ]
    },
  ]

  const getNestedValue = (obj, path) => {
    return path.split('.').reduce((o, k) => o?.[k], obj)
  }

  const setNestedValue = (obj, path, value) => {
    const keys = path.split('.')
    const lastKey = keys.pop()
    const target = keys.reduce((o, k) => o[k] = o[k] || {}, obj)
    target[lastKey] = value
  }

  const handleChange = (path, value) => {
    setSettings(prev => {
      const newSettings = JSON.parse(JSON.stringify(prev))
      setNestedValue(newSettings, path, value)
      return newSettings
    })
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-secondary-900">Settings</h1>
        <p className="text-secondary-500">Manage your account preferences and application settings</p>
      </div>

      {/* Settings Sections */}
      {sections.map((section, sectionIndex) => (
        <div key={section.title} className="card">
          <div className="p-4 border-b border-secondary-200">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-secondary-900">
              <section.icon className="w-5 h-5 text-primary-600" />
              {section.title}
            </h2>
          </div>
          <div className="p-4 space-y-4">
            {section.fields.map((field, fieldIndex) => {
              const value = getNestedValue(settings, field.key)
              
              if (field.type === 'toggle') {
                return (
                  <div key={field.key} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-secondary-900">{field.label}</p>
                      {field.description && <p className="text-sm text-secondary-500">{field.description}</p>}
                    </div>
                    <button
                      onClick={() => handleChange(field.key, !value)}
                      className={`relative w-11 h-6 rounded-full transition-colors ${value ? 'bg-primary-600' : 'bg-secondary-300'}`}
                      role="switch"
                      aria-checked={value}
                    >
                      <span className={`absolute top-0.5 transition-transform ${value ? 'translate-x-5' : 'translate-x-0.5'} w-5 h-5 bg-white rounded-full shadow`} />
                    </button>
                  </div>
                )
              }
              
              if (field.type === 'select') {
                return (
                  <div key={field.key}>
                    <label className="label">{field.label}</label>
                    <select
                      value={value}
                      onChange={e => handleChange(field.key, e.target.value)}
                      className="input"
                    >
                      {field.options.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>
                )
              }
              
              if (field.type === 'button') {
                return (
                  <div key={field.key}>
                    <button className="btn-outline w-full justify-start">
                      {field.label}
                    </button>
                  </div>
                )
              }
              
              return (
                <div key={field.key}>
                  <label className="label">{field.label}</label>
                  <input
                    type={field.type}
                    value={value}
                    onChange={e => handleChange(field.key, e.target.value)}
                    className="input"
                    disabled={field.type !== 'text'}
                  />
                </div>
              )
            })}
          </div>
        </div>
      ))}

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-primary px-8"
        >
          {saving ? (
            <span className="flex items-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin" />
              Saving...
            </span>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Save Settings
            </>
          )}
        </button>
      </div>

      {/* Wispr Flow Help */}
      <div className="card p-6 bg-primary-50 border-primary-200">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-primary-800 mb-3">
          <Mic className="w-5 h-5" />
          Wispr Flow Integration Guide
        </h3>
        <div className="space-y-3 text-sm text-primary-700">
          <p><strong>How to use voice dictation in DukaanFlow:</strong></p>
          <ol className="list-decimal list-inside space-y-2">
            <li>Install <a href="https://wisprflow.ai" target="_blank" rel="noopener noreferrer" className="text-primary-600 underline">Wispr Flow desktop application</a> on your computer</li>
            <li>Open any report creation or text input screen in DukaanFlow</li>
            <li>Click the "Dictate" button or manually focus the text area</li>
            <li>Start speaking naturally — Wispr Flow will insert text in real-time</li>
            <li>Review and edit the transcribed text if needed</li>
            <li>Click "Analyze & Extract Information" to process with AI</li>
          </ol>
          <p className="pt-2 border-t border-primary-200">
            <strong>Supported Languages:</strong> English, Hindi, Telugu, Tamil, and mixed-language dictation
          </p>
          <p>
            <strong>Tips for best results:</strong> Speak clearly, mention product names and quantities slowly, use specific location references (e.g., "Aisle 6", "Dairy Section")
          </p>
        </div>
      </div>
    </div>
  )
}