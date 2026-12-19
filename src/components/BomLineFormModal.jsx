import { useState, useEffect, useMemo } from 'react'
import { X, GitBranch, Pencil, Plus, Check, AlertCircle, Loader2 } from 'lucide-react'
import { createBomLine, updateBomLine } from '../services/bom'

function getDisallowedIds(bomLines, parentId, editingLineId = null) {
  const disallowed = new Set([parentId])

  for (const line of bomLines) {
    if (line.parent_item_id === parentId && line.id !== editingLineId) {
      disallowed.add(line.component_item_id)
    }
  }

  // Exclude ancestors of parentId to prevent circular BOM loops
  const queue = [parentId]
  while (queue.length > 0) {
    const current = queue.shift()
    for (const line of bomLines) {
      if (line.component_item_id === current && !disallowed.has(line.parent_item_id)) {
        disallowed.add(line.parent_item_id)
        queue.push(line.parent_item_id)
      }
    }
  }

  return disallowed
}

function BomLineFormModal({
  isOpen,
  onClose,
  onSuccess,
  parentItem,
  items = [],
  bomLines = [],
  editingNode = null,
}) {
  const isEdit = Boolean(editingNode?.bomLineId)

  const [componentId, setComponentId] = useState(editingNode?.component_id || '')
  const [quantity, setQuantity] = useState(
    editingNode?.unit_qty != null ? String(editingNode.unit_qty) : '1'
  )
  const [scrapPercent, setScrapPercent] = useState(
    editingNode?.scrap_factor != null
      ? String(Math.round(Number(editingNode.scrap_factor) * 10000) / 100)
      : '0'
  )
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState(null)

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isSubmitting, onClose])

  const availableComponents = useMemo(() => {
    if (!parentItem?.id) return []
    const disallowed = getDisallowedIds(bomLines, parentItem.id, editingNode?.bomLineId || null)
    return items.filter((item) => !disallowed.has(item.id))
  }, [items, bomLines, parentItem, editingNode])

  const selectedComponent = useMemo(
    () => items.find((item) => item.id === componentId) || null,
    [items, componentId]
  )

  if (!isOpen || !parentItem) return null

  const parsedQty = Number(quantity)
  const parsedScrapPct = Number(scrapPercent || 0)
  const effectiveQty =
    Number.isFinite(parsedQty) && parsedQty > 0 && Number.isFinite(parsedScrapPct) && parsedScrapPct >= 0
      ? Number((parsedQty * (1 + parsedScrapPct / 100)).toFixed(4))
      : null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError(null)

    if (!componentId) {
      setFormError('Please select a component item.')
      return
    }
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      setFormError('Quantity must be greater than 0.')
      return
    }
    if (!Number.isFinite(parsedScrapPct) || parsedScrapPct < 0) {
      setFormError('Scrap factor cannot be negative.')
      return
    }

    const scrapDecimal = Number((parsedScrapPct / 100).toFixed(6))

    try {
      setIsSubmitting(true)
      const saved = isEdit
        ? await updateBomLine(editingNode.bomLineId, {
          component_item_id: componentId,
          quantity: parsedQty,
          scrap_factor: scrapDecimal,
        })
        : await createBomLine({
          parent_item_id: parentItem.id,
          component_item_id: componentId,
          quantity: parsedQty,
          scrap_factor: scrapDecimal,
        })

      onSuccess(saved, isEdit ? 'updated' : 'created')
      onClose()
    } catch (err) {
      console.error('Failed to save BOM line:', err)
      setFormError(err.message || 'Failed to save BOM line. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bom-line-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose()
      }}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in zoom-in-95 duration-150 flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 relative border-b border-[#193b35]/20 bg-[#193b35] px-5 py-4 sm:px-6 sm:py-5 text-white">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#d4e8a8] via-[#e69c78] to-transparent" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#d4e8a8] shadow-inner">
                {isEdit ? <Pencil size={19} /> : <GitBranch size={19} />}
              </div>
              <div className="min-w-0">
                <h2 id="bom-line-modal-title" className="text-base sm:text-lg font-bold tracking-tight truncate">
                  {isEdit ? 'Edit BOM Component' : 'Add BOM Component'}
                </h2>
                <p className="text-xs text-[#b8c9bd] truncate">
                  Parent: [{parentItem.code}] {parentItem.name}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label="Close dialog"
              className="size-8.5 shrink-0 flex items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 text-slate-800">
            {formError && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/95 p-3.5 text-xs text-rose-800 shadow-2xs">
                <AlertCircle size={16} className="mt-0.5 shrink-0 text-rose-600" />
                <span className="font-medium leading-relaxed">{formError}</span>
              </div>
            )}

            <div>
              <label htmlFor="bom-component-select" className="block text-[11px] font-semibold text-slate-700 mb-1">
                Component Item *
              </label>
              <select
                id="bom-component-select"
                value={componentId}
                onChange={(e) => setComponentId(e.target.value)}
                required
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:border-[#193b35] focus:outline-none focus:ring-1 focus:ring-[#193b35] cursor-pointer"
              >
                <option value="" disabled>
                  Select a component or sub-assembly...
                </option>
                {availableComponents.map((item) => (
                  <option key={item.id} value={item.id}>
                    [{item.code}] {item.name} ({item.unit_of_measure || 'pcs'})
                  </option>
                ))}
              </select>
              {availableComponents.length === 0 && (
                <p className="mt-1 text-[11px] text-amber-700">
                  No eligible components remaining for this parent item.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="bom-qty-input" className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Quantity per Parent Unit *
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="bom-qty-input"
                    type="number"
                    step="any"
                    min="0.0001"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs text-slate-800 focus:border-[#193b35] focus:outline-none focus:ring-1 focus:ring-[#193b35]"
                  />
                  <span className="inline-flex h-10 shrink-0 items-center rounded-xl border border-slate-200 bg-slate-50 px-2.5 font-mono text-xs text-slate-600">
                    {selectedComponent?.unit_of_measure || editingNode?.unit_of_measure || 'pcs'}
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="bom-scrap-input" className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Scrap Allowance (%)
                </label>
                <div className="relative">
                  <input
                    id="bom-scrap-input"
                    type="number"
                    step="any"
                    min="0"
                    value={scrapPercent}
                    onChange={(e) => setScrapPercent(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-3 pr-8 font-mono text-xs text-slate-800 focus:border-[#193b35] focus:outline-none focus:ring-1 focus:ring-[#193b35]"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                    %
                  </span>
                </div>
              </div>
            </div>

            {effectiveQty !== null && (
              <div className="rounded-xl border border-slate-200/80 bg-[#f7faf5] px-4 py-3 text-xs text-slate-600 flex items-center justify-between">
                <span>Effective quantity per parent unit (incl. scrap):</span>
                <span className="font-mono font-bold text-[#193b35]">
                  {effectiveQty.toLocaleString(undefined, { maximumFractionDigits: 4 })}{' '}
                  {selectedComponent?.unit_of_measure || editingNode?.unit_of_measure || 'pcs'}
                </span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/50 px-6 py-4 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="inline-flex h-9.5 items-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || availableComponents.length === 0}
              className="inline-flex h-9.5 items-center gap-2 rounded-xl bg-[#193b35] px-5 text-xs font-semibold text-white shadow-xs hover:bg-[#234f47] cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>{isEdit ? 'Updating...' : 'Adding...'}</span>
                </>
              ) : isEdit ? (
                <>
                  <Check size={14} />
                  <span>Update Line</span>
                </>
              ) : (
                <>
                  <Plus size={14} />
                  <span>Add Component</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default BomLineFormModal
