import * as XLSX from 'xlsx'

/**
 * Parses Accurate "Sales By Item" XLS export.
 * Returns array of { name, qty }
 * Matches by product name (no SKU in sales export).
 */
export function parseSales(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: 'array' })
        const ws = wb.Sheets[wb.SheetNames[0]]
        const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null })

        // Detect period from row 2 e.g. "From 01 May 2026 to 31 May 2026"
        let period = null
        for (const row of raw.slice(0, 5)) {
          if (!row) continue
          const cell = row.find(v => v && String(v).toLowerCase().startsWith('from'))
          if (cell) { period = String(cell); break }
        }

        const results = []

        for (const row of raw) {
          if (!row) continue
          // Sales rows: col 1 = name (string), col 3 = qty (number string), col 5 = unit
          const nameVal = row[1]
          const qtyVal = row[3]
          if (!nameVal || !qtyVal) continue
          const name = String(nameVal).trim()
          if (!name || name === 'Item Description') continue

          const qty = parseIndonesianNumber(String(qtyVal))
          if (isNaN(qty) || qty <= 0) continue

          results.push({ name, qty })
        }

        if (results.length === 0) {
          reject(new Error('Tidak ada data sales yang terbaca. Pastikan file adalah export Sales By Item dari Accurate.'))
          return
        }

        resolve({ items: results, period })
      } catch (err) {
        reject(new Error('Gagal membaca file sales: ' + err.message))
      }
    }
    reader.onerror = () => reject(new Error('Gagal membuka file.'))
    reader.readAsArrayBuffer(file)
  })
}

function parseIndonesianNumber(str) {
  return parseFloat(str.replace(/\./g, '').replace(',', '.'))
}
