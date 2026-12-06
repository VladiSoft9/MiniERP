import { Search, X, PackageCheck, Layers, Boxes, ArrowUpDown, FilterX } from 'lucide-react'

function InventoryFilters({
  searchTerm = '',
  onSearchChange,
  typeFilter = 'all',
  onTypeFilterChange,
  stockStatusFilter = 'all',
  onStockStatusFilterChange,
  sortBy = 'value_desc',
  onSortByChange,
  onResetFilters,
  totalCount = 0,
  filteredCount = 0,
  finishedCount = 0,
  semiFinishedCount = 0,
  rawMaterialCount = 0,
}) {
  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    typeFilter !== 'all' ||
    stockStatusFilter !== 'all' ||
    sortBy !== 'value_desc'

  return (
    <section
      aria-label="Inventory Search and Filter Controls"
      className="mb-6 rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-xs"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Search Input Bar */}
        <div className="relative w-full min-w-0 lg:flex-1 lg:max-w-md">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by code, product name, or description..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-9 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#193b35] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#193b35] transition-colors"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Controls Cluster */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
          {/* Classification Segmented Tabs */}
          <div className="flex w-full overflow-x-auto rounded-xl bg-slate-100 p-1 text-xs sm:w-auto scrollbar-none touch-pan-x">
            <button
              type="button"
              onClick={() => onTypeFilterChange('all')}
              className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-all duration-200 cursor-pointer ${typeFilter === 'all'
                ? 'bg-white text-slate-900 shadow-2xs font-semibold hover:shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60 hover:shadow-2xs'
                }`}
            >
              <span>All</span>
              <span className="rounded-full bg-slate-200/80 px-1.5 py-0.2 text-[10px] text-slate-700">
                {totalCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onTypeFilterChange('finished_good')}
              className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-all duration-200 cursor-pointer ${typeFilter === 'finished_good'
                ? 'bg-[#193b35] text-white shadow-2xs font-semibold hover:bg-[#234f47] hover:shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-[#193b35]/8'
                }`}
            >
              <PackageCheck size={13} />
              <span>Finished</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] ${typeFilter === 'finished_good'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200/80 text-slate-700'
                  }`}
              >
                {finishedCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onTypeFilterChange('semi_finished')}
              className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-all duration-200 cursor-pointer ${typeFilter === 'semi_finished'
                ? 'bg-[#8f4724] text-white shadow-2xs font-semibold hover:bg-[#a6532a] hover:shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-[#8f4724]/8'
                }`}
            >
              <Layers size={13} />
              <span>Semi-Finished</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] ${typeFilter === 'semi_finished'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200/80 text-slate-700'
                  }`}
              >
                {semiFinishedCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onTypeFilterChange('raw_material')}
              className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-all duration-200 cursor-pointer ${typeFilter === 'raw_material'
                ? 'bg-sky-700 text-white shadow-2xs font-semibold hover:bg-sky-800 hover:shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-sky-50'
                }`}
            >
              <Boxes size={13} />
              <span>Raw Material</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] ${typeFilter === 'raw_material'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200/80 text-slate-700'
                  }`}
              >
                {rawMaterialCount}
              </span>
            </button>
          </div>

          {/* Secondary Controls Group (Status Filter, Sort & Reset) */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
            {/* Stock & Order Activity Filter Dropdown */}
            <div className="group relative flex-1 sm:flex-initial min-w-[160px]">
              <select
                value={stockStatusFilter}
                onChange={(e) => onStockStatusFilterChange(e.target.value)}
                aria-label="Filter by Stock Condition or Activity"
                className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-8 text-xs font-medium text-slate-700 shadow-2xs transition-all duration-200 hover:border-slate-300 hover:bg-slate-50/80 hover:shadow-xs hover:text-slate-900 focus:border-[#193b35] focus:outline-none focus:ring-1 focus:ring-[#193b35] cursor-pointer"
              >
                <option value="all">All Conditions</option>
                <option value="in_stock">In Stock (Available)</option>
                <option value="low_stock">Low Stock (≤ 15 units)</option>
                <option value="out_of_stock">Out of Stock (Zero)</option>
                <option value="high_value">High Value (≥ €3,000)</option>
                <option value="on_production">On Production Order</option>
                <option value="on_purchase">On Purchase Order</option>
                <option value="on_sales">On Sales Order</option>
              </select>
              <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors duration-200 group-hover:text-slate-600">
                <svg className="size-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            </div>

            {/* Sort Dropdown */}
            <div className="group relative flex-1 sm:flex-initial min-w-[155px]">
              <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 transition-colors duration-200 group-hover:text-slate-600">
                <ArrowUpDown size={13} />
              </div>
              <select
                value={sortBy}
                onChange={(e) => onSortByChange(e.target.value)}
                aria-label="Sort Inventory Items"
                className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-8 pr-8 text-xs font-medium text-slate-700 shadow-2xs transition-all duration-200 hover:border-slate-300 hover:bg-slate-50/80 hover:shadow-xs hover:text-slate-900 focus:border-[#193b35] focus:outline-none focus:ring-1 focus:ring-[#193b35] cursor-pointer"
              >
                <option value="value_desc">Value: High to Low</option>
                <option value="value_asc">Value: Low to High</option>
                <option value="qty_desc">Stock Qty: High to Low</option>
                <option value="qty_asc">Stock Qty: Low to High</option>
                <option value="code_asc">Code: A to Z</option>
                <option value="name_asc">Name: A to Z</option>
              </select>
              <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors duration-200 group-hover:text-slate-600">
                <svg className="size-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            </div>

            {/* Clear Filters Button */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3 text-xs font-medium text-rose-700 shadow-2xs transition-all duration-200 hover:bg-rose-100 hover:border-rose-300 hover:text-rose-800 hover:shadow-xs active:scale-[0.98] cursor-pointer shrink-0"
                title="Clear all active filters"
              >
                <FilterX size={14} />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Active Filters Summary Strip */}
      {hasActiveFilters && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span>
              Matching <strong className="text-slate-800">{filteredCount}</strong> of{' '}
              <strong className="text-slate-800">{totalCount}</strong> items
            </span>
            {searchTerm && (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 truncate max-w-[140px] sm:max-w-xs">
                query: &ldquo;{searchTerm}&rdquo;
              </span>
            )}
            {typeFilter !== 'all' && (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 capitalize">
                type: {typeFilter.replace('_', ' ')}
              </span>
            )}
            {stockStatusFilter !== 'all' && (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                condition: {stockStatusFilter.replace(/_/g, ' ')}
              </span>
            )}
          </div>
          <span className="font-medium text-slate-700 hidden sm:inline">
            Filtered Inventory
          </span>
        </div>
      )}
    </section>
  )
}

export default InventoryFilters
