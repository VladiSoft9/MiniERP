import { useMemo } from 'react'
import {
  Search,
  X,
  Minus,
  Plus,
  ChevronsDownUp,
  ChevronsUpDown,
  GitBranch,
  Loader2,
} from 'lucide-react'
import { getItemTypeBadge } from '../utils/itemTypes'

function BomTreeControls({
  eligibleParents = [],
  selectedItemId = '',
  onSelectItem,
  quantity = 1,
  onQuantityChange,
  searchTerm = '',
  onSearchChange,
  onExpandAll,
  onCollapseAll,
  hasExpandableNodes = false,
  loading = false,
  calculating = false,
}) {
  const finishedGoods = useMemo(
    () => eligibleParents.filter((item) => item.type === 'finished_good'),
    [eligibleParents]
  )

  const semiFinishedGoods = useMemo(
    () => eligibleParents.filter((item) => item.type === 'semi_finished'),
    [eligibleParents]
  )

  const selectedItem = useMemo(
    () => eligibleParents.find((item) => item.id === selectedItemId) || null,
    [eligibleParents, selectedItemId]
  )

  const numericQty = Number(quantity)
  const isValidQty = Number.isFinite(numericQty) && numericQty > 0

  const handleDecrement = () => {
    const current = Number.isFinite(numericQty) && numericQty > 1 ? numericQty : 1
    const next = Math.max(1, Math.floor(current) - 1)
    onQuantityChange(next)
  }

  const handleIncrement = () => {
    const current = Number.isFinite(numericQty) && numericQty > 0 ? numericQty : 0
    const next = Math.floor(current) + 1
    onQuantityChange(next)
  }

  const handleQtyBlur = () => {
    if (!isValidQty) {
      onQuantityChange(1)
    }
  }

  return (
    <section
      aria-label="BOM Product Selector and Quantity Controls"
      className="mb-6 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs"
    >
      {/* Product Selector + Target Quantity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
        {/* Product / Assembly Dropdown */}
        <div className="lg:col-span-7">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="bom-parent-select"
              className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600"
            >
              <GitBranch size={13} className="text-[#193b35]" aria-hidden="true" />
              <span>Select Finished or Semi-Finished Product</span>
            </label>
            {selectedItem && (
              <div className="flex items-center gap-1.5">
                {getItemTypeBadge(selectedItem.type)}
              </div>
            )}
          </div>

          <div className="group relative">
            <select
              id="bom-parent-select"
              value={selectedItemId}
              onChange={(e) => onSelectItem(e.target.value)}
              disabled={loading || eligibleParents.length === 0}
              aria-label="Select Finished or Semi-Finished Product"
              className="h-10.5 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 pl-3.5 pr-9 text-xs sm:text-sm font-medium text-slate-900 shadow-2xs transition-all duration-200 hover:border-slate-300 hover:bg-white focus:border-[#193b35] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#193b35] disabled:opacity-60 cursor-pointer"
            >
              {eligibleParents.length === 0 ? (
                <option value="">
                  {loading ? 'Loading products...' : 'No finished or semi-finished items available'}
                </option>
              ) : (
                <>
                  <option value="" disabled>
                    Choose a product or sub-assembly...
                  </option>
                  {finishedGoods.length > 0 && (
                    <optgroup label="Finished Goods">
                      {finishedGoods.map((item) => (
                        <option key={item.id} value={item.id}>
                          [{item.code}] {item.name} ({item.unit_of_measure || 'pcs'})
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {semiFinishedGoods.length > 0 && (
                    <optgroup label="Semi-Finished Sub-Assemblies">
                      {semiFinishedGoods.map((item) => (
                        <option key={item.id} value={item.id}>
                          [{item.code}] {item.name} ({item.unit_of_measure || 'pcs'})
                        </option>
                      ))}
                    </optgroup>
                  )}
                </>
              )}
            </select>

            <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition-colors duration-200 group-hover:text-slate-600">
              <svg className="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="bom-quantity-input"
              className="text-[11px] font-bold uppercase tracking-wider text-slate-600"
            >
              Target Quantity to Calculate
            </label>
            {calculating && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#193b35]">
                <Loader2 size={11} className="animate-spin" />
                Calculating...
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="flex flex-1 items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 shadow-2xs focus-within:border-[#193b35] focus-within:bg-white focus-within:ring-1 focus-within:ring-[#193b35] transition-colors">
              <button
                type="button"
                onClick={handleDecrement}
                disabled={!selectedItemId || numericQty <= 1}
                aria-label="Decrease quantity"
                className="flex h-10.5 w-10 shrink-0 items-center justify-center border-r border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 cursor-pointer transition-colors"
              >
                <Minus size={14} />
              </button>

              <input
                id="bom-quantity-input"
                type="number"
                min="1"
                step="any"
                value={quantity}
                onChange={(e) => onQuantityChange(e.target.value)}
                onBlur={handleQtyBlur}
                disabled={!selectedItemId}
                aria-label="Target product quantity"
                className="h-10.5 w-full min-w-0 bg-transparent px-3 text-center font-mono text-sm font-bold text-slate-900 focus:outline-none disabled:opacity-50"
              />

              <button
                type="button"
                onClick={handleIncrement}
                disabled={!selectedItemId}
                aria-label="Increase quantity"
                className="flex h-10.5 w-10 shrink-0 items-center justify-center border-l border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 cursor-pointer transition-colors"
              >
                <Plus size={14} />
              </button>
            </div>

            <div className="flex h-10.5 min-w-[54px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs font-semibold text-slate-600">
              {selectedItem?.unit_of_measure || 'pcs'}
            </div>
          </div>
        </div>
      </div>

      {/* Component Search + Expand/Collapse Tree Controls */}
      <div className="mt-3.5 flex flex-col gap-2.5 border-t border-slate-100 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full min-w-0 sm:max-w-sm">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            disabled={!selectedItemId}
            placeholder="Filter components by code or name..."
            className="h-9.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-8 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#193b35] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#193b35] disabled:opacity-50 transition-colors"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear component search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExpandAll}
            disabled={!hasExpandableNodes}
            className="inline-flex h-9.5 flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-slate-900 disabled:opacity-45 cursor-pointer transition-colors"
          >
            <ChevronsUpDown size={14} />
            <span>Expand All</span>
          </button>

          <button
            type="button"
            onClick={onCollapseAll}
            disabled={!hasExpandableNodes}
            className="inline-flex h-9.5 flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-slate-900 disabled:opacity-45 cursor-pointer transition-colors"
          >
            <ChevronsDownUp size={14} />
            <span>Collapse All</span>
          </button>
        </div>
      </div>
    </section>
  )
}

export default BomTreeControls
