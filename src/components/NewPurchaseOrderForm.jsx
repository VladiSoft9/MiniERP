import { useEffect, useState, useId, useMemo } from 'react'
import {
  X,
  ClipboardList,
  Plus,
  Boxes,
  Building2,
  Calendar,
  AlertCircle,
  Loader2,
  Tag,
  Hash,
  ArrowRight,
  Info,
} from 'lucide-react'
import {
  fetchPurchasableItems,
  createPurchaseOrder,
  generateNextPoNumber,
} from '../services/purchaseOrders'
import { formatCurrency } from '../utils/formatters'

function NewPurchaseOrderForm({ onClose, onOrderCreated, existingOrders = [] }) {
  const formId = useId()

  const [itemMode, setItemMode] = useState('existing')
  const [items, setItems] = useState([])
  const [loadingItems, setLoadingItems] = useState(true)
  const [selectedItemId, setSelectedItemId] = useState('')

  const [newItemCode, setNewItemCode] = useState('')
  const [newItemName, setNewItemName] = useState('')
  const [newItemUom, setNewItemUom] = useState('pcs')
  const [newItemCost, setNewItemCost] = useState('')
  const [newItemDescription, setNewItemDescription] = useState('')

  const [orderNumber, setOrderNumber] = useState(() => generateNextPoNumber(existingOrders))
  const [supplierName, setSupplierName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [unitPrice, setUnitPrice] = useState('')
  const [orderDate, setOrderDate] = useState(() => new Date().toISOString().split('T')[0])
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('')
  const [status, setStatus] = useState('ordered')
  const [notes, setNotes] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const supplierSuggestions = useMemo(() => {
    const unique = new Set()
    existingOrders.forEach((o) => {
      if (o.supplier_name?.trim()) unique.add(o.supplier_name.trim())
    })
    return Array.from(unique).sort()
  }, [existingOrders])

  useEffect(() => {
    let cancelled = false
    fetchPurchasableItems()
      .then((data) => {
        if (cancelled) return
        setItems(data)
        if (data.length > 0) {
          setSelectedItemId(data[0].id)
          if (data[0].standard_cost != null) {
            setUnitPrice(String(data[0].standard_cost))
          }
        }
      })
      .catch((err) => {
        console.error(err)
        if (!cancelled) setError('Failed to load raw materials catalog. Please retry.')
      })
      .finally(() => {
        if (!cancelled) setLoadingItems(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !submitting) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, submitting])

  const handleItemSelectChange = (id) => {
    setSelectedItemId(id)
    const found = items.find((item) => item.id === id)
    if (found && found.standard_cost != null) {
      setUnitPrice(String(found.standard_cost))
    }
  }

  const currentSelectedItem = items.find((item) => item.id === selectedItemId)

  const currentUom =
    itemMode === 'existing'
      ? currentSelectedItem?.unit_of_measure || 'pcs'
      : newItemUom || 'pcs'

  const numQty = Math.max(0, parseFloat(quantity) || 0)
  const numPrice = Math.max(0, parseFloat(unitPrice) || 0)
  const computedTotalValue = numQty * numPrice

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)

    if (!orderNumber.trim()) {
      setError('Please provide a purchase order number.')
      return
    }
    if (!supplierName.trim()) {
      setError('Please provide the supplier name.')
      return
    }
    if (numQty <= 0) {
      setError('Quantity must be greater than zero.')
      return
    }
    if (numPrice < 0) {
      setError('Unit price cannot be negative.')
      return
    }
    if (itemMode === 'existing' && !selectedItemId) {
      setError('Please select a raw material from the catalog.')
      return
    }
    if (itemMode === 'new') {
      if (!newItemCode.trim()) {
        setError('Please provide a unique raw material code (e.g. RM-ALU-01).')
        return
      }
      if (!newItemName.trim()) {
        setError('Please provide a raw material name.')
        return
      }
    }

    setSubmitting(true)

    try {
      const orderInsert = {
        order_number: orderNumber.trim(),
        supplier_name: supplierName.trim(),
        item_id: itemMode === 'existing' ? selectedItemId : null,
        quantity: numQty,
        unit_price: numPrice,
        status,
        order_date: orderDate || new Date().toISOString().split('T')[0],
        expected_delivery_date: expectedDeliveryDate || null,
        notes: notes.trim() || null,
      }

      const newItemInsert =
        itemMode === 'new'
          ? {
              code: newItemCode.trim().toUpperCase(),
              name: newItemName.trim(),
              type: 'raw_material',
              unit_of_measure: newItemUom.trim() || 'pcs',
              standard_cost: parseFloat(newItemCost) || 0,
              description: newItemDescription.trim() || null,
            }
          : null

      const createdOrder = await createPurchaseOrder({
        orderData: orderInsert,
        newItemData: newItemInsert,
      })

      if (onOrderCreated) onOrderCreated(createdOrder)
      onClose()
    } catch (err) {
      console.error(err)
      setError(err?.message || 'Failed to create purchase order. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${formId}-title`}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-hidden transition-all"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose()
      }}
    >
      <div className="relative w-full sm:max-w-2xl max-h-[94dvh] sm:max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-slate-200/90 bg-[#fafbf9] shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
        {/* Header */}
        <div className="shrink-0 relative border-b border-slate-100 bg-[#193b35] px-5 py-4 sm:px-6 sm:py-5 text-white">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#d4e8a8] via-[#e69c78] to-transparent" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#d4e8a8] shadow-inner">
                <ClipboardList size={20} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2
                    id={`${formId}-title`}
                    className="text-base sm:text-lg font-bold text-white tracking-tight truncate"
                  >
                    New Purchase Order
                  </h2>
                  <span className="hidden sm:inline-flex rounded-md bg-[#d4e8a8]/20 px-2 py-0.5 text-[11px] font-mono font-medium text-[#d4e8a8]">
                    {orderNumber}
                  </span>
                </div>
                <p className="text-xs text-[#b8c9bd] truncate">
                  Please fill the form below to create a new supplier purchase order.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              aria-label="Close dialog"
              className="size-8.5 shrink-0 flex items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form
          id={`${formId}-form`}
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-5 text-slate-800"
        >
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/95 p-3.5 text-xs text-rose-800 shadow-2xs">
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-rose-600" />
              <span className="leading-relaxed font-medium">{error}</span>
            </div>
          )}

          {/* Section 1: Raw Material Selection */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex size-6 items-center justify-center rounded-md bg-[#193b35]/10 text-xs font-bold text-[#193b35]">
                  1
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Raw Material Selection
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Only raw materials can be purchased. Semi-finished and finished goods are made in-house.
                  </p>
                </div>
              </div>

              <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs self-start sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setItemMode('existing')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-all cursor-pointer ${
                    itemMode === 'existing'
                      ? 'bg-[#193b35] text-white shadow-2xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Tag size={13} />
                  <span>Catalog Material</span>
                </button>

                <button
                  type="button"
                  onClick={() => setItemMode('new')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-all cursor-pointer ${
                    itemMode === 'new'
                      ? 'bg-[#193b35] text-white shadow-2xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Plus size={13} />
                  <span>Register New</span>
                </button>
              </div>
            </div>

            {itemMode === 'existing' && (
              <div className="space-y-3 pt-1">
                {loadingItems ? (
                  <div className="flex items-center justify-center py-6 text-xs text-slate-500 rounded-xl border border-slate-100 bg-slate-50/50">
                    <Loader2 size={16} className="animate-spin mr-2 text-[#193b35]" />
                    <span>Loading raw materials from database...</span>
                  </div>
                ) : items.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500 rounded-xl border border-slate-200/80 bg-slate-50">
                    No raw materials found in the catalog. You can register a new one above.
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="relative">
                      <label htmlFor={`${formId}-existing-item`} className="sr-only">
                        Select Raw Material
                      </label>
                      <select
                        id={`${formId}-existing-item`}
                        value={selectedItemId}
                        onChange={(e) => handleItemSelectChange(e.target.value)}
                        className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50/50 pl-3.5 pr-9 text-xs sm:text-sm font-medium text-slate-800 shadow-2xs focus:border-[#193b35] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#193b35] transition-colors cursor-pointer"
                      >
                        {items.map((it) => (
                          <option key={it.id} value={it.id}>
                            {it.name} [{it.code}] ({it.unit_of_measure})
                          </option>
                        ))}
                      </select>
                      <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                        <svg className="size-4" viewBox="0 0 20 20" fill="currentColor">
                          <path
                            fillRule="evenodd"
                            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </div>
                    </div>

                    {currentSelectedItem && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-sky-200/70 bg-sky-50/40 p-3.5 shadow-2xs">
                        <div className="flex items-center gap-3">
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 font-bold">
                            <Boxes size={20} />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-xs sm:text-sm text-slate-900">
                                {currentSelectedItem.name}
                              </span>
                              <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 border border-slate-200">
                                {currentSelectedItem.code}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500">
                              Raw Material &bull; Unit:{' '}
                              <strong className="text-slate-700">{currentSelectedItem.unit_of_measure}</strong>
                            </p>
                          </div>
                        </div>

                        <div className="text-right sm:border-l sm:border-sky-200/70 sm:pl-4">
                          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-medium">
                            Standard Cost
                          </span>
                          <p className="font-mono text-xs sm:text-sm font-bold text-[#193b35]">
                            {currentSelectedItem.standard_cost != null
                              ? formatCurrency(currentSelectedItem.standard_cost)
                              : '—'}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {itemMode === 'new' && (
              <div className="rounded-xl border border-sky-200/80 bg-sky-50/40 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-200/60 pb-2.5">
                  <span className="text-xs font-semibold text-sky-900 flex items-center gap-1.5">
                    <Info size={14} className="text-sky-700 shrink-0" />
                    <span>New material will be added to the Items master catalog</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-bold text-sky-800 ring-1 ring-sky-300/60">
                    <Boxes size={11} />
                    Raw Material
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor={`${formId}-item-code`} className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Material Code *
                    </label>
                    <input
                      id={`${formId}-item-code`}
                      type="text"
                      required
                      value={newItemCode}
                      onChange={(e) => setNewItemCode(e.target.value.toUpperCase())}
                      placeholder="RM-ALU-6061"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs uppercase text-slate-800 placeholder:text-slate-400 focus:border-[#193b35] focus:outline-none focus:ring-1 focus:ring-[#193b35] transition-colors"
                    />
                  </div>

                  <div>
                    <label htmlFor={`${formId}-item-name`} className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Material Name *
                    </label>
                    <input
                      id={`${formId}-item-name`}
                      type="text"
                      required
                      value={newItemName}
                      onChange={(e) => setNewItemName(e.target.value)}
                      placeholder="e.g. Titanium Bolt Pack M6"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#193b35] focus:outline-none focus:ring-1 focus:ring-[#193b35] transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor={`${formId}-item-uom`} className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Unit of Measure
                    </label>
                    <select
                      id={`${formId}-item-uom`}
                      value={newItemUom}
                      onChange={(e) => setNewItemUom(e.target.value)}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:border-[#193b35] focus:outline-none focus:ring-1 focus:ring-[#193b35] transition-colors cursor-pointer"
                    >
                      <option value="pcs">Pieces (pcs)</option>
                      <option value="pair">Pair (pair)</option>
                      <option value="set">Set (set)</option>
                      <option value="kg">Kilograms (kg)</option>
                      <option value="m">Meters (m)</option>
                      <option value="l">Liters (l)</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor={`${formId}-item-cost`} className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Standard Cost (€)
                    </label>
                    <input
                      id={`${formId}-item-cost`}
                      type="number"
                      step="0.01"
                      min="0"
                      value={newItemCost}
                      onChange={(e) => {
                        setNewItemCost(e.target.value)
                        setUnitPrice(e.target.value)
                      }}
                      placeholder="0.00"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs text-slate-800 focus:border-[#193b35] focus:outline-none focus:ring-1 focus:ring-[#193b35] transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor={`${formId}-item-desc`} className="block text-[11px] font-medium text-slate-700 mb-1">
                    Item Description (Optional)
                  </label>
                  <input
                    id={`${formId}-item-desc`}
                    type="text"
                    value={newItemDescription}
                    onChange={(e) => setNewItemDescription(e.target.value)}
                    placeholder="Short specification or supplier notes..."
                    className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#193b35] focus:outline-none focus:ring-1 focus:ring-[#193b35] transition-colors"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Section 2: Order Details & Pricing */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <div className="flex size-6 items-center justify-center rounded-md bg-[#193b35]/10 text-xs font-bold text-[#193b35]">
                2
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Order Details &amp; Pricing
                </h3>
                <p className="text-[11px] text-slate-500">
                  Assign PO number, supplier name, quantities, pricing, and delivery date.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor={`${formId}-order-num`} className="block text-[11px] font-semibold text-slate-700 mb-1">
                  PO Number *
                </label>
                <div className="relative">
                  <Hash size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id={`${formId}-order-num`}
                    type="text"
                    required
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    placeholder="PO-2026-006"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-8.5 pr-3 font-mono text-xs font-semibold text-[#193b35] focus:border-[#193b35] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#193b35] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor={`${formId}-supplier`} className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Supplier Name *
                </label>
                <div className="relative">
                  <Building2 size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id={`${formId}-supplier`}
                    type="text"
                    list={`${formId}-suppliers`}
                    required
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    placeholder="e.g. AluMetals International B.V."
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-8.5 pr-3 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#193b35] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#193b35] transition-colors"
                  />
                  {supplierSuggestions.length > 0 && (
                    <datalist id={`${formId}-suppliers`}>
                      {supplierSuggestions.map((s) => (
                        <option key={s} value={s} />
                      ))}
                    </datalist>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor={`${formId}-quantity`} className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Order Quantity *
                </label>
                <div className="relative">
                  <input
                    id={`${formId}-quantity`}
                    type="number"
                    required
                    min="0.01"
                    step="any"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-3 pr-14 font-mono text-xs sm:text-sm font-semibold text-slate-900 focus:border-[#193b35] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#193b35] transition-colors"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 uppercase">
                    {currentUom}
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor={`${formId}-unit-price`} className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Unit Purchase Price (€) *
                </label>
                <div className="relative">
                  <input
                    id={`${formId}-unit-price`}
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    placeholder="0.00"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-3 pr-8 font-mono text-xs sm:text-sm font-semibold text-slate-900 focus:border-[#193b35] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#193b35] transition-colors"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    €
                  </span>
                </div>
              </div>
            </div>

            {/* Financial Summary Box */}
            <div className="rounded-xl border border-[#193b35]/20 bg-gradient-to-br from-[#193b35]/5 via-[#f5f8f3] to-[#e69c78]/10 p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Computed Order Value
                  </span>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                    <span className="font-mono font-semibold text-slate-800">{numQty}</span>
                    <span>{currentUom}</span>
                    <span>&times;</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {formatCurrency(numPrice)}
                    </span>
                    <ArrowRight size={12} className="text-slate-400" />
                  </div>
                </div>

                <div className="sm:text-right">
                  <div className="font-mono text-xl sm:text-2xl font-bold tracking-tight text-[#193b35]">
                    {formatCurrency(computedTotalValue)}
                  </div>
                  <span className="text-[10px] text-slate-500">Total purchase cost (EUR)</span>
                </div>
              </div>
            </div>

            {/* Dates & Status */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label htmlFor={`${formId}-order-date`} className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Order Date
                </label>
                <div className="relative">
                  <Calendar size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id={`${formId}-order-date`}
                    type="date"
                    value={orderDate}
                    onChange={(e) => setOrderDate(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-8.5 pr-2.5 text-xs text-slate-900 focus:border-[#193b35] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#193b35] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor={`${formId}-expected-date`} className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Expected Delivery
                </label>
                <div className="relative">
                  <Calendar size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id={`${formId}-expected-date`}
                    type="date"
                    value={expectedDeliveryDate}
                    onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-8.5 pr-2.5 text-xs text-slate-900 focus:border-[#193b35] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#193b35] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor={`${formId}-status`} className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Order Status
                </label>
                <select
                  id={`${formId}-status`}
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs font-medium text-slate-900 focus:border-[#193b35] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#193b35] transition-colors cursor-pointer"
                >
                  <option value="ordered">Ordered</option>
                  <option value="in_transit">In Transit</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor={`${formId}-notes`} className="block text-[11px] font-medium text-slate-700 mb-1">
                Order Notes (Optional)
              </label>
              <textarea
                id={`${formId}-notes`}
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Carrier tracking number, delivery dock instructions, payment terms..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#193b35] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#193b35] transition-colors"
              />
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="shrink-0 bg-white/95 backdrop-blur-xs border-t border-slate-200/80 px-4 py-3 sm:px-6 sm:py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center justify-between sm:justify-start gap-2">
            <span className="text-xs text-slate-500">Order Total:</span>
            <span className="font-mono text-base font-bold text-[#193b35]">
              {formatCurrency(computedTotalValue)}
            </span>
          </div>

          <div className="flex items-center gap-2.5 justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="flex-1 sm:flex-none h-10 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              form={`${formId}-form`}
              disabled={submitting}
              className="flex-1 sm:flex-none inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#193b35] px-5 text-xs font-semibold text-white shadow-xs hover:bg-[#234f47] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#193b35] transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <Plus size={14} />
                  <span>Create Purchase Order</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default NewPurchaseOrderForm
