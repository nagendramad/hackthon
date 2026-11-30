import { useState, useEffect } from 'react'
import api from '../services/api'
import { 
  Plus, 
  Search, 
  Filter, 
  Package, 
  Edit, 
  Trash2,
  Tag,
  Barcode,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { TableSkeleton } from '../components/Skeleton'

export default function Products() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0, total_pages: 0 })
  const [filters, setFilters] = useState({ search: '', category: '' })
  const [filterOpen, setFilterOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [editProduct, setEditProduct] = useState(null)
  const [formData, setFormData] = useState({
    product_name: '',
    sku: '',
    category: '',
    unit: '',
    store_id: 1,
    status: 'active',
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetchProducts()
  }, [pagination.page, filters])

  const fetchProducts = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: pagination.page,
        page_size: pagination.page_size,
        ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
      })
      const res = await api.get(`/products?${params}`)
      setProducts(res.data.items)
      setPagination(prev => ({ ...prev, total: res.data.total, total_pages: res.data.total_pages }))
    } catch (error) {
      toast.error('Failed to load products')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (editProduct) {
        await api.patch(`/products/${editProduct.id}`, formData)
        toast.success('Product updated')
      } else {
        await api.post('/products', formData)
        toast.success('Product created')
      }
      setCreateOpen(false)
      setEditProduct(null)
      setFormData({ product_name: '', sku: '', category: '', unit: '', store_id: 1, status: 'active' })
      fetchProducts()
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save product')
    } finally {
      setSubmitting(false)
    }
  }

  const openEdit = (product) => {
    setEditProduct(product)
    setFormData({
      product_name: product.product_name,
      sku: product.sku,
      category: product.category,
      unit: product.unit,
      store_id: product.store_id,
      status: product.status,
    })
    setCreateOpen(true)
  }

  const openCreate = () => {
    setEditProduct(null)
    setFormData({ product_name: '', sku: '', category: '', unit: '', store_id: 1, status: 'active' })
    setCreateOpen(true)
  }

  const handleDelete = async (productId) => {
    if (!confirm('Are you sure you want to deactivate this product?')) return
    try {
      await api.patch(`/products/${productId}`, { status: 'inactive' })
      toast.success('Product deactivated')
      fetchProducts()
    } catch (error) {
      toast.error('Failed to deactivate product')
    }
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleDateString()
  }

  const statusColors = {
    active: 'bg-green-100 text-green-700',
    inactive: 'bg-red-100 text-red-700',
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Product Catalogue</h1>
          <p className="text-secondary-500">Manage store products and inventory items</p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="w-4 h-4 mr-2" />
          Add Product
        </button>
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
          <div className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="label">Search</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
                  <input type="text" placeholder="Search products..." value={filters.search} onChange={e => { setFilters({...filters, search: e.target.value}); setPagination({...pagination, page: 1}) }} className="input pl-10" />
                </div>
              </div>
              <div>
                <label className="label">Category</label>
                <input type="text" placeholder="Category" value={filters.category} onChange={e => { setFilters({...filters, category: e.target.value}); setPagination({...pagination, page: 1}) }} className="input" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Products Table */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-secondary-50 border-b border-secondary-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Product</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">SKU</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Category</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Unit</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Added</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-200">
              {loading ? (
                <TableSkeleton rows={5} columns={7} />
              ) : products.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-secondary-500"><Package className="w-12 h-12 mx-auto mb-3 text-secondary-300" /><p>No products found</p></td></tr>
              ) : (
                products.map(product => (
                  <tr key={product.id} className="hover:bg-secondary-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                          <Package className="w-4 h-4 text-primary-600" />
                        </div>
                        <div>
                          <p className="font-medium text-secondary-900">{product.product_name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-sm text-secondary-600">{product.sku || '—'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="badge bg-secondary-100 text-secondary-700">{product.category || '—'}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-secondary-600">{product.unit || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${statusColors[product.status]}`}>{product.status}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-secondary-500">{formatDate(product.created_at)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button onClick={() => openEdit(product)} className="p-2 hover:bg-secondary-100 rounded-lg" title="Edit">
                          <Edit className="w-4 h-4" />
                        </button>
                        {product.status === 'active' && (
                          <button onClick={() => handleDelete(product.id)} className="p-2 hover:bg-red-50 text-red-600 rounded-lg" title="Deactivate">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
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

      {/* Create/Edit Modal */}
      {createOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-secondary-200 flex items-center justify-between">
              <h2 className="text-xl font-semibold">{editProduct ? 'Edit Product' : 'Create Product'}</h2>
              <button onClick={() => { setCreateOpen(false); setEditProduct(null); setFormData({ product_name: '', sku: '', category: '', unit: '', store_id: 1, status: 'active' }) }} className="p-2 hover:bg-secondary-100 rounded-lg"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="label">Product Name</label>
                <input type="text" value={formData.product_name} onChange={e => setFormData({...formData, product_name: e.target.value})} className="input" required />
              </div>
              <div>
                <label className="label">SKU</label>
                <input type="text" value={formData.sku} onChange={e => setFormData({...formData, sku: e.target.value})} className="input" placeholder="Auto-generated if empty" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Category</label>
                  <input type="text" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="input" placeholder="Grocery, Dairy, Produce, etc." />
                </div>
                <div>
                  <label className="label">Unit</label>
                  <input type="text" value={formData.unit} onChange={e => setFormData({...formData, unit: e.target.value})} className="input" placeholder="kg, pcs, bottles, etc." />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Store ID</label>
                  <input type="number" value={formData.store_id} onChange={e => setFormData({...formData, store_id: parseInt(e.target.value)})} className="input" required />
                </div>
                <div>
                  <label className="label">Status</label>
                  <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} className="input">
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-4 pt-4 border-t border-secondary-200">
                <button type="button" onClick={() => { setCreateOpen(false); setEditProduct(null); setFormData({ product_name: '', sku: '', category: '', unit: '', store_id: 1, status: 'active' }) }} className="btn-outline flex-1">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1">{submitting ? 'Saving...' : (editProduct ? 'Update' : 'Create')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}