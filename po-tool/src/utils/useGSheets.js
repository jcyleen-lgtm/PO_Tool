import { useState, useCallback } from 'react'

/**
 * Hook to fetch ongoing PO data from Google Sheets via Apps Script web app.
 * Only returns rows with status "Belum Diterima".
 */
export function useGSheets() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const fetch = useCallback(async (scriptUrl) => {
    if (!scriptUrl) {
      setError('URL Apps Script belum diisi.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const url = scriptUrl.includes('?')
        ? scriptUrl + '&action=getOngoingPO'
        : scriptUrl + '?action=getOngoingPO'

      const res = await window.fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()

      if (json.error) throw new Error(json.error)

      // Filter only Belum Diterima
      const filtered = (json.data || []).filter(
        row => String(row.status || '').trim() === 'Belum Diterima'
      )
      setData(filtered)
    } catch (err) {
      setError('Gagal fetch dari GSheets: ' + err.message + '. Pastikan Apps Script sudah di-deploy dan URL benar.')
    } finally {
      setLoading(false)
    }
  }, [])

  return { data, loading, error, fetch }
}
