import { useEffect, useState, useTransition, useCallback, useMemo } from 'react'
import {
  Warehouse,
  RefreshCw,
  AlertCircle,
  Tag,
  FilterX,
  Factory,
  Truck,
  ShoppingCart,
  ChevronRight,
} from 'lucide-react'
import { fetchInventoryData } from '../services/inventory'
import { formatCurrency } from '../utils/formatters'
import { getItemTypeBadge } from '../utils/itemTypes'
import InventoryKpi from './InventoryKpi'
import InventoryFilters from './InventoryFilters'
import InventoryDetailModal from './InventoryDetailModal'

function Inventory() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedItem, setSelectedItem] = useState(null)
  const [, startTransition] = useTransition()

  const [searchTerm, setSearchTerm] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [stockStatusFilter, setStockStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState('value_desc')

  const loadInventory = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await fetchInventoryData()
      startTransition(() => {
        setItems(data.items || [])
      })
    } catch (err) {
      console.error('Failed to load inventory data:', err)
      setError('Failed to load inventory from Supabase. Please check your connection.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadInventory()
  }, [loadInventory])

  const finishedCount = useMemo(
    () => items.filter((item) => item.type === 'finished_good').length,
    [items]
  )
  const semiFinishedCount = useMemo(
    () => items.filter((item) => item.type === 'semi_finished').length,
    [items]
  )
  const rawMaterialCount = useMemo(
    () => items.filter((item) => item.type === 'raw_material').length,
    [items]
  )

  const filteredItems = useMemo(() => {
    return items
      .filter((item) => {
        if (typeFilter !== 'all' && item.type !== typeFilter) {
          return false
        }

        if (stockStatusFilter === 'in_stock' && item.stockQty <= 0) return false
        if (stockStatusFilter === 'out_of_stock' && item.stockQty > 0) return false
        if (stockStatusFilter === 'low_stock' && !item.isLowStock) return false
        if (stockStatusFilter === 'high_value' && !item.isHighValue) return false
        if (stockStatusFilter === 'on_production' && item.onProductionQty <= 0) return false
        if (stockStatusFilter === 'on_purchase' && item.onPurchaseQty <= 0) return false
        if (stockStatusFilter === 'on_sales' && item.onSalesQty <= 0) return false

        if (searchTerm.trim()) {
          const query = searchTerm.toLowerCase().trim()
          const code = (item.code || '').toLowerCase()
          const name = (item.name || '').toLowerCase()
          const desc = (item.description || '').toLowerCase()

          return code.includes(query) || name.includes(query) || desc.includes(query)
        }

        return true
      })
      .sort((a, b) => {
        if (sortBy === 'value_desc') return (Number(b.stockValue) || 0) - (Number(a.stockValue) || 0)
        if (sortBy === 'value_asc') return (Number(a.stockValue) || 0) - (Number(b.stockValue) || 0)
        if (sortBy === 'qty_desc') return (Number(b.stockQty) || 0) - (Number(a.stockQty) || 0)
        if (sortBy === 'qty_asc') return (Number(a.stockQty) || 0) - (Number(b.stockQty) || 0)
        if (sortBy === 'code_desc') return (b.code || '').localeCompare(a.code || '')
        if (sortBy === 'name_asc') return (a.name || '').localeCompare(b.name || '')
        if (sortBy === 'name_desc') return (b.name || '').localeCompare(a.name || '')
        return (a.code || '').localeCompare(b.code || '')
      })
  }, [items, searchTerm, typeFilter, stockStatusFilter, sortBy])

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    typeFilter !== 'all' ||
    stockStatusFilter !== 'all' ||
    sortBy !== 'value_desc'

  const handleResetFilters = useCallback(() => {
    setSearchTerm('')
    setTypeFilter('all')
    setStockStatusFilter('all')
    setSortBy('value_desc')
  }, [])

  const totalStockValuation = useMemo(
    () => items.reduce((sum, it) => sum + Number(it.stockValue || 0), 0),
    [items]
  )
  const filteredStockValuation = useMemo(
    () => filteredItems.reduce((sum, it) => sum + Number(it.stockValue || 0), 0),
    [filteredItems]
  )

  return (
    <main className="mx-auto w-full px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#193b35] text-white shadow-xs">
              <Warehouse size={19} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Inventory Management</h1>
          </div>
          <p className="text-sm text-slate-500">
            Real-time stock quantities, asset valuation, and live stock impact of production, purchasing, and sales commitments.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadInventory}
            disabled={loading}
            title="Refresh Inventory Data"
            className="inline-flex h-9.5 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-60 cursor-pointer transition-colors"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/80 p-4 text-sm text-rose-800">
          <div className="flex items-center gap-3">
            <AlertCircle size={18} className="shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadInventory}
            className="rounded-md bg-rose-100 px-3 py-1 text-xs font-medium text-rose-900 hover:bg-rose-200 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      <InventoryKpi items={items} loading={loading} />

      <InventoryFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        typeFilter={typeFilter}
        onTypeFilterChange={setTypeFilter}
        stockStatusFilter={stockStatusFilter}
        onStockStatusFilterChange={setStockStatusFilter}
        sortBy={sortBy}
        onSortByChange={setSortBy}
        onResetFilters={handleResetFilters}
        totalCount={items.length}
        filteredCount={filteredItems.length}
        finishedCount={finishedCount}
        semiFinishedCount={semiFinishedCount}
        rawMaterialCount={rawMaterialCount}
      />

      {/* Inventory Main Table Card */}
      <section
        aria-label="Inventory Stock and Pipeline Table"
        className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
      >
        <div className="overflow-x-auto touch-pan-x">
          <table className="w-full min-w-[1040px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <th scope="col" className="px-5 py-3.5">
                  Item Code
                </th>
                <th scope="col" className="px-5 py-3.5">
                  Product / Material
                </th>
                <th scope="col" className="px-5 py-3.5">
                  Classification
                </th>
                <th scope="col" className="px-5 py-3.5 text-right">
                  Stock Qty (On Hand)
                </th>
                <th scope="col" className="px-5 py-3.5 text-right">
                  Stock Valuation
                </th>
                <th scope="col" className="px-5 py-3.5 text-center">
                  <div className="inline-flex items-center gap-1 text-amber-700">
                    <Factory size={12} />
                    <span>To Produce</span>
                  </div>
                </th>
                <th scope="col" className="px-5 py-3.5 text-center">
                  <div className="inline-flex items-center gap-1 text-sky-700">
                    <Truck size={12} />
                    <span>To Receive</span>
                  </div>
                </th>
                <th scope="col" className="px-5 py-3.5 text-center">
                  <div className="inline-flex items-center gap-1 text-[#8f4724]">
                    <ShoppingCart size={12} />
                    <span>To Deliver</span>
                  </div>
                </th>
                <th scope="col" className="px-5 py-3.5 text-right">
                  Net Projected
                </th>
                <th scope="col" className="px-5 py-3.5 text-center">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading && items.length === 0 ? (
                // Skeleton loading rows
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-5 py-4">
                      <div className="h-4 w-24 rounded-sm bg-slate-200" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="h-4 w-40 rounded-sm bg-slate-200 mb-1" />
                      <div className="h-3 w-28 rounded-sm bg-slate-100" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="h-5 w-24 rounded-full bg-slate-200" />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="ml-auto h-4 w-16 rounded-sm bg-slate-200" />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="ml-auto h-4 w-20 rounded-sm bg-slate-200" />
                    </td>
                    <td className="px-5 py-4 text-center">
                      <div className="mx-auto h-5 w-14 rounded-full bg-slate-200" />
                    </td>
                    <td className="px-5 py-4 text-center">
                      <div className="mx-auto h-5 w-14 rounded-full bg-slate-200" />
                    </td>
                    <td className="px-5 py-4 text-center">
                      <div className="mx-auto h-5 w-14 rounded-full bg-slate-200" />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="ml-auto h-4 w-16 rounded-sm bg-slate-200" />
                    </td>
                    <td className="px-5 py-4 text-center">
                      <div className="mx-auto h-6 w-14 rounded-md bg-slate-200" />
                    </td>
                  </tr>
                ))
              ) : items.length === 0 ? (
                // Empty catalog state
                <tr>
                  <td colSpan={10} className="px-6 py-16 text-center">
                    <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      <Warehouse size={24} />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-slate-800">No inventory records found</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      No products or materials exist in the Item Master yet.
                    </p>
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                // Empty filtered state
                <tr>
                  <td colSpan={10} className="px-6 py-16 text-center">
                    <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      <FilterX size={24} />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-slate-800">No matching items</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      No stock items match your search or filter condition.
                    </p>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="mt-3.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <FilterX size={13} />
                      <span>Reset Filters</span>
                    </button>
                  </td>
                </tr>
              ) : (
                // Inventory Data Rows
                filteredItems.map((item) => {
                  const uom = item.unit_of_measure || 'pcs'

                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4 align-top">
                        <div className="inline-flex items-center gap-1.5">
                          <Tag size={13} className="text-slate-400 shrink-0" />
                          <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded-md">
                            {item.code}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4 align-top">
                        <div className="font-medium text-slate-900">
                          {item.name}
                        </div>
                        {item.description ? (
                          <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                            {item.description}
                          </p>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">No description</span>
                        )}
                      </td>

                      <td className="px-5 py-4 align-top">
                        {getItemTypeBadge(item.type)}
                      </td>

                      <td className="px-5 py-4 align-top text-right">
                        <div className="font-mono text-sm font-bold text-slate-900">
                          {Number(item.stockQty).toLocaleString()}{' '}
                          <span className="text-xs font-normal text-slate-500">{uom}</span>
                        </div>
                        <div className="mt-1 flex items-center justify-end gap-1">
                          {item.isOutOfStock ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-50 px-2 py-0.2 text-[10px] font-semibold text-rose-700 border border-rose-200/70">
                              <span className="size-1 rounded-full bg-rose-500" />
                              Zero Stock
                            </span>
                          ) : item.isLowStock ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.2 text-[10px] font-semibold text-amber-800 border border-amber-200/70">
                              <span className="size-1 rounded-full bg-amber-500" />
                              Low Stock
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.2 text-[10px] font-medium text-emerald-700 border border-emerald-200/60">
                              <span className="size-1 rounded-full bg-emerald-500" />
                              In Stock
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-5 py-4 align-top text-right font-mono">
                        <div className="text-xs font-bold text-[#193b35]">
                          {formatCurrency(item.stockValue)}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          @{formatCurrency(item.standard_cost)}/{uom}
                        </div>
                      </td>

                      <td className="px-5 py-4 align-top text-center">
                        {item.onProductionQty > 0 ? (
                          <button
                            type="button"
                            onClick={() => setSelectedItem(item)}
                            className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold font-mono text-amber-800 border border-amber-200/80 hover:bg-amber-100 transition-colors cursor-pointer"
                            title={`Work orders active: ${item.productionOrders.length}`}
                          >
                            <span>+{Number(item.onProductionQty).toLocaleString()}</span>
                            <span className="text-[10px] font-normal text-amber-700">({item.productionOrders.length})</span>
                          </button>
                        ) : (
                          <span className="text-slate-300 font-mono">—</span>
                        )}
                      </td>

                      <td className="px-5 py-4 align-top text-center">
                        {item.onPurchaseQty > 0 ? (
                          <button
                            type="button"
                            onClick={() => setSelectedItem(item)}
                            className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-1 text-xs font-bold font-mono text-sky-800 border border-sky-200/80 hover:bg-sky-100 transition-colors cursor-pointer"
                            title={`Purchase orders pending: ${item.purchaseOrders.length}`}
                          >
                            <span>+{Number(item.onPurchaseQty).toLocaleString()}</span>
                            <span className="text-[10px] font-normal text-sky-700">({item.purchaseOrders.length})</span>
                          </button>
                        ) : (
                          <span className="text-slate-300 font-mono">—</span>
                        )}
                      </td>

                      <td className="px-5 py-4 align-top text-center">
                        {item.onSalesQty > 0 ? (
                          <button
                            type="button"
                            onClick={() => setSelectedItem(item)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#8f4724]/10 px-2 py-1 text-xs font-bold font-mono text-[#8f4724] border border-[#8f4724]/20 hover:bg-[#8f4724]/20 transition-colors cursor-pointer"
                            title={`Sales orders to fulfill: ${item.salesOrders.length}`}
                          >
                            <span>-{Number(item.onSalesQty).toLocaleString()}</span>
                            <span className="text-[10px] font-normal text-[#8f4724]">({item.salesOrders.length})</span>
                          </button>
                        ) : (
                          <span className="text-slate-300 font-mono">—</span>
                        )}
                      </td>

                      <td className="px-5 py-4 align-top text-right font-mono">
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded-md ${item.projectedQty < 0
                            ? 'bg-rose-100 text-rose-700 border border-rose-200'
                            : item.projectedQty === 0
                              ? 'bg-slate-100 text-slate-600'
                              : 'text-slate-900'
                            }`}
                        >
                          {Number(item.projectedQty).toLocaleString()} {uom}
                        </span>
                      </td>

                      {/* Action */}
                      <td className="px-5 py-4 align-top text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedItem(item)}
                          title={`View full flow details for ${item.name}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-2xs hover:bg-[#193b35] hover:text-white hover:border-[#193b35] transition-all cursor-pointer"
                        >
                          <span>Details</span>
                          <ChevronRight size={12} />
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer / Summary */}
        <div className="flex flex-col gap-2 border-t border-slate-200/80 bg-slate-50/50 px-5 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>
            {loading
              ? 'Calculating stock levels...'
              : hasActiveFilters
                ? `Showing ${filteredItems.length} of ${items.length} items`
                : `Total catalog items: ${items.length}`}
          </span>
          <div className="flex items-center gap-4">
            <span>
              {hasActiveFilters ? 'Filtered Valuation: ' : 'Total Portfolio Valuation: '}
              <strong className="font-mono font-semibold text-[#193b35]">
                {formatCurrency(filteredStockValuation)}
              </strong>
              {hasActiveFilters && (
                <span className="ml-1 text-slate-400">
                  (Total: {formatCurrency(totalStockValuation)})
                </span>
              )}
            </span>
          </div>
        </div>
      </section>

      {selectedItem && (
        <InventoryDetailModal
          isOpen={Boolean(selectedItem)}
          onClose={() => setSelectedItem(null)}
          item={selectedItem}
        />
      )}
    </main>
  )
}

export default Inventory
