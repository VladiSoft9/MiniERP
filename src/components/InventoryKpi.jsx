import { useMemo } from 'react'
import { Warehouse, CheckCircle2, AlertTriangle, Gem } from 'lucide-react'
import { formatCurrency } from '../utils/formatters'

function InventoryKpi({ items = [], loading = false }) {
  const stats = useMemo(() => {
    const totalCatalogItems = items.length
    const totalInventoryValue = items.reduce((sum, item) => sum + Number(item.stockValue || 0), 0)
    const totalUnitsOnHand = items.reduce((sum, item) => sum + Number(item.stockQty || 0), 0)

    const availableItems = items.filter((item) => item.stockQty > 0)
    const outOfStockItems = items.filter((item) => item.stockQty <= 0)
    const lowStockItems = items.filter((item) => item.isLowStock)

    const highValueItems = items.filter((item) => item.isHighValue)
    const highValueTotal = highValueItems.reduce((sum, item) => sum + Number(item.stockValue || 0), 0)
    const highValuePercent =
      totalInventoryValue > 0
        ? Math.round((highValueTotal / totalInventoryValue) * 100)
        : 0

    const onProductionItems = items.filter((item) => item.onProductionQty > 0)
    const onPurchaseItems = items.filter((item) => item.onPurchaseQty > 0)
    const onSalesItems = items.filter((item) => item.onSalesQty > 0)

    return {
      totalCatalogItems,
      totalInventoryValue,
      totalUnitsOnHand,
      availableCount: availableItems.length,
      availablePercent:
        totalCatalogItems > 0
          ? Math.round((availableItems.length / totalCatalogItems) * 100)
          : 0,
      outOfStockCount: outOfStockItems.length,
      lowStockCount: lowStockItems.length,
      criticalStockCount: outOfStockItems.length + lowStockItems.length,
      highValueCount: highValueItems.length,
      highValueTotal,
      highValuePercent,
      onProductionCount: onProductionItems.length,
      onPurchaseCount: onPurchaseItems.length,
      onSalesCount: onSalesItems.length,
    }
  }, [items])

  return (
    <section
      aria-label="Inventory KPI Summary"
      className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {/* Card 1: Total Stock Value */}
      <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-[#193b35]/30 hover:shadow-lg hover:shadow-[#193b35]/8 cursor-default">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#d4e8a8] via-[#e69c78] to-transparent transition-all duration-300 group-hover:h-1.5" />
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 transition-colors group-hover:text-slate-700">
              Total Stock Value
            </p>
            <h2 className="mt-1 font-mono text-2xl font-bold tracking-tight text-[#193b35] transition-transform duration-300 group-hover:scale-[1.02] origin-left">
              {loading && items.length === 0 ? '...' : formatCurrency(stats.totalInventoryValue)}
            </h2>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#193b35]/8 text-[#193b35] ring-1 ring-[#193b35]/15 transition-all duration-300 ease-out group-hover:scale-110 group-hover:bg-[#193b35] group-hover:text-white group-hover:ring-[#193b35] group-hover:shadow-md group-hover:shadow-[#193b35]/20">
            <Warehouse size={22} />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <span className="font-semibold text-slate-700">
            {stats.totalUnitsOnHand.toLocaleString(undefined, { maximumFractionDigits: 1 })}
          </span>
          <span>total on-hand stock</span>
        </div>
      </div>

      {/* Card 2: Available Items */}
      <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-emerald-500/40 hover:shadow-lg hover:shadow-emerald-500/10 cursor-default">
        <div className="absolute inset-x-0 top-0 h-1 bg-emerald-500 transition-all duration-300 group-hover:h-1.5 group-hover:bg-emerald-600" />
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 transition-colors group-hover:text-slate-700">
              In Stock Items
            </p>
            <h2 className="mt-1 font-mono text-2xl font-bold tracking-tight text-slate-900 transition-transform duration-300 group-hover:scale-[1.02] origin-left">
              {loading && items.length === 0 ? '...' : stats.availableCount}
              <span className="ml-1.5 text-sm font-normal text-slate-400">
                / {stats.totalCatalogItems} ({stats.availablePercent}%)
              </span>
            </h2>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 ring-1 ring-emerald-500/20 transition-all duration-300 ease-out group-hover:scale-110 group-hover:bg-emerald-600 group-hover:text-white group-hover:ring-emerald-600 group-hover:shadow-md group-hover:shadow-emerald-600/20">
            <CheckCircle2 size={22} />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <span className="font-semibold text-emerald-700">
            {stats.onSalesCount} items
          </span>
          <span>allocated to active sales orders</span>
        </div>
      </div>

      {/* Card 3: High Value Items */}
      <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-[#8f4724]/40 hover:shadow-lg hover:shadow-[#8f4724]/10 cursor-default">
        <div className="absolute inset-x-0 top-0 h-1 bg-[#8f4724] transition-all duration-300 group-hover:h-1.5 group-hover:bg-[#a6532a]" />
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 transition-colors group-hover:text-slate-700">
              High Value Stock
            </p>
            <h2 className="mt-1 font-mono text-2xl font-bold tracking-tight text-slate-900 transition-transform duration-300 group-hover:scale-[1.02] origin-left">
              {loading && items.length === 0 ? '...' : stats.highValueCount}
              <span className="ml-1 text-sm font-normal text-slate-400">
                {stats.highValueCount === 1 ? 'item' : 'items'}
              </span>
            </h2>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#8f4724]/10 text-[#8f4724] ring-1 ring-[#8f4724]/20 transition-all duration-300 ease-out group-hover:scale-110 group-hover:bg-[#8f4724] group-hover:text-white group-hover:ring-[#8f4724] group-hover:shadow-md group-hover:shadow-[#8f4724]/20">
            <Gem size={22} />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <span className="font-mono font-semibold text-[#8f4724]">
            {formatCurrency(stats.highValueTotal)}
          </span>
          <span>({stats.highValuePercent}% of portfolio)</span>
        </div>
      </div>

      {/* Card 4: Low Stock & Shortages */}
      <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-amber-400/50 hover:shadow-lg hover:shadow-amber-500/10 cursor-default">
        <div className="absolute inset-x-0 top-0 h-1 bg-amber-500 transition-all duration-300 group-hover:h-1.5 group-hover:bg-amber-600" />
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 transition-colors group-hover:text-slate-700">
              Low / Zero Stock
            </p>
            <h2 className="mt-1 font-mono text-2xl font-bold tracking-tight text-amber-700 transition-transform duration-300 group-hover:scale-[1.02] origin-left">
              {loading && items.length === 0 ? '...' : stats.criticalStockCount}
              <span className="ml-1 text-sm font-normal text-slate-400">
                alerts
              </span>
            </h2>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-700 ring-1 ring-amber-500/20 transition-all duration-300 ease-out group-hover:scale-110 group-hover:bg-amber-500 group-hover:text-white group-hover:ring-amber-500 group-hover:shadow-md group-hover:shadow-amber-500/25">
            <AlertTriangle size={22} />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <span className="font-semibold text-rose-600">
            {stats.outOfStockCount} zero stock
          </span>
          <span>&bull;</span>
          <span className="font-semibold text-amber-600">
            {stats.lowStockCount} low
          </span>
        </div>
      </div>
    </section>
  )
}

export default InventoryKpi
