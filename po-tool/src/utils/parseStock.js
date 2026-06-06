import * as XLSX from 'xlsx'

/**
 * Parses Accurate "Item List" XLS export.
 * Returns array of { sku, name, qty }
 * Only leaf items (deepest SKU with a unit price > 0) are returned.
 */
export function parseStock(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: 'array' })
        const ws = wb.Sheets[wb.SheetNames[0]]
        const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null })

        const results = []
        const skuPattern = /^\d{3}[\.\-]/

        for (const row of raw) {
          if (!row || row.length < 21) continue

          // Find deepest SKU in cols 0-7 (rightmost non-null)
          let sku = null
          for (let col = 7; col >= 0; col--) {
            const val = row[col]
            if (val !== null && val !== undefined && String(val).trim() !== '') {
              const candidate = String(val).trim()
              if (skuPattern.test(candidate)) {
                sku = candidate
                break
              }
            }
          }
          if (!sku) continue

          // Find description in cols 9-17 (rightmost non-null)
          let name = null
          for (let col = 17; col >= 9; col--) {
            const val = row[col]
            if (val !== null && val !== undefined && String(val).trim() !== '') {
              name = String(val).trim()
              break
            }
          }
          if (!name) continue

          // Quantity at col 18
          const qtyRaw = row[18]
          if (qtyRaw === null || qtyRaw === undefined) continue
          const qty = parseIndonesianNumber(String(qtyRaw))
          if (isNaN(qty)) continue

          // Unit price at col 20 — leaf items have price > 0
          const priceRaw = row[20]
          if (priceRaw === null || priceRaw === undefined) continue
          const price = parseIndonesianNumber(String(priceRaw))
          if (isNaN(price) || price <= 0) continue

          results.push({ sku, name, qty })
        }

        if (results.length === 0) {
          reject(new Error('Tidak ada data yang terbaca. Pastikan file adalah export Item List dari Accurate.'))
          return
        }

        resolve(results)
      } catch (err) {
        reject(new Error('Gagal membaca file stock: ' + err.message))
      }
    }
    reader.onerror = () => reject(new Error('Gagal membuka file.'))
    reader.readAsArrayBuffer(file)
  })
}

function parseIndonesianNumber(str) {
  // Accurate uses Indonesian format: 1.000,50 = 1000.5
  return parseFloat(str.replace(/\./g, '').replace(',', '.'))
}
