import { useMemo } from 'react'
import { TrendingUp, Truck, Building2, PackageCheck } from 'lucide-react'
import { formatCurrency } from '../utils/formatters'

function PurchaseOrdersKpi({ orders = [], loading = false }) {
  const stats = useMemo(() => {
    const totalValue = orders.reduce((sum, o) => sum + Number(o.total_value || 0), 0)
    const totalOrders = orders.length

    const activeOrders = orders.filter(
      (o) => o.status === 'ordered' || o.status === 'in_transit'
    )
    const activeValue = activeOrders.reduce((sum, o) => sum + Number(o.total_value || 0), 0)

    const uniqueSuppliers = new Set(
      orders.map((o) => o.supplier_name?.trim().toLowerCase()).filter(Boolean)
    )
    const avgOrderValue = totalOrders > 0 ? totalValue / totalOrders : 0

    const receivedOrders = orders.filter((o) => o.status === 'received')
    const receivedValue = receivedOrders.reduce((sum, o) => sum + Number(o.total_value || 0), 0)

    return {
      totalValue,
      totalOrders,
      activeCount: activeOrders.length,
      activeValue,
      supplierCount: uniqueSuppliers.size,
      avgOrderValue,
      receivedCount: receivedOrders.length,
      receivedValue,
    }
  }, [orders])

  return (
    <section
      aria-label="Purchase Orders KPI Summary"
      className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {/* Card 1: Total PO Value */}
      <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-[#193b35]/30 hover:shadow-lg hover:shadow-[#193b35]/8 cursor-default">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#d4e8a8] via-[#e69c78] to-transparent transition-all duration-300 group-hover:h-1.5" />
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 transition-colors group-hover:text-slate-700">
              Total PO Value
            </p>
            <h2 className="mt-1 font-mono text-2xl font-bold tracking-tight text-[#193b35] transition-transform duration-300 group-hover:scale-[1.02] origin-left">
              {loading && orders.length === 0 ? '...' : formatCurrency(stats.totalValue)}
            </h2>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#193b35]/8 text-[#193b35] ring-1 ring-[#193b35]/15 transition-all duration-300 ease-out group-hover:scale-110 group-hover:bg-[#193b35] group-hover:text-white group-hover:ring-[#193b35] group-hover:shadow-md group-hover:shadow-[#193b35]/20">
            <TrendingUp size={22} />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <span className="font-semibold text-slate-700">{stats.totalOrders}</span>
          <span>total purchase {stats.totalOrders === 1 ? 'order' : 'orders'}</span>
        </div>
      </div>

      {/* Card 2: Active Inbound Pipeline */}
      <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-amber-400/50 hover:shadow-lg hover:shadow-amber-500/10 cursor-default">
        <div className="absolute inset-x-0 top-0 h-1 bg-amber-400/80 transition-all duration-300 group-hover:h-1.5 group-hover:bg-amber-400" />
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 transition-colors group-hover:text-slate-700">
              To Be Received
            </p>
            <h2 className="mt-1 font-mono text-2xl font-bold tracking-tight text-slate-900 transition-transform duration-300 group-hover:scale-[1.02] origin-left">
              {loading && orders.length === 0 ? '...' : stats.activeCount}
              <span className="ml-1 text-sm font-normal text-slate-400">
                {stats.activeCount === 1 ? 'order' : 'orders'}
              </span>
            </h2>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-700 ring-1 ring-amber-500/20 transition-all duration-300 ease-out group-hover:scale-110 group-hover:bg-amber-500 group-hover:text-white group-hover:ring-amber-500 group-hover:shadow-md group-hover:shadow-amber-500/25">
            <Truck size={22} />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <span className="font-mono font-semibold text-amber-700">
            {formatCurrency(stats.activeValue)}
          </span>
          <span>ordered / in transit</span>
        </div>
      </div>

      {/* Card 3: Active Suppliers */}
      <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-sky-400/50 hover:shadow-lg hover:shadow-sky-500/10 cursor-default">
        <div className="absolute inset-x-0 top-0 h-1 bg-sky-600 transition-all duration-300 group-hover:h-1.5 group-hover:bg-sky-700" />
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 transition-colors group-hover:text-slate-700">
              Suppliers
            </p>
            <h2 className="mt-1 font-mono text-2xl font-bold tracking-tight text-slate-900 transition-transform duration-300 group-hover:scale-[1.02] origin-left">
              {loading && orders.length === 0 ? '...' : stats.supplierCount}
              <span className="ml-1 text-sm font-normal text-slate-400">
                {stats.supplierCount === 1 ? 'vendor' : 'vendors'}
              </span>
            </h2>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-700 ring-1 ring-sky-500/20 transition-all duration-300 ease-out group-hover:scale-110 group-hover:bg-sky-700 group-hover:text-white group-hover:ring-sky-700 group-hover:shadow-md group-hover:shadow-sky-700/20">
            <Building2 size={22} />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <span className="font-mono font-semibold text-sky-700">
            {formatCurrency(stats.avgOrderValue)}
          </span>
          <span>avg PO value</span>
        </div>
      </div>

      {/* Card 4: Completed Orders */}
      <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-emerald-400/50 hover:shadow-lg hover:shadow-emerald-500/10 cursor-default">
        <div className="absolute inset-x-0 top-0 h-1 bg-emerald-500 transition-all duration-300 group-hover:h-1.5 group-hover:bg-emerald-600" />
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 transition-colors group-hover:text-slate-700">
              Completed Orders
            </p>
            <h2 className="mt-1 font-mono text-2xl font-bold tracking-tight text-slate-900 transition-transform duration-300 group-hover:scale-[1.02] origin-left">
              {loading && orders.length === 0 ? '...' : stats.receivedCount}
              <span className="ml-1 text-sm font-normal text-slate-400">
                {stats.receivedCount === 1 ? 'order' : 'orders'}
              </span>
            </h2>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 ring-1 ring-emerald-500/20 transition-all duration-300 ease-out group-hover:scale-110 group-hover:bg-emerald-600 group-hover:text-white group-hover:ring-emerald-600 group-hover:shadow-md group-hover:shadow-emerald-600/20">
            <PackageCheck size={22} />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <span className="font-mono font-semibold text-emerald-700">
            {formatCurrency(stats.receivedValue)}
          </span>
          <span>booked into stock</span>
        </div>
      </div>
    </section>
  )
}

export default PurchaseOrdersKpi
