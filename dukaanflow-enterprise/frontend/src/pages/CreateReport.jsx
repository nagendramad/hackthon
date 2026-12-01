import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { 
  Mic, 
  MicOff, 
  Send, 
  Loader2, 
  AlertCircle, 
  CheckCircle,
  X,
  FileText,
  Trash2,
  Eye,
  Edit,
} from 'lucide-react'
import toast from 'react-hot-toast'

const reportTypes = [
  { value: 'goods_discrepancy', label: 'Goods Receiving Discrepancy' },
  { value: 'damage_report', label: 'Damaged Products' },
  { value: 'expiry_report', label: 'Expired Products' },
  { value: 'maintenance_report', label: 'Equipment Maintenance' },
  { value: 'replenishment_request', label: 'Shelf Replenishment' },
  { value: 'general_issue', label: 'General Operational Issue' },
]

const priorities = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'critical', label: 'Critical' },
]

export default function CreateReport() {
  const navigate = useNavigate()
  const textareaRef = useRef(null)
  
  const [step, setStep] = useState(1) // 1: input, 2: review, 3: confirm
  const [reportText, setReportText] = useState('')
  const [selectedType, setSelectedType] = useState('general_issue')
  const [priority, setPriority] = useState('normal')
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')
  
  const [aiResult, setAiResult] = useState(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  
  const [editedExtraction, setEditedExtraction] = useState({})

  const handleVoiceDictation = () => {
    // Focus the textarea for Wispr Flow dictation
    textareaRef.current?.focus()
    toast.success('Textarea focused — start dictating with Wispr Flow')
  }

  const parseWithAI = async () => {
    if (!reportText.trim()) {
      toast.error('Please enter or dictate a report first')
      return
    }
    
    setAiLoading(true)
    try {
      const res = await api.post('/ai/parse-report', { text: reportText })
      if (res.data.success) {
        const extracted = res.data.extracted || {}
        setAiResult(extracted)
        setEditedExtraction({ ...extracted })
        if (reportTypes.some(type => type.value === extracted.intent)) setSelectedType(extracted.intent)
        if (priorities.some(item => item.value === extracted.priority)) setPriority(extracted.priority)
        if (extracted.location) setLocation(extracted.location)
        setStep(2)
        toast.success('AI analysis complete — review the extracted information')
      } else {
        toast.error(res.data.error || 'AI processing failed')
      }
    } catch (error) {
      toast.error('Failed to process with AI')
    } finally {
      setAiLoading(false)
    }
  }

  const handleExtractionChange = (key, value) => {
    setEditedExtraction(prev => ({ ...prev, [key]: value }))
  }

  const handleTypeChange = value => {
    setSelectedType(value)
    setEditedExtraction(prev => ({ ...prev, intent: value }))
  }

  const handlePriorityChange = value => {
    setPriority(value)
    setEditedExtraction(prev => ({ ...prev, priority: value }))
  }

  const goBack = () => {
    if (step === 2) {
      setStep(1)
    } else if (step === 3) {
      setStep(2)
    }
  }

  const submitReport = async () => {
    setSubmitting(true)
    try {
      const reportData = {
        report_type: selectedType,
        original_text: reportText,
        description: description || editedExtraction.issue_description || editedExtraction.product || reportText,
        location: editedExtraction.location || location || '',
        priority,
        extracted_data: JSON.stringify(editedExtraction),
      }
      
      const res = await api.post('/reports', reportData)
      toast.success('Report submitted successfully!')
      navigate(`/reports/${res.data.id}`)
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit report')
    } finally {
      setSubmitting(false)
    }
  }

  const resetForm = () => {
    setStep(1)
    setReportText('')
    setSelectedType('general_issue')
    setPriority('normal')
    setLocation('')
    setDescription('')
    setAiResult(null)
    setEditedExtraction({})
  }

  const getMissingFields = (extraction) => {
    if (!extraction) return []
    const missing = []
    const isBlank = value => value === null || value === undefined || String(value).trim() === ''

    switch (selectedType) {
      case 'goods_discrepancy':
        if (isBlank(extraction.product)) missing.push('product')
        if (isBlank(extraction.expected_quantity)) missing.push('expected_quantity')
        if (isBlank(extraction.received_quantity)) missing.push('received_quantity')
        if (isBlank(extraction.supplier_name)) missing.push('supplier_name')
        break
      case 'damage_report':
      case 'expiry_report':
        if (isBlank(extraction.product)) missing.push('product')
        if (isBlank(extraction.quantity)) missing.push('quantity')
        if (isBlank(extraction.location)) missing.push('location')
        break
      case 'maintenance_report':
        if (isBlank(extraction.equipment_name)) missing.push('equipment_name')
        if (isBlank(extraction.location)) missing.push('location')
        break
      case 'replenishment_request':
        if (isBlank(extraction.product)) missing.push('product')
        if (isBlank(extraction.location)) missing.push('location')
        break
    }
    return missing
  }

  const missingFields = getMissingFields(editedExtraction)
  const canConfirm = missingFields.length === 0
  const extractionFields = ['product', 'quantity', 'unit', 'expected_quantity', 'received_quantity', 'supplier_name', 'invoice_number', 'equipment_name', 'issue_description', 'location', 'issue_type', 'department']
  const reviewFields = [...new Set([...extractionFields.filter(key => editedExtraction[key] !== undefined && editedExtraction[key] !== null), ...missingFields])]
  const fieldLabel = key => key.replace(/_/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase())
  const sourceEvidence = value => {
    const candidate = String(value ?? '').trim()
    if (!candidate) return null
    const index = reportText.toLocaleLowerCase().indexOf(candidate.toLocaleLowerCase())
    return index < 0 ? null : reportText.slice(index, index + candidate.length)
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Progress Indicator */}
      <div className="flex items-center justify-between">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              step >= s ? 'bg-primary-600 text-white' : 'bg-secondary-200 text-secondary-500'
            }`}>
              {s}
            </div>
            {s < 3 && <div className={`w-16 h-1 mx-2 ${step > s ? 'bg-primary-600' : 'bg-secondary-200'}`} />}
          </div>
        ))}
      </div>

      <div className="card p-6">
        {/* Step 1: Voice/Text Input */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-secondary-900 mb-2">Describe the Issue</h2>
              <p className="text-secondary-500">Use Wispr Flow voice dictation or type manually</p>
            </div>

            <div className="space-y-4">
              <div className="relative">
                <textarea
                  ref={textareaRef}
                  value={reportText}
                  onChange={(e) => setReportText(e.target.value)}
                  rows={6}
                  className="input resize-none"
                  placeholder="Describe what happened... e.g. 'We received 50 cartons of cooking oil but invoice says 55. Five cartons missing from supplier ABC.'"
                />
                <div className="absolute bottom-2 right-2 flex gap-1">
                  <button
                    type="button"
                    onClick={handleVoiceDictation}
                    className="btn-secondary text-sm"
                    disabled={aiLoading}
                  >
                    <Mic className="w-4 h-4 mr-1" />
                    Dictate
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportText('')}
                    className="btn-outline text-sm"
                    disabled={!reportText}
                  >
                    <Trash2 className="w-4 h-4 mr-1" />
                    Clear
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="label">Report Category</label>
                  <select
                    value={selectedType}
                    onChange={(e) => handleTypeChange(e.target.value)}
                    className="input"
                  >
                    {reportTypes.map(t => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => handlePriorityChange(e.target.value)}
                    className="input"
                  >
                    {priorities.map(p => (
                      <option key={p.value} value={p.value}>{p.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Location (optional)</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="input"
                    placeholder="Aisle 6, Dairy Section, etc."
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-secondary-200">
              <button
                onClick={parseWithAI}
                disabled={!reportText.trim() || aiLoading}
                className="btn-primary w-full py-3"
              >
                {aiLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Analyzing with AI...
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <FileText className="w-5 h-5" />
                    Analyze & Extract Information
                  </span>
                )}
              </button>
            </div>

            {/* Wispr Flow Help */}
            <div className="p-4 bg-primary-50 border border-primary-200 rounded-lg">
              <div className="flex items-start gap-3">
                <Mic className="w-5 h-5 text-primary-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-primary-800">Using Wispr Flow for Voice Dictation</p>
                  <ol className="text-sm text-primary-700 mt-2 space-y-1 list-decimal list-inside">
                    <li>Install Wispr Flow desktop application</li>
                    <li>Click "Dictate" button above to focus the text area</li>
                    <li>Start speaking — Wispr Flow inserts text automatically</li>
                    <li>Review and edit the dictated text if needed</li>
                    <li>Click "Analyze & Extract Information" to process</li>
                  </ol>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: AI Extraction Review */}
        {step === 2 && aiResult && (
          <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-semibold text-secondary-900">Review the report details</h2>
                <p className="mt-1 text-sm text-secondary-500">Check each suggestion against the original description. Missing or uncertain details are highlighted.</p>
              </div>
              <span className={`badge ${canConfirm ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                {canConfirm ? 'Ready to confirm' : `${missingFields.length} detail${missingFields.length === 1 ? '' : 's'} needed`}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Original Text */}
              <div className="lg:sticky lg:top-20">
                <label className="label">Original description</label>
                <div className="rounded-xl border border-secondary-200 bg-secondary-50 p-4">
                  <p className="text-sm leading-6 text-secondary-700 whitespace-pre-wrap">{reportText}</p>
                  <p className="mt-3 border-t border-secondary-200 pt-3 text-xs text-secondary-500">Use this as the source of truth while reviewing AI suggestions.</p>
                </div>
              </div>

              {/* Extracted Fields */}
              <div className="space-y-4">
                <div className="rounded-xl border border-secondary-200 bg-secondary-50 p-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label">Report category</label>
                      <select value={selectedType} onChange={e => handleTypeChange(e.target.value)} className="input bg-white">
                        {reportTypes.map(type => <option key={type.value} value={type.value}>{type.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="label">Priority</label>
                      <select value={priority} onChange={e => handlePriorityChange(e.target.value)} className="input bg-white">
                        {priorities.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-secondary-200 p-4">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <h3 className="font-semibold text-secondary-900">Suggested details</h3>
                    <span className="text-xs text-secondary-500">Editable before submission</span>
                  </div>
                  {reviewFields.length === 0 && <p className="text-sm text-secondary-500">No structured fields were detected. Add a description below.</p>}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {reviewFields.map(key => {
                      const value = editedExtraction[key] ?? ''
                      const evidence = sourceEvidence(value)
                      const needsReview = missingFields.includes(key) || aiResult?.missing_fields?.includes(key) || (String(value).trim() && !evidence)
                      return (
                        <div key={key} className={needsReview ? 'rounded-lg bg-amber-50 p-3 ring-1 ring-amber-200' : ''}>
                          <label className="label flex flex-wrap items-center justify-between gap-2">
                            <span>{fieldLabel(key)}</span>
                            {needsReview && <span className="text-xs font-medium text-amber-700">Needs review</span>}
                          </label>
                          <input
                            type="text"
                            value={value}
                            onChange={(e) => handleExtractionChange(key, e.target.value)}
                            className={`input ${needsReview ? 'border-amber-300 bg-white focus:ring-amber-400' : ''}`}
                            placeholder={`Add ${fieldLabel(key).toLowerCase()}`}
                          />
                          <p className={`mt-1 text-xs ${evidence ? 'text-green-700' : 'text-amber-700'}`}>
                            {evidence ? `Source match: “${evidence}”` : 'No exact source match. Confirm this detail before submitting.'}
                          </p>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Missing Fields Alert */}
              {missingFields.length > 0 && (
                <div className="lg:col-span-2 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5" />
                    <div>
                      <p className="font-medium text-amber-800">Missing Required Information</p>
                      <p className="text-sm text-amber-700 mt-1">
                        Please add: <strong>{missingFields.map(fieldLabel).join(', ')}</strong>
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Description */}
              <div className="lg:col-span-2">
                <label className="label">Additional Description (optional)</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="input resize-none"
                  placeholder="Add any additional context..."
                />
              </div>
            </div>

            <div className="flex gap-4 pt-4 border-t border-secondary-200">
              <button onClick={goBack} className="btn-outline flex-1">Back</button>
              <button
                onClick={() => setStep(3)}
                disabled={!canConfirm}
                className="btn-primary flex-1"
              >
                {canConfirm ? 'Confirm & Submit' : 'Fix Missing Fields First'}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Final Confirmation */}
        {step === 3 && (
          <div className="space-y-6 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-xl font-semibold text-secondary-900">Ready to Submit</h2>
            <p className="text-secondary-500">Please confirm the report details before submitting</p>

            <div className="p-4 bg-secondary-50 rounded-lg text-left space-y-3">
              <div><strong>Type:</strong> {reportTypes.find(t => t.value === selectedType)?.label}</div>
              <div><strong>Priority:</strong> {priority}</div>
              <div><strong>Location:</strong> {editedExtraction.location || location || 'Not specified'}</div>
              <div><strong>Description:</strong> {description || editedExtraction.issue_description || editedExtraction.product || reportText || 'No description'}</div>
              <div><strong>Details checked:</strong> {reviewFields.filter(key => editedExtraction[key]).map(fieldLabel).join(', ') || 'General issue details'}</div>
            </div>

            <div className="flex gap-4">
              <button onClick={goBack} className="btn-outline flex-1">Edit</button>
              <button
                onClick={submitReport}
                disabled={submitting}
                className="btn-primary flex-1"
              >
                {submitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Submitting...
                  </span>
                ) : (
                  'Submit Report'
                )}
              </button>
            </div>

            <button
              onClick={resetForm}
              className="text-sm text-secondary-500 hover:text-secondary-700"
            >
              Create another report
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
