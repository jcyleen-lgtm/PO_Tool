/**
 * Core PO recommendation engine.
 *
 * Formula:
 *   needed = (avgMonthlySales * targetMonths) - currentStock - onOrderQty
 *   if needed > 0 → recommend PO
 *   if needed <= 0 → skip
 *
 * @param {Array} stockItems      - [{ sku, name, qty }]
 * @param {Array} salesMonths     - array of sales month data, each: { items: [{ name, qty }], period }
 * @param {Array} ongoingPO       - [{ sku, name, qty, status }] — only "Belum Diterima"
 * @param {number} targetMonths   - how many months of stock to maintain
 * @returns {Array} recommendations
 */
export function calculate(stockItems, salesMonths, ongoingPO, targetMonths = 3) {
  const numMonths = salesMonths.length || 1

  // Build sales map: name (lowercase) → total qty across all months
  const salesMap = new Map()
  for (const month of salesMonths) {
    for (const item of month.items) {
      const key = item.name.toLowerCase().trim()
      salesMap.set(key, (salesMap.get(key) || 0) + item.qty)
    }
  }

  // Build ongoing PO map: name (lowercase) → total on-order qty (Belum Diterima only)
  const onOrderMap = new Map()
  for (const po of ongoingPO) {
    const key = (po.name || '').toLowerCase().trim()
    const qty = parseFloat(po.qty) || 0
    onOrderMap.set(key, (onOrderMap.get(key) || 0) + qty)
  }

  const results = []

  for (const item of stockItems) {
    const key = item.name.toLowerCase().trim()

    const totalSales = salesMap.get(key) || 0
    const avgMonthlySales = totalSales / numMonths
    const currentStock = item.qty
    const onOrder = onOrderMap.get(key) || 0

    const targetStock = avgMonthlySales * targetMonths
    const needed = Math.ceil(targetStock - currentStock - onOrder)

    // Months of stock currently available (stock + on order)
    const totalAvailable = currentStock + onOrder
    const monthsCovered = avgMonthlySales > 0
      ? (totalAvailable / avgMonthlySales)
      : null

    // Status
    let status = 'skip'
    if (avgMonthlySales === 0 && currentStock === 0) {
      status = 'no_sales' // never sold & no stock — skip
    } else if (needed > 0) {
      status = monthsCovered !== null && monthsCovered < 1 ? 'urgent' : 'order'
    } else {
      status = 'skip'
    }

    results.push({
      sku: item.sku,
      name: item.name,
      currentStock,
      onOrder,
      avgMonthlySales: Math.round(avgMonthlySales * 10) / 10,
      totalSales,
      monthsCovered: monthsCovered !== null ? Math.round(monthsCovered * 10) / 10 : null,
      targetStock: Math.round(targetStock),
      needed: needed > 0 ? needed : 0,
      status,
      salesFound: totalSales > 0,
    })
  }

  // Sort: urgent first, then order, then skip
  const order = { urgent: 0, order: 1, skip: 2, no_sales: 3 }
  results.sort((a, b) => {
    if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status]
    // Within same status, sort by months covered ascending (most critical first)
    const aCov = a.monthsCovered ?? 999
    const bCov = b.monthsCovered ?? 999
    return aCov - bCov
  })

  return results
}

/**
 * Export results to CSV string
 */
export function toCSV(results) {
  const headers = [
    'SKU', 'Nama Produk', 'Stok Sekarang', 'On Order (Belum Terima)',
    'Avg Sales/Bulan', 'Total Sales', 'Stok Tahan (Bulan)', 'Target Stok', 'Qty PO', 'Status'
  ]

  const statusLabel = { urgent: 'URGENT', order: 'Perlu PO', skip: 'Skip', no_sales: 'No Sales' }

  const rows = results.map(r => [
    r.sku,
    `"${r.name.replace(/"/g, '""')}"`,
    r.currentStock,
    r.onOrder,
    r.avgMonthlySales,
    r.totalSales,
    r.monthsCovered ?? '-',
    r.targetStock,
    r.needed,
    statusLabel[r.status] || r.status,
  ])

  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
}
