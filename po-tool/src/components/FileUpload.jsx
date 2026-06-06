import React, { useRef } from 'react'

export function FileUpload({ label, accept, multiple, files, onChange, hint }) {
  const ref = useRef()

  const handleChange = (e) => {
    const selected = Array.from(e.target.files)
    onChange(multiple ? selected : selected[0] || null)
    e.target.value = ''
  }

  const removeFile = (idx) => {
    if (multiple) {
      onChange(files.filter((_, i) => i !== idx))
    } else {
      onChange(null)
    }
  }

  const fileList = multiple ? (files || []) : (files ? [files] : [])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <button
          onClick={() => ref.current.click()}
          style={{
            background: 'var(--surface)',
            border: '1px dashed var(--border-dark)',
            color: 'var(--text)',
            padding: '7px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="17 8 12 3 7 8"/>
            <line x1="12" y1="3" x2="12" y2="15"/>
          </svg>
          {label}
        </button>
        {hint && <span style={{ fontSize: 12, color: 'var(--text-light)' }}>{hint}</span>}
      </div>

      {fileList.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {fileList.map((f, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'var(--accent-light)',
              border: '1px solid #bfdbfe',
              borderRadius: 6,
              padding: '5px 10px',
              fontSize: 13,
            }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
              </svg>
              <span style={{ flex: 1, color: 'var(--accent)', fontWeight: 500 }}>{f.name}</span>
              <button
                onClick={() => removeFile(i)}
                style={{
                  background: 'none', border: 'none', padding: '0 2px',
                  color: 'var(--text-muted)', fontSize: 16, lineHeight: 1,
                  borderRadius: 4,
                }}
              >×</button>
            </div>
          ))}
        </div>
      )}

      <input
        ref={ref}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleChange}
        style={{ display: 'none' }}
      />
    </div>
  )
}
