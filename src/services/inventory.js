import supabase from './supabase'

export const PRODUCTION_PENDING_STATUSES = ['planned', 'in_progress', 'scheduled']

export const PURCHASE_PENDING_STATUSES = ['ordered', 'in_transit', 'pending', 'confirmed']

export const SALES_PENDING_STATUSES = ['confirmed', 'in_production', 'draft', 'ready_for_shipping']


export async function fetchInventoryData() {
  // Parallel fetch from Supabase
  const [
    { data: itemsData, error: itemsError },
    { data: stockData, error: stockError },
    { data: workOrdersData, error: workOrdersError },
    { data: salesOrdersData, error: salesOrdersError },
    { data: purchaseOrdersData, error: purchaseOrdersError },
  ] = await Promise.all([
    supabase
      .from('items')
      .select('id, code, name, type, unit_of_measure, standard_cost, description')
      .order('code', { ascending: true }),

    supabase
      .from('view_current_stock')
      .select('*'),

    supabase
      .from('work_orders')
      .select('id, order_number, item_id, quantity_planned, quantity_produced, status, due_date, start_date, notes'),

    supabase
      .from('sales_orders')
      .select('id, order_number, customer_name, item_id, quantity, unit_price, status, delivery_date, order_date')
      .order('created_at', { ascending: false }),

    supabase
      .from('purchase_orders')
      .select('id, order_number, supplier_name, item_id, quantity, unit_price, total_value, status, order_date, expected_delivery_date, notes')
      .order('created_at', { ascending: false }),
  ])

  const queryError =
    itemsError ||
    stockError ||
    workOrdersError ||
    salesOrdersError ||
    purchaseOrdersError

  if (queryError) throw queryError

  const items = itemsData ?? []
  const currentStock = stockData ?? []
  const workOrders = workOrdersData ?? []
  const salesOrders = salesOrdersData ?? []
  const purchaseOrders = purchaseOrdersData ?? []

  const currentStockByItemId = new Map()
  currentStock.forEach((row) => {
    currentStockByItemId.set(row.item_id, row)
  })

  const workOrdersByItemId = new Map()
  workOrders.forEach((wo) => {
    const isPending = PRODUCTION_PENDING_STATUSES.includes((wo.status || '').toLowerCase())
    if (!isPending) return

    const remainingQty = Math.max(0, Number(wo.quantity_planned || 0) - Number(wo.quantity_produced || 0))
    if (remainingQty <= 0) return

    const list = workOrdersByItemId.get(wo.item_id) || []
    list.push({
      ...wo,
      remaining_qty: remainingQty,
    })
    workOrdersByItemId.set(wo.item_id, list)
  })

  const purchaseOrdersByItemId = new Map()
  purchaseOrders.forEach((po) => {
    const isPending = PURCHASE_PENDING_STATUSES.includes((po.status || '').toLowerCase())
    if (!isPending) return

    const qty = Number(po.quantity || 0)
    if (qty <= 0) return

    const list = purchaseOrdersByItemId.get(po.item_id) || []
    list.push(po)
    purchaseOrdersByItemId.set(po.item_id, list)
  })

  const salesOrdersByItemId = new Map()
  salesOrders.forEach((so) => {
    const isPending = SALES_PENDING_STATUSES.includes((so.status || '').toLowerCase())
    if (!isPending) return

    const qty = Number(so.quantity || 0)
    if (qty <= 0) return

    const list = salesOrdersByItemId.get(so.item_id) || []
    list.push(so)
    salesOrdersByItemId.set(so.item_id, list)
  })

  const inventoryItems = items.map((item) => {
    const stockRow = currentStockByItemId.get(item.id)
    const stockQty = Number(stockRow?.on_hand_qty ?? 0)
    const standardCost = Number(item.standard_cost ?? 0)
    const stockValue = stockRow?.total_value != null ? Number(stockRow.total_value) : Number((stockQty * standardCost).toFixed(2))

    const itemWorkOrders = workOrdersByItemId.get(item.id) || []
    const onProductionQty = itemWorkOrders.reduce((sum, wo) => sum + Number(wo.remaining_qty || 0), 0)

    const itemPurchaseOrders = purchaseOrdersByItemId.get(item.id) || []
    const onPurchaseQty = itemPurchaseOrders.reduce((sum, po) => sum + Number(po.quantity || 0), 0)

    const itemSalesOrders = salesOrdersByItemId.get(item.id) || []
    const onSalesQty = itemSalesOrders.reduce((sum, so) => sum + Number(so.quantity || 0), 0)

    const projectedQty = Number((stockQty + onProductionQty + onPurchaseQty - onSalesQty).toFixed(2))

    const isOutOfStock = stockQty <= 0
    const isLowStock = !isOutOfStock && stockQty <= 15
    const isHighValue = stockValue >= 3000

    return {
      ...item,
      stockQty,
      stockValue,
      onProductionQty,
      productionOrders: itemWorkOrders,
      onPurchaseQty,
      purchaseOrders: itemPurchaseOrders,
      onSalesQty,
      salesOrders: itemSalesOrders,
      projectedQty,
      isOutOfStock,
      isLowStock,
      isAvailable: stockQty > 0,
      isHighValue,
    }
  })

  return {
    items: inventoryItems
  }
}
