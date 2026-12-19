import { useEffect, useState, useCallback, useMemo } from 'react'
import {
  GitBranch,
  Plus,
  RefreshCw,
  AlertCircle,
  ChevronRight,
  ChevronDown,
  Pencil,
  Trash2,
  FilterX,
  Tag,
  CornerDownRight,
  Layers,
  CheckCircle2,
  X,
} from 'lucide-react'
import { fetchBomCatalogData, fetchExplodedBomTree } from '../services/bom'
import { getItemTypeBadge } from '../utils/itemTypes'
import BomTreeKpi from './BomTreeKpi'
import BomTreeControls from './BomTreeControls'
import BomLineFormModal from './BomLineFormModal'
import DeleteBomLineModal from './DeleteBomLineModal'
import { formatQty } from '../utils/formatters'

function getExpandableKeys(nodes = []) {
  return nodes.flatMap((n) =>
    n.children?.length ? [n.nodeKey, ...getExpandableKeys(n.children)] : []
  )
}

function filterTree(nodes = [], query = '') {
  if (!query) return nodes
  return nodes.reduce((acc, node) => {
    const matchesSelf =
      (node.component_code || '').toLowerCase().includes(query) ||
      (node.component_name || '').toLowerCase().includes(query)
    const matchingChildren = filterTree(node.children || [], query)

    if (matchesSelf || matchingChildren.length > 0) {
      acc.push({
        ...node,
        children: matchesSelf && matchingChildren.length === 0 ? node.children : matchingChildren,
      })
    }
    return acc
  }, [])
}

function flattenVisibleTree(nodes = [], expandedKeys, expandAll = false) {
  return nodes.flatMap((node) => {
    const showChildren = node.children?.length > 0 && (expandAll || expandedKeys.has(node.nodeKey))
    return [node, ...(showChildren ? flattenVisibleTree(node.children, expandedKeys, expandAll) : [])]
  })
}

