import { useState, useEffect } from 'react'
import { Trash2, AlertTriangle, X, Loader2, Tag, AlertCircle } from 'lucide-react'
import { deleteBomLine } from '../services/bom'
import { getItemTypeBadge } from '../utils/itemTypes'

function DeleteBomLineModal({ isOpen, node, parentItem, onClose, onSuccess }) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isDeleting) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isDeleting, onClose])

  if (!isOpen || !node) return null

  const scrapPct = Math.round(Number(node.scrap_factor || 0) * 10000) / 100

  const handleDelete = async () => {
    try {
      setIsDeleting(true)
      setError(null)
      await deleteBomLine(node.bomLineId)
      onSuccess(node)
    } catch (err) {
      console.error('Failed to delete BOM line:', err)
      setError(err.message || 'Failed to delete BOM line.')
      setIsDeleting(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-bom-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) onClose()
      }}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in zoom-in-95 duration-150 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 relative border-b border-[#193b35]/20 bg-[#193b35] px-5 py-4 sm:px-6 sm:py-5 text-white">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#d4e8a8] via-[#e69c78] to-transparent" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#d4e8a8] shadow-inner">
                <Trash2 size={20} />
              </div>
              <div className="min-w-0">
                <h2 id="delete-bom-modal-title" className="text-base sm:text-lg font-bold tracking-tight truncate">
                  Remove BOM Component
                </h2>
                <p className="text-xs text-[#b8c9bd] truncate">
                  {parentItem ? `From [${parentItem.code}] ${parentItem.name}` : 'Bill of materials line removal'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              aria-label="Close dialog"
              className="size-8.5 shrink-0 flex items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 text-slate-800">
          <div className="flex items-start gap-3 rounded-xl border border-rose-200/90 bg-rose-50/70 p-3.5 text-xs text-rose-900 shadow-2xs">
            <div className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-rose-500/15 text-rose-700 mt-0.5">
              <AlertTriangle size={15} />
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-rose-950">Remove this component from the BOM?</p>
              <p className="text-rose-800/90 leading-relaxed">
                This only removes the BOM link—the catalog item itself remains in Item Master.
              </p>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/95 p-3.5 text-xs text-amber-900 shadow-2xs">
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-amber-700" />
              <p className="leading-relaxed">{error}</p>
            </div>
          )}

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                BOM Line Summary
              </span>
              {getItemTypeBadge(node.component_type)}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <span className="text-slate-500">Component</span>
                <p className="font-semibold text-slate-900 mt-0.5 text-sm">
                  {node.component_name}
                </p>
              </div>

              <div>
                <span className="text-slate-500 flex items-center gap-1">
                  <Tag size={12} className="text-slate-400" />
                  Code
                </span>
                <span className="mt-1 inline-block font-mono text-xs font-bold text-slate-900 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                  {node.component_code}
                </span>
              </div>

              <div>
                <span className="text-slate-500">Qty / Parent Unit</span>
                <p className="font-mono font-semibold text-slate-900 mt-1">
                  {Number(node.unit_qty).toLocaleString()} {node.unit_of_measure}
                  {scrapPct > 0 ? ` (+${scrapPct}% scrap)` : ''}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/50 px-6 py-4 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="h-9.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="inline-flex h-9.5 items-center gap-2 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white shadow-xs hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
          >
            {isDeleting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Removing...</span>
              </>
            ) : (
              <>
                <Trash2 size={14} />
                <span>Remove Component</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default DeleteBomLineModal
