import { useEffect } from 'react'
import {
  X,
  Warehouse,
  Factory,
  Truck,
  ShoppingCart,
  Calendar,
  Building2,
  ArrowRight,
} from 'lucide-react'
import { formatCurrency, formatDate } from '../utils/formatters'

function InventoryDetailModal({ isOpen, onClose, item = null }) {

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen || !item) return null

  const uom = item.unit_of_measure || 'pcs'
  const productionOrders = item.productionOrders || []
  const purchaseOrders = item.purchaseOrders || []
  const salesOrders = item.salesOrders || []

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inventory-detail-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in zoom-in-95 duration-150 flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 relative border-b border-[#193b35]/20 bg-[#193b35] px-5 py-4 sm:px-6 sm:py-5 text-white">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#d4e8a8] via-[#e69c78] to-transparent" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#d4e8a8] shadow-inner">
                <Warehouse size={20} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2
                    id="inventory-detail-modal-title"
                    className="text-base sm:text-lg font-bold text-white tracking-tight truncate"
                  >
                    {item.name}
                  </h2>
                  <span className="rounded-md bg-[#d4e8a8]/20 px-2 py-0.5 font-mono text-xs font-semibold text-[#d4e8a8]">
                    {item.code}
                  </span>
                </div>
                <p className="text-xs text-[#b8c9bd] truncate mt-0.5">
                  Item inventory details
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="size-8.5 shrink-0 flex items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-slate-800">
          {/* Item At-A-Glance Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* On Hand Stock */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                On Hand Stock
              </span>
              <p className="mt-1 font-mono text-lg font-bold text-slate-900">
                {Number(item.stockQty).toLocaleString()} <span className="text-xs font-normal text-slate-500">{uom}</span>
              </p>
              <div className="mt-1">
                {item.isOutOfStock ? (
                  <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-1.5 py-0.2 text-[10px] font-bold text-rose-700">
                    Zero Stock
                  </span>
                ) : item.isLowStock ? (
                  <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.2 text-[10px] font-bold text-amber-800">
                    Low Stock
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-1.5 py-0.2 text-[10px] font-bold text-emerald-800">
                    In Stock
                  </span>
                )}
              </div>
            </div>

            {/* Standard Cost */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Standard Cost
              </span>
              <p className="mt-1 font-mono text-lg font-bold text-slate-900">
                {formatCurrency(item.standard_cost)}
              </p>
              <span className="text-[10px] text-slate-400 mt-1 block">per {uom}</span>
            </div>

            {/* Total Valuation */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Total Valuation
              </span>
              <p className="mt-1 font-mono text-lg font-bold text-[#193b35]">
                {formatCurrency(item.stockValue)}
              </p>
              <span className="text-[10px] text-slate-400 mt-1 block">
                {item.isHighValue ? '★ High Value Asset' : 'Catalog inventory'}
              </span>
            </div>

            {/* Projected Net */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Net Projected
              </span>
              <p
                className={`mt-1 font-mono text-lg font-bold ${item.projectedQty < 0 ? 'text-rose-600' : 'text-slate-900'
                  }`}
              >
                {Number(item.projectedQty).toLocaleString()}{' '}
                <span className="text-xs font-normal text-slate-500">{uom}</span>
              </p>
              <span className="text-[10px] text-slate-400 mt-1 block">
                (Stock + In - Out)
              </span>
            </div>
          </div>

          {/* Flow Balance Summary Banner */}
          <div className="rounded-xl border border-slate-200/90 bg-[#f7faf5] p-4 text-xs">
            <div className="flex items-center justify-between font-semibold text-slate-800 mb-2">
              <span>Inventory Pipeline Balance</span>
              <span className="text-[11px] text-slate-500 font-normal">Active commitments</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-slate-600">
              <div className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-slate-400" />
                <span>On Hand: <strong>{Number(item.stockQty).toLocaleString()}</strong></span>
              </div>
              <span className="text-slate-300 font-bold">+</span>
              <div className="flex items-center gap-1.5">
                <Factory size={13} className="text-amber-600" />
                <span>To Produce: <strong className="text-amber-700">{Number(item.onProductionQty).toLocaleString()}</strong></span>
              </div>
              <span className="text-slate-300 font-bold">+</span>
              <div className="flex items-center gap-1.5">
                <Truck size={13} className="text-sky-600" />
                <span>To Receive: <strong className="text-sky-700">{Number(item.onPurchaseQty).toLocaleString()}</strong></span>
              </div>
              <span className="text-slate-300 font-bold">-</span>
              <div className="flex items-center gap-1.5">
                <ShoppingCart size={13} className="text-[#8f4724]" />
                <span>To Deliver: <strong className="text-[#8f4724]">{Number(item.onSalesQty).toLocaleString()}</strong></span>
              </div>
              <ArrowRight size={13} className="text-slate-400" />
              <div className="font-bold text-slate-900">
                Net: {Number(item.projectedQty).toLocaleString()} {uom}
              </div>
            </div>
          </div>

          {/* Linked Production Orders */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                <Factory size={15} className="text-amber-600" />
                <span>Production Orders (Work Orders)</span>
                <span className="rounded-full bg-amber-100 text-amber-800 px-2 py-0.2 text-[10px] font-semibold">
                  {productionOrders.length}
                </span>
              </div>
              <span className="text-[11px] font-mono text-amber-700 font-semibold">
                Total to produce: {Number(item.onProductionQty).toLocaleString()} {uom}
              </span>
            </div>

            {productionOrders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                No active production orders for this item.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden text-xs">
                {productionOrders.map((wo) => (
                  <div key={wo.id} className="flex items-center justify-between p-3 hover:bg-slate-50 transition-colors">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900">{wo.order_number}</span>
                        <span className="rounded bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.2 text-[10px] font-medium capitalize">
                          {wo.status?.replace('_', ' ')}
                        </span>
                      </div>
                      {wo.notes && <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{wo.notes}</p>}
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-slate-900">
                        {Number(wo.remaining_qty || wo.quantity_planned).toLocaleString()} {uom}
                      </div>
                      {wo.due_date && (
                        <div className="text-[10px] text-slate-400 flex items-center justify-end gap-1 mt-0.5">
                          <Calendar size={10} />
                          <span>Due: {formatDate(wo.due_date)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Linked Purchase Orders */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                <Truck size={15} className="text-sky-600" />
                <span>Purchase Orders (Inbound Deliveries)</span>
                <span className="rounded-full bg-sky-100 text-sky-800 px-2 py-0.2 text-[10px] font-semibold">
                  {purchaseOrders.length}
                </span>
              </div>
              <span className="text-[11px] font-mono text-sky-700 font-semibold">
                Total to receive: {Number(item.onPurchaseQty).toLocaleString()} {uom}
              </span>
            </div>

            {purchaseOrders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                No open purchase orders for this item.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden text-xs">
                {purchaseOrders.map((po) => (
                  <div key={po.id} className="flex items-center justify-between p-3 hover:bg-slate-50 transition-colors">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900">{po.order_number}</span>
                        <span className="rounded bg-sky-50 text-sky-700 border border-sky-200 px-1.5 py-0.2 text-[10px] font-medium capitalize">
                          {po.status?.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                        <Building2 size={11} className="text-slate-400" />
                        <span>Supplier: {po.supplier_name}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-slate-900">
                        {Number(po.quantity).toLocaleString()} {uom}
                      </div>
                      {po.expected_delivery_date && (
                        <div className="text-[10px] text-slate-400 flex items-center justify-end gap-1 mt-0.5">
                          <Calendar size={10} />
                          <span>Expected: {formatDate(po.expected_delivery_date)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Linked Sales Orders */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                <ShoppingCart size={15} className="text-[#8f4724]" />
                <span>Sales Orders (Customer Commitments)</span>
                <span className="rounded-full bg-orange-100 text-[#8f4724] px-2 py-0.2 text-[10px] font-semibold">
                  {salesOrders.length}
                </span>
              </div>
              <span className="text-[11px] font-mono text-[#8f4724] font-semibold">
                Total to deliver: {Number(item.onSalesQty).toLocaleString()} {uom}
              </span>
            </div>

            {salesOrders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                No active sales orders for this item.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden text-xs">
                {salesOrders.map((so) => (
                  <div key={so.id} className="flex items-center justify-between p-3 hover:bg-slate-50 transition-colors">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900">{so.order_number}</span>
                        <span className="rounded bg-emerald-50 text-emerald-800 border border-emerald-200 px-1.5 py-0.2 text-[10px] font-medium capitalize">
                          {so.status?.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Client: <strong className="text-slate-700">{so.customer_name}</strong>
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-slate-900">
                        {Number(so.quantity).toLocaleString()} {uom}
                      </div>
                      {so.delivery_date && (
                        <div className="text-[10px] text-slate-400 flex items-center justify-end gap-1 mt-0.5">
                          <Calendar size={10} />
                          <span>Ship due: {formatDate(so.delivery_date)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-slate-100 bg-slate-50/50 px-6 py-4 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9.5 items-center rounded-xl bg-[#193b35] px-5 text-xs font-semibold text-white shadow-xs hover:bg-[#234f47] transition-all cursor-pointer"
          >
            Exit
          </button>
        </div>
      </div>
    </div>
  )
}

export default InventoryDetailModal
