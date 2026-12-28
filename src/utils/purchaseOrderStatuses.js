export const PURCHASE_ORDER_STATUSES = [
  {
    key: 'draft',
    label: 'Draft',
    description: 'Initial draft, pending approval or dispatch',
    badgeClasses: 'bg-slate-100 text-slate-700 border-slate-200 ring-1 ring-slate-400/15',
    dotClass: 'bg-slate-400',
    activeBg: 'bg-slate-50',
    isFinal: false,
  },
  {
    key: 'ordered',
    label: 'Ordered',
    description: 'PO sent to supplier & awaiting dispatch',
    badgeClasses: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-1 ring-emerald-500/15',
    dotClass: 'bg-emerald-500',
    activeBg: 'bg-emerald-50/60',
    isFinal: false,
  },
  {
    key: 'in_transit',
    label: 'In Transit',
    description: 'Shipment dispatched by supplier & on the way',
    badgeClasses: 'bg-amber-50 text-amber-700 border-amber-200 ring-1 ring-amber-500/15',
    dotClass: 'bg-amber-500',
    activeBg: 'bg-amber-50/60',
    isFinal: false,
  },
  {
    key: 'received',
    label: 'Received',
    description: 'Goods received into stock (Status locked)',
    badgeClasses: 'bg-sky-50 text-sky-700 border-sky-200 ring-1 ring-sky-500/15',
    dotClass: 'bg-sky-500',
    activeBg: 'bg-sky-50/60',
    isFinal: true,
  },
  {
    key: 'cancelled',
    label: 'Cancelled',
    description: 'Purchase order cancelled or voided',
    badgeClasses: 'bg-rose-50 text-rose-700 border-rose-200 ring-1 ring-rose-500/15',
    dotClass: 'bg-rose-500',
    activeBg: 'bg-rose-50/60',
    isFinal: false,
  },
]

export function isPurchaseStatusLocked(status) {
  return status === 'received'
}

export function getPurchaseStatusConfig(status) {
  return (
    PURCHASE_ORDER_STATUSES.find((s) => s.key === status) || {
      key: status || 'unknown',
      label: status || 'Unknown',
      description: 'Custom status',
      badgeClasses: 'bg-slate-100 text-slate-600 border-slate-200 ring-1 ring-slate-400/10',
      dotClass: 'bg-slate-400',
      activeBg: 'bg-slate-50',
      isFinal: false,
    }
  )
}
