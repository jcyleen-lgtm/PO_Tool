import React, { useState, useMemo } from 'react'
import { toCSV } from '../utils/calculate'

const STATUS_CONFIG = {
  urgent:   { label: 'Urgent',    bg: '#fef2f2', color: '#dc2626', border: '#fecaca' },
  order:    { label: 'Perlu PO',  bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  skip:     { label: 'Skip',      bg: '#f9fafb', color: '#6b7280', border: '#e5e7eb' },
  no_sales: { label: 'No Sales',  bg: '#f9fafb', color: '#9ca3af', border: '#e5e7eb' },
}

export function ResultTable({ results, targetMonths }) {
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [sortCol, setSortCol] = useState('status')
  const [sortDir, setSortDir] = useState('asc')

  const summary = useMemo(() => ({
    urgent: results.filter(r => r.status === 'urgent').length,
    order:  results.filter(r => r.status === 'order').length,
    skip:   results.filter(r => r.status === 'skip').length,
    total:  results.length,
  }), [results])

  const filtered = useMemo(() => {
    let out = results
    if (filter !== 'all') out = out.filter(r => r.status === filter)
    if (search.trim()) {
      const q = search.toLowerCase()
      out = out.filter(r =>
        r.name.toLowerCase().includes(q) || r.sku.toLowerCase().includes(q)
      )
    }
    return out
  }, [results, filter, search])

  const handleSort = (col) => {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortCol(col); setSortDir('asc') }
  }

  const sorted = useMemo(() => {
    const dir = sortDir === 'asc' ? 1 : -1
    return [...filtered].sort((a, b) => {
      const av = a[sortCol] ?? -1
      const bv = b[sortCol] ?? -1
      if (typeof av === 'string') return av.localeCompare(bv) * dir
      return (av - bv) * dir
    })
  }, [filtered, sortCol, sortDir])

  const downloadCSV = () => {
    const csv = toCSV(filter === 'all' ? results : filtered)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `rekomendasi_po_${new Date().toISOString().slice(0,10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const SortIcon = ({ col }) => {
    if (sortCol !== col) return <span style={{ opacity: 0.3, fontSize: 10 }}> ↕</span>
    return <span style={{ fontSize: 10 }}> {sortDir === 'asc' ? '↑' : '↓'}</span>
  }

  return (
    <div>
      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
        {[
          { key: 'all',    label: 'Total Produk', val: summary.total,  bg: '#f8fafc', color: 'var(--text)' },
          { key: 'urgent', label: 'Urgent',       val: summary.urgent, bg: '#fef2f2', color: '#dc2626'     },
          { key: 'order',  label: 'Perlu PO',     val: summary.order,  bg: '#f0fdf4', color: '#16a34a'     },
          { key: 'skip',   label: 'Skip',         val: summary.skip,   bg: '#f9fafb', color: '#6b7280'     },
        ].map(c => (
          <button
            key={c.key}
            onClick={() => setFilter(c.key)}
            style={{
              background: filter === c.key ? c.bg : 'var(--surface)',
              border: `1px solid ${filter === c.key ? c.color + '44' : 'var(--border)'}`,
              borderRadius: 'var(--radius)',
              padding: '12px 16px',
              textAlign: 'left',
              cursor: 'pointer',
              outline: filter === c.key ? `2px solid ${c.color}33` : 'none',
            }}
          >
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>{c.label}</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: c.color }}>{c.val}</div>
          </button>
        ))}
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, alignItems: 'center', flexWrap: 'wrap' }}>
        <input
          type="text"
          placeholder="Cari SKU atau nama produk..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ flex: '1 1 220px', minWidth: 180 }}
        />
        <span style={{ fontSize: 13, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
          {sorted.length} produk
        </span>
        <button
          onClick={downloadCSV}
          style={{
            background: 'var(--primary)', color: '#fff',
            display: 'flex', alignItems: 'center', gap: 6,
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          Export CSV
        </button>
      </div>

      {/* Table */}
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th style={{ cursor: 'pointer' }} onClick={() => handleSort('status')}>Status <SortIcon col="status"/></th>
                <th style={{ cursor: 'pointer' }} onClick={() => handleSort('sku')}>SKU <SortIcon col="sku"/></th>
                <th>Nama Produk</th>
                <th style={{ cursor: 'pointer', textAlign: 'right' }} onClick={() => handleSort('currentStock')}>Stok Skrg <SortIcon col="currentStock"/></th>
                <th style={{ cursor: 'pointer', textAlign: 'right' }} onClick={() => handleSort('onOrder')}>On Order <SortIcon col="onOrder"/></th>
                <th style={{ cursor: 'pointer', textAlign: 'right' }} onClick={() => handleSort('avgMonthlySales')}>Avg/Bln <SortIcon col="avgMonthlySales"/></th>
                <th style={{ cursor: 'pointer', textAlign: 'right' }} onClick={() => handleSort('monthsCovered')}>Tahan (Bln) <SortIcon col="monthsCovered"/></th>
                <th style={{ cursor: 'pointer', textAlign: 'right' }} onClick={() => handleSort('needed')}>Qty PO <SortIcon col="needed"/></th>
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '32px 0' }}>
                    Tidak ada data yang sesuai filter.
                  </td>
                </tr>
              ) : sorted.map((r, i) => {
                const cfg = STATUS_CONFIG[r.status] || STATUS_CONFIG.skip
                return (
                  <tr key={i}>
                    <td>
                      <span style={{
                        display: 'inline-block',
                        padding: '2px 10px',
                        borderRadius: 20,
                        fontSize: 11,
                        fontWeight: 600,
                        background: cfg.bg,
                        color: cfg.color,
                        border: `1px solid ${cfg.border}`,
                        whiteSpace: 'nowrap',
                      }}>
                        {cfg.label}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text-muted)' }}>{r.sku}</td>
                    <td style={{ maxWidth: 280 }}>
                      <div style={{ fontWeight: 500, lineHeight: 1.3 }}>{r.name}</div>
                      {!r.salesFound && (
                        <div style={{ fontSize: 11, color: 'var(--text-light)', marginTop: 2 }}>Tidak ada di data sales</div>
                      )}
                    </td>
                    <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      {r.currentStock.toLocaleString('id')}
                    </td>
                    <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: r.onOrder > 0 ? 'var(--accent)' : 'var(--text-muted)' }}>
                      {r.onOrder > 0 ? r.onOrder.toLocaleString('id') : '—'}
                    </td>
                    <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      {r.avgMonthlySales > 0 ? r.avgMonthlySales.toLocaleString('id') : '—'}
                    </td>
                    <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      {r.monthsCovered !== null ? (
                        <span style={{ color: r.monthsCovered < 1 ? '#dc2626' : r.monthsCovered < targetMonths ? '#d97706' : '#16a34a', fontWeight: 600 }}>
                          {r.monthsCovered}
                        </span>
                      ) : '—'}
                    </td>
                    <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      {r.needed > 0 ? (
                        <span style={{ fontWeight: 700, color: r.status === 'urgent' ? '#dc2626' : 'var(--text)' }}>
                          {r.needed.toLocaleString('id')}
                        </span>
                      ) : '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
