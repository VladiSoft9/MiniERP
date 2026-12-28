import { useEffect, useState, useTransition, useCallback, useMemo } from 'react'
import {
  ClipboardList,
  Plus,
  RefreshCw,
  AlertCircle,
  Calendar,
  FileText,
  FilterX,
  X,
  CheckCircle2,
} from 'lucide-react'
import { fetchPurchaseOrders, updatePurchaseOrderStatus } from '../services/purchaseOrders'
import { formatCurrency, formatDate } from '../utils/formatters'
import { getPurchaseStatusConfig } from '../utils/purchaseOrderStatuses'
import PurchaseOrdersKpi from './PurchaseOrdersKpi'
import PurchaseOrdersFilters from './PurchaseOrdersFilters'
import NewPurchaseOrderForm from './NewPurchaseOrderForm'
import PurchaseOrderStatusSelector from './PurchaseOrderStatusSelector'
import ReceiptConfirmationModal from './ReceiptConfirmationModal'

function PurchaseOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState(null)
  const [updatingOrderId, setUpdatingOrderId] = useState(null)
  const [receiptConfirmOrder, setReceiptConfirmOrder] = useState(null)
  const [isConfirmingReceipt, setIsConfirmingReceipt] = useState(false)
  const [, startTransition] = useTransition()

  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState('date_desc')

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await fetchPurchaseOrders()
      startTransition(() => {
        setOrders(data)
      })
    } catch (err) {
      console.error(err)
      setError('Failed to load purchase orders. Please check your Supabase connection.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchPurchaseOrders()
      .then((data) => {
        if (!cancelled) {
          startTransition(() => {
            setOrders(data)
          })
          setError(null)
        }
      })
      .catch((err) => {
        console.error(err)
        if (!cancelled) {
          setError('Failed to load purchase orders. Please check your Supabase connection.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const handleStatusChange = useCallback(async (order, newStatus) => {
    if (!order || !order.id) return
    const oldStatus = order.status
    if (oldStatus === newStatus) return

    if (oldStatus === 'received') {
      setToastMessage({
        type: 'error',
        text: `Purchase order ${order.order_number} is already received and cannot be modified.`,
      })
      return
    }

    try {
      setUpdatingOrderId(order.id)
      const updatedOrder = await updatePurchaseOrderStatus(order.id, newStatus, oldStatus)

      startTransition(() => {
        setOrders((prev) => prev.map((o) => (o.id === order.id ? updatedOrder : o)))
      })

      const newLabel = getPurchaseStatusConfig(newStatus).label
      const uom = updatedOrder.item?.unit_of_measure || 'pcs'
      setToastMessage(
        newStatus === 'received'
          ? `Purchase order ${order.order_number} marked as Received (+${Number(updatedOrder.quantity).toLocaleString()} ${uom} recorded in inventory).`
          : `Purchase order ${order.order_number} status updated to "${newLabel}".`
      )
    } catch (err) {
      console.error(err)
      setToastMessage({
        type: 'error',
        text: err.message || 'Failed to update purchase order status. Please try again.',
      })
    } finally {
      setUpdatingOrderId(null)
    }
  }, [])

  const handleConfirmReceipt = useCallback(async () => {
    if (!receiptConfirmOrder) return
    try {
      setIsConfirmingReceipt(true)
      await handleStatusChange(receiptConfirmOrder, 'received')
      setReceiptConfirmOrder(null)
    } finally {
      setIsConfirmingReceipt(false)
    }
  }, [receiptConfirmOrder, handleStatusChange])

  const handleOrderCreated = useCallback((newOrder) => {
    startTransition(() => {
      setOrders((prev) => [newOrder, ...prev])
    })
    setToastMessage(`Purchase order ${newOrder.order_number} was successfully created!`)
  }, [])

  useEffect(() => {
    if (!toastMessage) return
    const timer = setTimeout(() => setToastMessage(null), 4000)
    return () => clearTimeout(timer)
  }, [toastMessage])

  const filteredOrders = useMemo(() => {
    return orders
      .filter((order) => {
        if (statusFilter !== 'all' && order.status !== statusFilter) return false

        if (searchTerm.trim()) {
          const query = searchTerm.toLowerCase().trim()
          const orderNum = (order.order_number || '').toLowerCase()
          const supplier = (order.supplier_name || '').toLowerCase()
          const itemName = (order.item?.name || '').toLowerCase()
          const itemCode = (order.item?.code || '').toLowerCase()

          return (
            orderNum.includes(query) ||
            supplier.includes(query) ||
            itemName.includes(query) ||
            itemCode.includes(query)
          )
        }

        return true
      })
      .sort((a, b) => {
        if (sortBy === 'value_desc') return Number(b.total_value || 0) - Number(a.total_value || 0)
        if (sortBy === 'value_asc') return Number(a.total_value || 0) - Number(b.total_value || 0)
        if (sortBy === 'date_asc') return new Date(a.order_date || 0) - new Date(b.order_date || 0)
        if (sortBy === 'delivery_asc') {
          const aDate = a.expected_delivery_date ? new Date(a.expected_delivery_date).getTime() : Infinity
          const bDate = b.expected_delivery_date ? new Date(b.expected_delivery_date).getTime() : Infinity
          return aDate - bDate
        }
        return new Date(b.order_date || 0) - new Date(a.order_date || 0)
      })
  }, [orders, searchTerm, statusFilter, sortBy])

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    statusFilter !== 'all' ||
    sortBy !== 'date_desc'

  const handleResetFilters = useCallback(() => {
    setSearchTerm('')
    setStatusFilter('all')
    setSortBy('date_desc')
  }, [])

  const filteredTotalValue = useMemo(
    () => filteredOrders.reduce((sum, o) => sum + Number(o.total_value || 0), 0),
    [filteredOrders]
  )

  const totalSpendValue = useMemo(
    () => orders.reduce((sum, o) => sum + Number(o.total_value || 0), 0),
    [orders]
  )

  return (
    <main className="mx-auto w-full px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-lg bg-[#193b35] text-white shadow-xs">
              <ClipboardList size={19} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Purchase Orders</h1>
          </div>
          <p className="text-sm text-slate-500">
            Track raw material supplier orders, inbound deliveries, and book received stock into inventory.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadOrders}
            disabled={loading}
            title="Refresh Purchase Orders"
            className="inline-flex h-9.5 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFormOpen(true)}
            className="inline-flex h-9.5 items-center gap-2 rounded-lg bg-[#193b35] px-4 text-xs font-semibold text-white shadow-xs hover:bg-[#234f47] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#193b35] cursor-pointer"
          >
            <Plus size={15} />
            <span>New Purchase Order</span>
          </button>
        </div>
      </div>

      {/* Notification */}
      {toastMessage && (
        <div
          className={`mb-6 flex items-center justify-between rounded-xl border p-4 text-sm shadow-sm animate-in fade-in duration-200 ${typeof toastMessage === 'object' && toastMessage.type === 'error'
            ? 'border-rose-200 bg-rose-50/90 text-rose-800'
            : 'border-emerald-200 bg-emerald-50/90 text-emerald-800'
            }`}
        >
          <div className="flex items-center gap-3">
            {typeof toastMessage === 'object' && toastMessage.type === 'error' ? (
              <AlertCircle size={18} className="shrink-0 text-rose-600" />
            ) : (
              <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
            )}
            <span className="font-medium">
              {typeof toastMessage === 'string' ? toastMessage : toastMessage.text}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="rounded-md p-1 hover:opacity-80 transition-opacity cursor-pointer"
            aria-label="Dismiss message"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/80 p-4 text-sm text-rose-800">
          <div className="flex items-center gap-3">
            <AlertCircle size={18} className="shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadOrders}
            className="rounded-md bg-rose-100 px-3 py-1 text-xs font-medium text-rose-900 hover:bg-rose-200 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      <PurchaseOrdersKpi orders={orders} loading={loading} />

      <PurchaseOrdersFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        sortBy={sortBy}
        onSortByChange={setSortBy}
        onResetFilters={handleResetFilters}
        totalCount={orders.length}
        filteredCount={filteredOrders.length}
      />

      {/* Orders Table */}
      <section
        aria-label="Purchase Orders Table"
        className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
      >
        <div className="overflow-x-auto touch-pan-x">
          <table className="w-full min-w-[860px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <th scope="col" className="px-5 py-3.5">PO #</th>
                <th scope="col" className="px-5 py-3.5">Supplier</th>
                <th scope="col" className="px-5 py-3.5">Raw Material</th>
                <th scope="col" className="px-5 py-3.5 text-right">Quantity</th>
                <th scope="col" className="px-5 py-3.5 text-right">Unit Price</th>
                <th scope="col" className="px-5 py-3.5 text-right">Total Value</th>
                <th scope="col" className="px-5 py-3.5">Dates</th>
                <th scope="col" className="px-5 py-3.5">
                  <div className="flex items-center gap-1.5">
                    <span>Status</span>
                    <span className="font-sans text-[10px] font-normal lowercase tracking-normal text-slate-400 hidden sm:inline">
                      (click to update)
                    </span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading && orders.length === 0 ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-5 py-4"><div className="h-4 w-24 rounded-sm bg-slate-200" /></td>
                    <td className="px-5 py-4"><div className="h-4 w-32 rounded-sm bg-slate-200" /></td>
                    <td className="px-5 py-4"><div className="h-4 w-40 rounded-sm bg-slate-200" /></td>
                    <td className="px-5 py-4 text-right"><div className="ml-auto h-4 w-12 rounded-sm bg-slate-200" /></td>
                    <td className="px-5 py-4 text-right"><div className="ml-auto h-4 w-16 rounded-sm bg-slate-200" /></td>
                    <td className="px-5 py-4 text-right"><div className="ml-auto h-4 w-20 rounded-sm bg-slate-200" /></td>
                    <td className="px-5 py-4"><div className="h-4 w-24 rounded-sm bg-slate-200" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-20 rounded-full bg-slate-200" /></td>
                  </tr>
                ))
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-16 text-center">
                    <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                      <FileText size={24} />
                    </div>
                    <h3 className="mt-3 text-sm font-semibold text-slate-800">No purchase orders found</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      There are currently no purchase orders in your database.
                    </p>
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-16 text-center">
                    <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                      <FilterX size={24} />
                    </div>
                    <h3 className="mt-3 text-sm font-semibold text-slate-800">No matching orders found</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      No purchase orders match your current filter or search criteria.
                    </p>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
                    >
                      <X size={13} />
                      <span>Reset Filters</span>
                    </button>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const item = order.item || {}
                  const uom = item.unit_of_measure || 'pcs'

                  return (
                    <tr key={order.id} className="transition-colors hover:bg-[#f7faf5]/80">
                      <td className="px-5 py-4 font-mono text-xs font-semibold text-[#193b35]">
                        <span className="rounded-md bg-slate-100/90 px-2 py-1 text-slate-900 ring-1 ring-slate-200/60">
                          {order.order_number}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-800">
                            {order.supplier_name ? order.supplier_name.charAt(0).toUpperCase() : 'S'}
                          </div>
                          <span className="font-medium text-slate-900">{order.supplier_name}</span>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="font-medium text-slate-900">{item.name || 'Unknown Material'}</div>
                        <div className="font-mono text-xs text-slate-400">{item.code || '—'}</div>
                      </td>

                      <td className="px-5 py-4 text-right font-medium text-slate-800">
                        {Number(order.quantity).toLocaleString()}{' '}
                        <span className="text-xs text-slate-400">{uom}</span>
                      </td>

                      <td className="px-5 py-4 text-right font-mono text-xs text-slate-600">
                        {formatCurrency(order.unit_price)}
                      </td>

                      <td className="px-5 py-4 text-right font-mono text-sm font-bold text-[#193b35]">
                        {formatCurrency(order.total_value)}
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-500">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <Calendar size={13} className="text-slate-400" />
                          <span>{formatDate(order.order_date)}</span>
                        </div>
                        {order.expected_delivery_date && (
                          <div className="mt-0.5 text-[11px] text-slate-400">
                            ETA: {formatDate(order.expected_delivery_date)}
                          </div>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <PurchaseOrderStatusSelector
                          order={order}
                          onStatusChange={handleStatusChange}
                          onRequestReceiptConfirm={(targetOrder) => setReceiptConfirmOrder(targetOrder)}
                          isUpdating={updatingOrderId === order.id}
                        />
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Summary */}
        {orders.length > 0 && (
          <div className="flex flex-col gap-2 border-t border-slate-200/80 bg-slate-50/50 px-5 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <span>
              Showing <strong className="text-slate-700">{filteredOrders.length}</strong> of{' '}
              <strong className="text-slate-700">{orders.length}</strong> purchase{' '}
              {orders.length > 1 ? 'orders' : 'order'}
            </span>
            <div className="flex items-center gap-4">
              <span>
                {hasActiveFilters ? 'Filtered PO Value: ' : 'Total PO Value: '}
                <strong className="font-mono font-semibold text-[#193b35]">
                  {formatCurrency(filteredTotalValue)}
                </strong>
                {hasActiveFilters && (
                  <span className="ml-1 text-slate-400">
                    (Total: {formatCurrency(totalSpendValue)})
                  </span>
                )}
              </span>
            </div>
          </div>
        )}
      </section>

      {isFormOpen && (
        <NewPurchaseOrderForm
          onClose={() => setIsFormOpen(false)}
          onOrderCreated={handleOrderCreated}
          existingOrders={orders}
        />
      )}

      {receiptConfirmOrder && (
        <ReceiptConfirmationModal
          order={receiptConfirmOrder}
          onConfirm={handleConfirmReceipt}
          onCancel={() => setReceiptConfirmOrder(null)}
          isConfirming={isConfirmingReceipt}
        />
      )}
    </main>
  )
}

export default PurchaseOrders
