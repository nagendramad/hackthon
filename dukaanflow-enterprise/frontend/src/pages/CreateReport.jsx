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
        setAiResult(res.data.extracted)
        setEditedExtraction({ ...res.data.extracted })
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
        description: description || editedExtraction.product || '',
        location: location || editedExtraction.location || '',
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
    if (extraction.missing_fields?.length) return extraction.missing_fields
    
    // Check based on report type
    switch (selectedType) {
      case 'goods_discrepancy':
        if (!extraction.product) missing.push('Product')
        if (!extraction.expected_quantity) missing.push('Expected Quantity')
        if (!extraction.received_quantity) missing.push('Received Quantity')
        if (!extraction.supplier_name) missing.push('Supplier Name')
        break
      case 'damage_report':
      case 'expiry_report':
        if (!extraction.product) missing.push('Product')
        if (!extraction.quantity) missing.push('Quantity')
        if (!extraction.location) missing.push('Location')
        break
      case 'maintenance_report':
        if (!extraction.equipment_name) missing.push('Equipment Name')
        if (!extraction.location) missing.push('Location')
        break
      case 'replenishment_request':
        if (!extraction.product) missing.push('Product')
        if (!extraction.location) missing.push('Location')
        break
    }
    return missing
  }

  const missingFields = getMissingFields(aiResult)
  const canConfirm = missingFields.length === 0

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
                    onChange={(e) => setSelectedType(e.target.value)}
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
                    onChange={(e) => setPriority(e.target.value)}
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
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-secondary-900">Review Extracted Information</h2>
              <span className={`badge ${aiResult.requires_confirmation ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                {aiResult.requires_confirmation ? 'Ready to Confirm' : 'Missing Fields'}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Original Text */}
              <div className="lg:col-span-2">
                <label className="label">Original Text</label>
                <div className="p-4 bg-secondary-50 rounded-lg border border-secondary-200">
                  <p className="text-sm text-secondary-700 whitespace-pre-wrap">{reportText}</p>
                </div>
              </div>

              {/* Extracted Fields */}
              <div className="space-y-4">
                {Object.entries(aiResult).map(([key, value]) => {
                  if (key === 'missing_fields' || key === 'requires_confirmation' || key === 'intent') return null
                  if (value === null || value === undefined || value === '') return null
                  
                  const label = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
                  return (
                    <div key={key}>
                      <label className="label">{label}</label>
                      <input
                        type="text"
                        value={editedExtraction[key] || value}
                        onChange={(e) => handleExtractionChange(key, e.target.value)}
                        className="input"
                        disabled={key === 'intent'}
                      />
                    </div>
                  )
                })}
              </div>

              {/* Missing Fields Alert */}
              {missingFields.length > 0 && (
                <div className="lg:col-span-2 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5" />
                    <div>
                      <p className="font-medium text-amber-800">Missing Required Information</p>
                      <p className="text-sm text-amber-700 mt-1">
                        Please provide: <strong>{missingFields.join(', ')}</strong>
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
              <div><strong>Location:</strong> {location || editedExtraction.location || 'Not specified'}</div>
              <div><strong>Description:</strong> {description || editedExtraction.product || 'Auto-generated from extraction'}</div>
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