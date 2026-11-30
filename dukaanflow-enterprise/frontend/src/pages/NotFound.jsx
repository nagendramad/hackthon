import { Link } from 'react-router-dom'
import { Home, Search, AlertCircle } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-secondary-50 px-4">
      <div className="text-center">
        <div className="w-24 h-24 bg-secondary-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <AlertCircle className="w-12 h-12 text-secondary-400" />
        </div>
        <h1 className="text-4xl font-bold text-secondary-900 mb-2">404</h1>
        <h2 className="text-xl text-secondary-600 mb-4">Page Not Found</h2>
        <p className="text-secondary-500 mb-8 max-w-md mx-auto">
          The page you're looking for doesn't exist or has been moved. 
          Let's get you back on track.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link to="/dashboard" className="btn-primary">
            <Home className="w-4 h-4 mr-2" />
            Go to Dashboard
          </Link>
          <Link to="/reports" className="btn-outline">
            <Search className="w-4 h-4 mr-2" />
            Browse Reports
          </Link>
        </div>
      </div>
    </div>
  )
}