import supabase from './supabase'
import { fetchItems } from './items'

const ELIGIBLE_PARENT_TYPES = new Set(['finished_good', 'semi_finished'])

const BOM_LINE_SELECT = `
  id,
  parent_item_id,
  component_item_id,
  quantity,
  scrap_factor,
  created_at,
  parent:items!bom_lines_parent_item_id_fkey(id, code, name, type, unit_of_measure),
  component:items!bom_lines_component_item_id_fkey(id, code, name, type, unit_of_measure)
`

export async function getBomLines() {
  const { data, error } = await supabase
    .from('bom_lines')
    .select(BOM_LINE_SELECT)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data || []
}

export async function fetchBomCatalogData() {
  const [items, bomLines] = await Promise.all([fetchItems(), getBomLines()])
  const eligibleParents = items.filter((item) => ELIGIBLE_PARENT_TYPES.has(item.type))
  return { items, eligibleParents, bomLines }
}

export async function createBomLine({ parent_item_id, component_item_id, quantity, scrap_factor = 0 }) {
  const { data, error } = await supabase
    .from('bom_lines')
    .insert([{
      parent_item_id,
      component_item_id,
      quantity: Number(quantity),
      scrap_factor: Number(scrap_factor) || 0,
    }])
    .select(BOM_LINE_SELECT)
    .single()

  if (error) {
    if (error.code === '23505') {
      throw new Error('This component is already assigned to the selected parent item.')
    }
    throw error
  }
  return data
}

export async function updateBomLine(id, { component_item_id, quantity, scrap_factor = 0 }) {
  const payload = {
    quantity: Number(quantity),
    scrap_factor: Number(scrap_factor) || 0,
  }

  if (component_item_id) {
    payload.component_item_id = component_item_id
  }

  const { data, error } = await supabase
    .from('bom_lines')
    .update(payload)
    .eq('id', id)
    .select(BOM_LINE_SELECT)
    .single()

  if (error) {
    if (error.code === '23505') {
      throw new Error('This component is already assigned to the selected parent item.')
    }
    throw error
  }
  return data
}

export async function deleteBomLine(id) {
  const { error } = await supabase
    .from('bom_lines')
    .delete()
    .eq('id', id)

  if (error) throw error
  return true
}

export async function explodeBom(itemId, quantity = 1) {
  const { data, error } = await supabase.rpc('explode_bom', {
    p_item_id: itemId,
    p_quantity: Number(quantity) || 1,
  })

  if (error) throw error
  return data || []
}

/**
 * Tree builder helper: nests flat `explode_bom()` rows into a multi-level tree
 * and attaches `bomLineId` & `parentItemId` from `bom_lines`.
 */
export function buildBomTree(explodedRows = [], bomLines = [], rootItemId) {
  const lineByPair = new Map(
    bomLines.map((line) => [`${line.parent_item_id}:${line.component_item_id}`, line])
  )

  const sortedRows = [...explodedRows].sort((a, b) =>
    (a.depth_level || 0) - (b.depth_level || 0) ||
    (a.component_code || '').localeCompare(b.component_code || '')
  )

  const tree = []
  const flatNodes = []
  const nodeByPath = new Map()

  for (const row of sortedRows) {
    const depth = Number(row.depth_level || 1)
    const fullPath = row.path || row.component_name || ''
    const sepIndex = fullPath.lastIndexOf(' > ')
    const parentPath = sepIndex !== -1 ? fullPath.slice(0, sepIndex) : ''

    const parentNode = depth > 1 ? nodeByPath.get(parentPath) || null : null
    const parentItemId = parentNode ? parentNode.component_id : rootItemId
    const matchingLine = lineByPair.get(`${parentItemId}:${row.component_id}`) || null

    const node = {
      nodeKey: `${fullPath}::${depth}::${row.component_id}`,
      bomLineId: matchingLine?.id || null,
      parentItemId,
      component_id: row.component_id,
      component_code: row.component_code,
      component_name: row.component_name,
      component_type: row.component_type,
      depth_level: depth,
      path: fullPath,
      unit_qty: Number(row.unit_qty ?? 0),
      required_qty: Number(row.required_qty ?? 0),
      scrap_factor: Number(row.scrap_factor ?? 0),
      unit_of_measure: row.unit_of_measure || 'pcs',
      children: [],
    }

    nodeByPath.set(fullPath, node)
    flatNodes.push(node)

    if (parentNode) {
      parentNode.children.push(node)
    } else {
      tree.push(node)
    }
  }

  return { tree, flatNodes }
}

/**
 * Convenience wrapper combining `explodeBom()` + `buildBomTree()` for BomTree.jsx.
 */
export async function fetchExplodedBomTree(parentItemId, targetQuantity = 1, existingBomLines = null) {
  if (!parentItemId) {
    return { tree: [], flatNodes: [], bomLines: existingBomLines || [] }
  }

  const [explodedRows, bomLines] = await Promise.all([
    explodeBom(parentItemId, targetQuantity),
    existingBomLines ? Promise.resolve(existingBomLines) : getBomLines(),
  ])

  const { tree, flatNodes } = buildBomTree(explodedRows, bomLines, parentItemId)
  return { tree, flatNodes, bomLines }
}