function BomTree() {
  const [allItems, setAllItems] = useState([])
  const [eligibleParents, setEligibleParents] = useState([])
  const [bomLines, setBomLines] = useState([])
  const [selectedItemId, setSelectedItemId] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [searchTerm, setSearchTerm] = useState('')

  const [tree, setTree] = useState([])
  const [flatNodes, setFlatNodes] = useState([])
  const [expandedKeys, setExpandedKeys] = useState(() => new Set())

  const [loadingCatalog, setLoadingCatalog] = useState(true)
  const [calculatingBom, setCalculatingBom] = useState(false)
  const [error, setError] = useState(null)
  const [toastMessage, setToastMessage] = useState(null)

  const [formTargetParent, setFormTargetParent] = useState(null)
  const [editingNode, setEditingNode] = useState(null)
  const [deletingNode, setDeletingNode] = useState(null)

  const syncCatalog = useCallback((data) => {
    const parents = data.eligibleParents || []
    setAllItems(data.items || [])
    setEligibleParents(parents)
    setBomLines(data.bomLines || [])
    setSelectedItemId((prev) => (prev && parents.some((p) => p.id === prev) ? prev : parents[0]?.id || ''))
  }, [])

  const loadCatalog = useCallback(async () => {
    try {
      setLoadingCatalog(true)
      setError(null)
      syncCatalog(await fetchBomCatalogData())
    } catch (err) {
      console.error('Failed to load BOM catalog:', err)
      setError('Failed to load products and BOM definitions from Supabase.')
    } finally {
      setLoadingCatalog(false)
    }
  }, [syncCatalog])

  useEffect(() => {
    let cancelled = false
    fetchBomCatalogData()
      .then((data) => {
        if (!cancelled) {
          syncCatalog(data)
          setError(null)
        }
      })
      .catch((err) => {
        console.error('Failed to load BOM catalog:', err)
        if (!cancelled) setError('Failed to load products and BOM definitions from Supabase.')
      })
      .finally(() => {
        if (!cancelled) setLoadingCatalog(false)
      })
    return () => {
      cancelled = true
    }
  }, [syncCatalog])

  useEffect(() => {
    const parsedQty = Number(quantity)
    if (!selectedItemId || !Number.isFinite(parsedQty) || parsedQty <= 0) return

    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        setCalculatingBom(true)
        setError(null)
        const result = await fetchExplodedBomTree(selectedItemId, parsedQty, bomLines)
        if (cancelled) return
        setTree(result.tree)
        setFlatNodes(result.flatNodes)
        setExpandedKeys(new Set(getExpandableKeys(result.tree)))
      } catch (err) {
        console.error('Failed to explode BOM:', err)
        if (!cancelled) setError(err.message || 'Failed to calculate BOM explosion from Supabase.')
      } finally {
        if (!cancelled) setCalculatingBom(false)
      }
    }, 150)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [selectedItemId, quantity, bomLines])

  const selectedItem = useMemo(
    () => eligibleParents.find((item) => item.id === selectedItemId) || null,
    [eligibleParents, selectedItemId]
  )

  const expandableKeys = useMemo(() => getExpandableKeys(tree), [tree])
  const query = searchTerm.trim().toLowerCase()
  const filteredTree = useMemo(() => filterTree(tree, query), [tree, query])
  const visibleRows = useMemo(
    () => flattenVisibleTree(filteredTree, expandedKeys, Boolean(query)),
    [filteredTree, expandedKeys, query]
  )

  const toggleNode = (nodeKey) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev)
      if (next.has(nodeKey)) next.delete(nodeKey)
      else next.add(nodeKey)
      return next
    })
  }

  useEffect(() => {
    if (!toastMessage) return
    const timer = setTimeout(() => setToastMessage(null), 4000)
    return () => clearTimeout(timer)
  }, [toastMessage])

  const openAddModal = (parent) => {
    if (!parent) return
    setEditingNode(null)
    setFormTargetParent(parent)
  }

  const openEditModal = (node) => {
    const parent = allItems.find((it) => it.id === node.parentItemId) || selectedItem
    setFormTargetParent(parent)
    setEditingNode(node)
  }

  const handleBomSaved = async (savedLine, action) => {
    const code = savedLine?.component?.code || 'Component'
    setToastMessage(
      action === 'updated'
        ? `BOM line for "${code}" was updated.`
        : `Component "${code}" was added to BOM.`
    )
    await loadCatalog()
  }

  const handleBomDeleted = async (node) => {
    setDeletingNode(null)
    setToastMessage(`Removed "${node.component_code}" from BOM.`)
    await loadCatalog()
  }

  const isLoadingView = loadingCatalog || (calculatingBom && flatNodes.length === 0)

  return (
    <main className="mx-auto w-full px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#193b35] text-white shadow-xs">
              <GitBranch size={19} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">BOM Tree</h1>
          </div>
          <p className="text-sm text-slate-500">
            Explore multi-level product bills of materials and dynamically calculate required component quantities.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadCatalog}
            disabled={loadingCatalog || calculatingBom}
            className="inline-flex h-9.5 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-60 cursor-pointer transition-colors"
          >
            <RefreshCw size={14} className={loadingCatalog || calculatingBom ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => openAddModal(selectedItem)}
            disabled={!selectedItem}
            className="inline-flex h-9.5 items-center gap-2 rounded-lg bg-[#193b35] px-4 text-xs font-semibold text-white shadow-xs hover:bg-[#234f47] disabled:opacity-50 cursor-pointer transition-colors"
          >
            <Plus size={15} />
            <span>Add BOM Line</span>
          </button>
        </div>
      </div>

      {toastMessage && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/90 p-4 text-sm text-emerald-800 shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
            <span className="font-medium">{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="rounded-md p-1 hover:opacity-80 cursor-pointer"
            aria-label="Dismiss message"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {error && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/80 p-4 text-sm text-rose-800">
          <div className="flex items-center gap-3">
            <AlertCircle size={18} className="shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadCatalog}
            className="rounded-md bg-rose-100 px-3 py-1 text-xs font-medium text-rose-900 hover:bg-rose-200 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      <BomTreeKpi
        selectedItem={selectedItem}
        quantity={quantity}
        flatNodes={flatNodes}
        loading={isLoadingView}
      />

      <BomTreeControls
        eligibleParents={eligibleParents}
        selectedItemId={selectedItemId}
        onSelectItem={(id) => {
          setSelectedItemId(id)
          setSearchTerm('')
        }}
        quantity={quantity}
        onQuantityChange={setQuantity}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onExpandAll={() => setExpandedKeys(new Set(expandableKeys))}
        onCollapseAll={() => setExpandedKeys(new Set())}
        hasExpandableNodes={expandableKeys.length > 0}
        loading={loadingCatalog}
        calculating={calculatingBom}
      />

      {/* BOM Tree Table */}
      <section
        aria-label="Bill of Materials Tree Table"
        className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
      >
        <div className="overflow-x-auto touch-pan-x">
          <table className="w-full min-w-[880px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <th scope="col" className="px-5 py-3.5">Component Structure</th>
                <th scope="col" className="px-5 py-3.5">Classification</th>
                <th scope="col" className="px-5 py-3.5 text-right">Qty / Parent Unit</th>
                <th scope="col" className="px-5 py-3.5 text-center">Scrap Factor</th>
                <th scope="col" className="px-5 py-3.5 text-right">Calculated Total Qty</th>
                <th scope="col" className="px-5 py-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {isLoadingView ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-5 py-4"><div className="h-4 w-56 rounded-sm bg-slate-200" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-24 rounded-full bg-slate-200" /></td>
                    <td className="px-5 py-4"><div className="ml-auto h-4 w-14 rounded-sm bg-slate-200" /></td>
                    <td className="px-5 py-4"><div className="mx-auto h-5 w-12 rounded-full bg-slate-200" /></td>
                    <td className="px-5 py-4"><div className="ml-auto h-5 w-20 rounded-sm bg-slate-200" /></td>
                    <td className="px-5 py-4"><div className="mx-auto h-5 w-16 rounded-sm bg-slate-200" /></td>
                  </tr>
                ))
              ) : !selectedItem ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center">
                    <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      <GitBranch size={24} />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-slate-800">No product selected</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Choose a finished or semi-finished item above to inspect its bill of materials.
                    </p>
                  </td>
                </tr>
              ) : flatNodes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center">
                    <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      <Layers size={24} />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-slate-800">
                      No BOM lines defined for {selectedItem.code}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      This product does not have any components assigned yet.
                    </p>
                    <button
                      type="button"
                      onClick={() => openAddModal(selectedItem)}
                      className="mt-3.5 inline-flex items-center gap-1.5 rounded-lg bg-[#193b35] px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#234f47] cursor-pointer"
                    >
                      <Plus size={14} />
                      <span>Add First Component</span>
                    </button>
                  </td>
                </tr>
              ) : visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center">
                    <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      <FilterX size={24} />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-slate-800">No matching components</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      No BOM components match &ldquo;{searchTerm}&rdquo;.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      className="mt-3.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <FilterX size={13} />
                      <span>Clear Search</span>
                    </button>
                  </td>
                </tr>
              ) : (
                visibleRows.map((node) => {
                  const hasChildren = node.children?.length > 0
                  const isExpanded = Boolean(query) || expandedKeys.has(node.nodeKey)
                  const isSemiFinished = node.component_type === 'semi_finished'
                  const scrapPct = Math.round(Number(node.scrap_factor || 0) * 10000) / 100

                  return (
                    <tr
                      key={node.nodeKey}
                      className={`transition-colors hover:bg-slate-50/80 ${node.depth_level === 1 && isSemiFinished ? 'bg-[#f8faf7]/60' : ''
                        }`}
                    >
                      <td className="px-5 py-3.5 align-middle">
                        <div
                          className="flex items-center gap-2"
                          style={{ paddingLeft: `${(node.depth_level - 1) * 26}px` }}
                        >
                          {node.depth_level > 1 && (
                            <CornerDownRight size={13} className="shrink-0 text-slate-300" aria-hidden="true" />
                          )}

                          {hasChildren ? (
                            <button
                              type="button"
                              onClick={() => toggleNode(node.nodeKey)}
                              aria-label={isExpanded ? `Collapse ${node.component_name}` : `Expand ${node.component_name}`}
                              aria-expanded={isExpanded}
                              className="flex size-6 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 shadow-2xs hover:border-[#193b35]/40 hover:text-[#193b35] cursor-pointer"
                            >
                              {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                            </button>
                          ) : (
                            <span className="inline-block w-6 shrink-0" aria-hidden="true" />
                          )}

                          <span
                            className={`inline-flex shrink-0 items-center rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${node.depth_level === 1
                              ? 'bg-[#193b35]/10 text-[#193b35]'
                              : 'bg-slate-100 text-slate-500'
                              }`}
                          >
                            L{node.depth_level}
                          </span>

                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            <span className="inline-flex items-center gap-1 rounded-md border border-slate-200/80 bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-900">
                              <Tag size={11} className="text-slate-400" />
                              {node.component_code}
                            </span>
                            <span className="font-medium text-slate-900">{node.component_name}</span>
                            {hasChildren && (
                              <span className="rounded-full bg-[#e69c78]/20 px-2 py-0.2 text-[10px] font-semibold text-[#8f4724]">
                                {node.children.length} {node.children.length === 1 ? 'child' : 'children'}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5 align-middle">
                        {getItemTypeBadge(node.component_type)}
                      </td>

                      <td className="px-5 py-3.5 align-middle text-right font-mono text-xs text-slate-700">
                        <span className="font-semibold text-slate-900">{formatQty(node.unit_qty)}</span>{' '}
                        <span className="text-slate-400">{node.unit_of_measure}</span>
                      </td>

                      <td className="px-5 py-3.5 align-middle text-center">
                        {scrapPct > 0 ? (
                          <span className="inline-flex items-center rounded-full border border-amber-200/70 bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-800">
                            +{scrapPct}%
                          </span>
                        ) : (
                          <span className="font-mono text-xs text-slate-400">0%</span>
                        )}
                      </td>

                      <td className="px-5 py-3.5 align-middle text-right font-mono">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#193b35]/8 px-2.5 py-1 text-xs font-bold text-[#193b35] ring-1 ring-[#193b35]/15">
                          <span>{formatQty(node.required_qty)}</span>
                          <span className="font-normal text-[#31594e]">{node.unit_of_measure}</span>
                        </span>
                      </td>

                      <td className="px-5 py-3.5 align-middle text-center">
                        <div className="inline-flex items-center justify-center gap-1">
                          {isSemiFinished && (
                            <button
                              type="button"
                              onClick={() =>
                                openAddModal(
                                  allItems.find((it) => it.id === node.component_id) || {
                                    id: node.component_id,
                                    code: node.component_code,
                                    name: node.component_name,
                                  }
                                )
                              }
                              title={`Add sub-component under ${node.component_code}`}
                              className="flex size-7 items-center justify-center rounded-lg text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer"
                            >
                              <Plus size={14} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditModal(node)}
                            disabled={!node.bomLineId}
                            title={`Edit BOM line for ${node.component_name}`}
                            className="flex size-7 items-center justify-center rounded-lg text-slate-500 hover:bg-[#193b35]/10 hover:text-[#193b35] disabled:opacity-40 cursor-pointer"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingNode(node)}
                            disabled={!node.bomLineId}
                            title={`Remove ${node.component_name} from BOM`}
                            className="flex size-7 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-2 border-t border-slate-200/80 bg-slate-50/50 px-5 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>
            {isLoadingView
              ? 'Loading bill of materials...'
              : !selectedItem
                ? 'Select a product to view components'
                : query
                  ? `Showing ${visibleRows.length} matching component rows for ${selectedItem.code}`
                  : `Showing ${visibleRows.length} of ${flatNodes.length} BOM rows for ${formatQty(quantity)} ${selectedItem.unit_of_measure || 'pcs'} of ${selectedItem.code}`}
          </span>
          <span className="text-[11px] text-slate-400">MiniERP &bull; Dynamic Postgres BOM Explosion</span>
        </div>
      </section>

      {formTargetParent && (
        <BomLineFormModal
          key={editingNode?.bomLineId || `new-${formTargetParent.id}`}
          isOpen={Boolean(formTargetParent)}
          onClose={() => {
            setFormTargetParent(null)
            setEditingNode(null)
          }}
          onSuccess={handleBomSaved}
          parentItem={formTargetParent}
          items={allItems}
          bomLines={bomLines}
          editingNode={editingNode}
        />
      )}

      {deletingNode && (
        <DeleteBomLineModal
          isOpen={Boolean(deletingNode)}
          node={deletingNode}
          parentItem={allItems.find((it) => it.id === deletingNode.parentItemId) || selectedItem}
          onClose={() => setDeletingNode(null)}
          onSuccess={handleBomDeleted}
        />
      )}
    </main>
  )
}

export default BomTree
