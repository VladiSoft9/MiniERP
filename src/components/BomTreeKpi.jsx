import { useMemo } from 'react'
import { GitBranch, Layers, Boxes } from 'lucide-react'

function BomTreeKpi({
  selectedItem = null,
  quantity = 1,
  flatNodes = [],
  loading = false,
}) {
  const stats = useMemo(() => {
    const totalLines = flatNodes.length
    const uniqueComponentIds = new Set(flatNodes.map((n) => n.component_id))
    const directCount = flatNodes.filter((n) => n.depth_level === 1).length
    const maxDepth = flatNodes.reduce(
      (max, n) => Math.max(max, Number(n.depth_level || 1)),
      0
    )

    const semiFinishedCount = flatNodes.filter(
      (n) => n.component_type === 'semi_finished'
    ).length
    const rawMaterialCount = flatNodes.filter(
      (n) => n.component_type === 'raw_material'
    ).length
    const scrapLinesCount = flatNodes.filter(
      (n) => Number(n.scrap_factor || 0) > 0
    ).length

    return {
      totalLines,
      uniqueCount: uniqueComponentIds.size,
      directCount,
      maxDepth,
      semiFinishedCount,
      rawMaterialCount,
      scrapLinesCount,
    }
  }, [flatNodes])

  const parsedQty = Number(quantity)
  const displayQty =
    Number.isFinite(parsedQty) && parsedQty > 0
      ? parsedQty.toLocaleString()
      : '—'
  const uom = selectedItem?.unit_of_measure || 'pcs'

  return (
    <section
      aria-label="BOM Composition Summary"
      className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3"
    >
      {/* Card 1: Target Build Quantity */}
      <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-[#193b35]/30 hover:shadow-lg hover:shadow-[#193b35]/8 cursor-default">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#d4e8a8] via-[#e69c78] to-transparent transition-all duration-300 group-hover:h-1.5" />
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 transition-colors group-hover:text-slate-700">
              Target Quantity
            </p>
            <h2 className="mt-1 font-mono text-2xl font-bold tracking-tight text-[#193b35] transition-transform duration-300 group-hover:scale-[1.02] origin-left">
              {loading && !selectedItem ? '...' : displayQty}
              <span className="ml-1.5 text-sm font-normal text-slate-400">
                {uom}
              </span>
            </h2>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#193b35]/8 text-[#193b35] ring-1 ring-[#193b35]/15 transition-all duration-300 ease-out group-hover:scale-110 group-hover:bg-[#193b35] group-hover:text-white group-hover:ring-[#193b35] group-hover:shadow-md group-hover:shadow-[#193b35]/20">
            <GitBranch size={22} />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 truncate">
          {selectedItem ? (
            <>
              <span className="font-mono font-semibold text-slate-700">
                {selectedItem.code}
              </span>
              <span className="truncate">{selectedItem.name}</span>
            </>
          ) : (
            <span>Select a finished or semi-finished item</span>
          )}
        </div>
      </div>

      {/* Card 2: Total BOM Components & Hierarchy Depth */}
      <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-emerald-500/40 hover:shadow-lg hover:shadow-emerald-500/10 cursor-default">
        <div className="absolute inset-x-0 top-0 h-1 bg-emerald-500 transition-all duration-300 group-hover:h-1.5 group-hover:bg-emerald-600" />
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 transition-colors group-hover:text-slate-700">
              Total BOM Lines
            </p>
            <h2 className="mt-1 font-mono text-2xl font-bold tracking-tight text-slate-900 transition-transform duration-300 group-hover:scale-[1.02] origin-left">
              {loading ? '...' : stats.totalLines}
              <span className="ml-1.5 text-sm font-normal text-slate-400">
                {stats.totalLines === 1 ? 'component' : 'components'}
              </span>
            </h2>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 ring-1 ring-emerald-500/20 transition-all duration-300 ease-out group-hover:scale-110 group-hover:bg-emerald-600 group-hover:text-white group-hover:ring-emerald-600 group-hover:shadow-md group-hover:shadow-emerald-600/20">
            <Layers size={22} />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <span className="font-semibold text-emerald-700">
            {stats.directCount} direct
          </span>
          <span>&bull;</span>
          <span>
            {stats.maxDepth} BOM {stats.maxDepth === 1 ? 'level' : 'levels'}
          </span>
          {stats.uniqueCount > 0 && stats.uniqueCount !== stats.totalLines && (
            <>
              <span>&bull;</span>
              <span>{stats.uniqueCount} unique</span>
            </>
          )}
        </div>
      </div>

      {/* Card 3: Material Breakdown & Scrap Allowances */}
      <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-[#8f4724]/40 hover:shadow-lg hover:shadow-[#8f4724]/10 cursor-default">
        <div className="absolute inset-x-0 top-0 h-1 bg-[#8f4724] transition-all duration-300 group-hover:h-1.5 group-hover:bg-[#a6532a]" />
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 transition-colors group-hover:text-slate-700">
              Material Structure
            </p>
            <h2 className="mt-1 font-mono text-2xl font-bold tracking-tight text-slate-900 transition-transform duration-300 group-hover:scale-[1.02] origin-left">
              {loading ? '...' : stats.rawMaterialCount}
              <span className="ml-1.5 text-sm font-normal text-slate-400">
                raw {stats.rawMaterialCount === 1 ? 'material' : 'materials'}
              </span>
            </h2>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#8f4724]/10 text-[#8f4724] ring-1 ring-[#8f4724]/20 transition-all duration-300 ease-out group-hover:scale-110 group-hover:bg-[#8f4724] group-hover:text-white group-hover:ring-[#8f4724] group-hover:shadow-md group-hover:shadow-[#8f4724]/20">
            <Boxes size={22} />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <span className="font-semibold text-[#8f4724]">
            {stats.semiFinishedCount} sub-{stats.semiFinishedCount === 1 ? 'assembly' : 'assemblies'}
          </span>
          <span>&bull;</span>
          <span>
            {stats.scrapLinesCount} with scrap factor
          </span>
        </div>
      </div>
    </section>
  )
}

export default BomTreeKpi
