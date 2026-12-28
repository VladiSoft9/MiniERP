import supabase from './supabase'
import { PURCHASE_ORDER_STATUSES, isPurchaseStatusLocked } from '../utils/purchaseOrderStatuses'

const PO_SELECT = `
  id,
  order_number,
  supplier_name,
  item_id,
  quantity,
  unit_price,
  total_value,
  status,
  order_date,
  expected_delivery_date,
  notes,
  created_at,
  received_at,
  item:items (
    id,
    code,
    name,
    type,
    unit_of_measure,
    standard_cost
  )
`

export async function fetchPurchaseOrders() {
  const { data, error } = await supabase
    .from('purchase_orders')
    .select(PO_SELECT)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching purchase orders:', error)
    throw error
  }

  return data ?? []
}

export async function fetchPurchasableItems() {
  const { data, error } = await supabase
    .from('items')
    .select('id, code, name, type, unit_of_measure, standard_cost')
    .eq('type', 'raw_material')
    .order('name', { ascending: true })

  if (error) {
    console.error('Error fetching raw materials:', error)
    throw error
  }

  return data || []
}

export async function createPurchaseOrder({ orderData, newItemData = null }) {
  let itemId = orderData.item_id

  if (newItemData) {
    const { data: createdItem, error: itemError } = await supabase
      .from('items')
      .insert({
        code: newItemData.code.trim().toUpperCase(),
        name: newItemData.name.trim(),
        type: 'raw_material',
        unit_of_measure: newItemData.unit_of_measure || 'pcs',
        standard_cost: Number(newItemData.standard_cost) || 0,
        description: newItemData.description?.trim() || null,
      })
      .select()
      .single()

    if (itemError) {
      console.error('Error creating new raw material:', itemError)
      if (itemError.code === '23505') {
        throw new Error(`An item with code "${newItemData.code}" already exists.`)
      }
      throw new Error(`Failed to create raw material: ${itemError.message}`)
    }

    itemId = createdItem.id
  }

  if (!itemId) {
    throw new Error('A raw material must be selected or registered.')
  }

  if (!newItemData) {
    const { data: selectedItem, error: checkError } = await supabase
      .from('items')
      .select('id, type, name')
      .eq('id', itemId)
      .single()

    if (checkError || !selectedItem) {
      throw new Error('Selected raw material could not be found.')
    }
    if (selectedItem.type !== 'raw_material') {
      throw new Error(
        `"${selectedItem.name}" cannot be purchased because only raw materials can be ordered.`
      )
    }
  }

  const quantity = Number(orderData.quantity)
  const unitPrice = Number(orderData.unit_price)

  const { data: createdOrder, error: orderError } = await supabase
    .from('purchase_orders')
    .insert({
      order_number: orderData.order_number.trim(),
      supplier_name: orderData.supplier_name.trim(),
      item_id: itemId,
      quantity,
      unit_price: unitPrice,
      status: orderData.status || 'ordered',
      order_date: orderData.order_date || new Date().toISOString().split('T')[0],
      expected_delivery_date: orderData.expected_delivery_date || null,
      notes: orderData.notes?.trim() || null,
    })
    .select(PO_SELECT)
    .single()

  if (orderError) {
    console.error('Error creating purchase order:', orderError)
    if (orderError.code === '23505') {
      throw new Error(`Purchase order number "${orderData.order_number}" already exists.`)
    }
    throw new Error(`Failed to create purchase order: ${orderError.message}`)
  }

  return createdOrder
}

export async function updatePurchaseOrderStatus(orderId, newStatus, currentStatus = null) {
  if (!orderId) {
    throw new Error('Order ID is required to update status.')
  }

  if (currentStatus && isPurchaseStatusLocked(currentStatus)) {
    throw new Error('Received purchase orders are final and cannot be modified.')
  }

  const isValidStatus = PURCHASE_ORDER_STATUSES.some((s) => s.key === newStatus)
  if (!isValidStatus) {
    throw new Error(
      `Invalid status "${newStatus}". Must be one of: ${PURCHASE_ORDER_STATUSES.map((s) => s.key).join(', ')}`
    )
  }

  const isReceiving = newStatus === 'received'
  const updatePayload = {
    status: newStatus,
    ...(isReceiving ? { received_at: new Date().toISOString() } : {}),
  }

  const { data: updatedOrder, error } = await supabase
    .from('purchase_orders')
    .update(updatePayload)
    .eq('id', orderId)
    .neq('status', 'received')
    .select(PO_SELECT)
    .single()

  if (error) {
    console.error('Error updating purchase order status:', error)
    throw new Error(`Failed to update status: ${error.message}`)
  }

  // Record stock receipt in inventory_transactions when PO is marked as received
  if (isReceiving) {
    const { error: bookingError } = await supabase
      .from('inventory_transactions')
      .insert({
        item_id: updatedOrder.item_id,
        quantity: Number(updatedOrder.quantity),
        transaction_type: 'receipt',
        reference_type: 'purchase_order',
        reference_id: updatedOrder.id,
        location: 'Main Warehouse',
        notes: `Receipt for ${updatedOrder.order_number} from ${updatedOrder.supplier_name}`,
      })

    if (bookingError) {
      console.error('Error recording inventory receipt:', bookingError)
      // Roll back status so purchase_orders and inventory_transactions stay consistent
      await supabase
        .from('purchase_orders')
        .update({ status: currentStatus || 'ordered', received_at: null })
        .eq('id', orderId)

      throw new Error(`Failed to record inventory receipt: ${bookingError.message}`)
    }
  }

  return updatedOrder
}

export function generateNextPoNumber(existingOrders = []) {
  const currentYear = new Date().getFullYear()
  const prefix = `PO-${currentYear}-`

  let maxNum = 0
  for (const order of existingOrders) {
    if (order.order_number && order.order_number.startsWith(prefix)) {
      const numPart = parseInt(order.order_number.slice(prefix.length), 10)
      if (!isNaN(numPart) && numPart > maxNum) {
        maxNum = numPart
      }
    }
  }

  const nextNum = String(maxNum + 1).padStart(3, '0')
  return `${prefix}${nextNum}`
}
