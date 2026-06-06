import React, { useState, useCallback } from 'react'
import { FileUpload } from './components/FileUpload'
import { ResultTable } from './components/ResultTable'
import { parseStock } from './utils/parseStock'
import { parseSales } from './utils/parseSales'
import { calculate } from './utils/calculate'
import { useGSheets } from './utils/useGSheets'

const STEPS = ['Setup', 'Upload Data', 'Hasil']

export default function App() {
  const [step, setStep] = useState(0)

  // Settings
  const [scriptUrl, setScriptUrl] = useState(() => localStorage.getItem('po_script_url') || '')
  const [targetMonths, setTargetMonths] = useState(3)

  // Files
  const [stockFile, setStockFile] = useState(null)
  const [salesFiles, setSalesFiles] = useState([])

  // Parsed data
  const [stockData, setStockData] = useState(null)
  const [salesData, setSalesData] = useState([])

  // Results
  const [results, setResults] = useState(null)

  // Status
  const [processing, setProcessing] = useState(false)
  const [errors, setErrors] = useState({})

  // GSheets
  const { data: ongoingPO, loading: poLoading, error: poError, fetch: fetchPO } = useGSheets()

  const saveScriptUrl = (url) => {
    setScriptUrl(url)
    localStorage.setItem('po_script_url', url)
  }

  const handleFetchPO = () => {
    fetchPO(scriptUrl)
  }

  const handleProcess = useCallback(async () => {
    const errs = {}
    if (!stockFile) errs.stock = 'File stock wajib diupload.'
    if (salesFiles.length === 0) errs.sales = 'Minimal 1 file sales wajib diupload.'
    if (Object.keys(errs).length > 0) { setErrors(errs); return }

    setProcessing(true)
    setErrors({})
    try {
      // Parse stock
      const stock = await parseStock(stockFile)
      setStockData(stock)

      // Parse all sales files
      const salesParsed = await Promise.all(salesFiles.map(f => parseSales(f)))
      setSalesData(salesParsed)

      // Calculate
      const po = ongoingPO || []
      const res = calculate(stock, salesParsed, po, targetMonths)
      setResults(res)
      setStep(2)
    } catch (err) {
      setErrors({ process: err.message })
    } finally {
      setProcessing(false)
    }
  }, [stockFile, salesFiles, ongoingPO, targetMonths])

  const reset = () => {
    setStep(1)
    setResults(null)
    setStockData(null)
    setSalesData([])
    setStockFile(null)
    setSalesFiles([])
    setErrors({})
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      {/* Header */}
      <div style={{
        background: 'var(--surface)',
        borderBottom: '1px solid var(--border)',
        padding: '0 32px',
        display: 'flex',
        alignItems: 'center',
        height: 56,
        gap: 16,
      }}>
        <div style={{ fontWeight: 700, fontSize: 16, letterSpacing: '-0.02em' }}>
          PO Tool
        </div>
        <div style={{ height: 20, width: 1, background: 'var(--border)' }} />
        <div style={{ display: 'flex', gap: 4 }}>
          {STEPS.map((s, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div style={{
                padding: '4px 12px',
                borderRadius: 20,
                fontSize: 13,
                fontWeight: step === i ? 600 : 400,
                background: step === i ? 'var(--primary)' : 'transparent',
                color: step === i ? '#fff' : step > i ? 'var(--success)' : 'var(--text-muted)',
                cursor: i < step ? 'pointer' : 'default',
              }} onClick={() => i < step && setStep(i)}>
                {step > i ? '✓ ' : ''}{s}
              </div>
              {i < STEPS.length - 1 && (
                <div style={{ color: 'var(--border-dark)', fontSize: 12 }}>›</div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 24px' }}>

        {/* STEP 0: Setup */}
        {step === 0 && (
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>Setup Koneksi</h1>
            <p style={{ color: 'var(--text-muted)', marginBottom: 28 }}>
              Hubungkan ke Google Sheets untuk membaca data ongoing PO secara otomatis.
            </p>

            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, marginBottom: 20 }}>
              <div style={{ fontWeight: 600, marginBottom: 16 }}>Google Apps Script URL</div>

              <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
                <input
                  type="text"
                  placeholder="https://script.google.com/macros/s/..."
                  value={scriptUrl}
                  onChange={e => saveScriptUrl(e.target.value)}
                  style={{ flex: 1 }}
                />
                <button
                  onClick={handleFetchPO}
                  disabled={!scriptUrl || poLoading}
                  style={{ background: 'var(--accent)', color: '#fff', whiteSpace: 'nowrap' }}
                >
                  {poLoading ? 'Loading...' : 'Test Koneksi'}
                </button>
              </div>

              {poError && (
                <div style={{ background: 'var(--danger-light)', border: '1px solid #fecaca', borderRadius: 6, padding: '8px 12px', fontSize: 13, color: 'var(--danger)', marginBottom: 12 }}>
                  {poError}
                </div>
              )}

              {ongoingPO && (
                <div style={{ background: 'var(--success-light)', border: '1px solid #bbf7d0', borderRadius: 6, padding: '8px 12px', fontSize: 13, color: 'var(--success)' }}>
                  ✓ Berhasil terhubung — {ongoingPO.length} item "Belum Diterima" ditemukan
                </div>
              )}

              {/* Apps Script instructions */}
              <details style={{ marginTop: 16 }}>
                <summary style={{ cursor: 'pointer', fontSize: 13, color: 'var(--accent)', fontWeight: 500 }}>
                  Cara setup Apps Script →
                </summary>
                <div style={{ marginTop: 12, fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.8 }}>
                  <ol style={{ paddingLeft: 18 }}>
                    <li>Buka Google Sheet ongoing PO kamu</li>
                    <li>Klik <strong>Extensions → Apps Script</strong></li>
                    <li>Hapus kode default, paste kode di bawah ini:</li>
                  </ol>
                  <pre style={{
                    background: '#1e1e2e', color: '#cdd6f4',
                    borderRadius: 8, padding: 16, marginTop: 10, marginBottom: 10,
                    fontSize: 12, overflowX: 'auto', lineHeight: 1.6,
                  }}>{`function doGet(e) {
  var action = e.parameter.action;
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("PO 2026");
  var data = sheet.getDataRange().getValues();
  
  var headers = null;
  var results = [];
  
  for (var i = 0; i < data.length; i++) {
    var row = data[i];
    
    // Detect header row
    if (row[0] === "Item" && row[1] === "Description") {
      headers = row;
      continue;
    }
    
    if (!headers) continue;
    
    var item = {};
    for (var j = 0; j < headers.length; j++) {
      item[headers[j]] = row[j];
    }
    
    // Only include rows with valid SKU
    if (!item["Item"] || String(item["Item"]).trim() === "") continue;
    
    results.push({
      sku: String(item["Item"] || "").trim(),
      name: String(item["Description"] || "").trim(),
      qty: item["QTY"] || 0,
      status: String(item["Closed"] || "").trim()
    });
  }
  
  return ContentService
    .createTextOutput(JSON.stringify({ data: results }))
    .setMimeType(ContentService.MimeType.JSON);
}`}</pre>
                  <ol start={4} style={{ paddingLeft: 18 }}>
                    <li>Klik <strong>Deploy → New Deployment</strong></li>
                    <li>Pilih type: <strong>Web App</strong></li>
                    <li>Execute as: <strong>Me</strong>, Who has access: <strong>Anyone</strong></li>
                    <li>Klik Deploy, copy URL yang muncul, paste di atas</li>
                  </ol>
                </div>
              </details>
            </div>

            <div style={{ background: 'var(--warning-light)', border: '1px solid #fde68a', borderRadius: 'var(--radius)', padding: '10px 14px', fontSize: 13, color: '#92400e', marginBottom: 20 }}>
              <strong>Skip setup?</strong> Kamu tetap bisa lanjut tanpa koneksi GSheets — data ongoing PO tidak akan diperhitungkan dalam kalkulasi.
            </div>

            <button
              onClick={() => setStep(1)}
              style={{ background: 'var(--primary)', color: '#fff', padding: '10px 24px' }}
            >
              Lanjut →
            </button>
          </div>
        )}

        {/* STEP 1: Upload */}
        {step === 1 && (
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>Upload Data</h1>
            <p style={{ color: 'var(--text-muted)', marginBottom: 28 }}>
              Upload file export dari Accurate. Format XLS/XLSX langsung diterima, tidak perlu reformat.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

              {/* Stock */}
              <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 20 }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>Data Stok Sekarang</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14 }}>
                  Export dari Accurate: <em>Item List</em> — pilih 1 file XLS
                </div>
                <FileUpload
                  label="Upload File Stok"
                  accept=".xls,.xlsx"
                  multiple={false}
                  files={stockFile}
                  onChange={setStockFile}
                />
                {errors.stock && <div style={{ color: 'var(--danger)', fontSize: 13, marginTop: 8 }}>{errors.stock}</div>}
              </div>

              {/* Sales */}
              <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 20 }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>Data Sales History</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14 }}>
                  Export dari Accurate: <em>Sales By Item</em> — bisa upload beberapa bulan sekaligus
                </div>
                <FileUpload
                  label="Upload File Sales"
                  accept=".xls,.xlsx"
                  multiple={true}
                  files={salesFiles}
                  onChange={setSalesFiles}
                  hint="Bisa pilih beberapa file sekaligus"
                />
                {errors.sales && <div style={{ color: 'var(--danger)', fontSize: 13, marginTop: 8 }}>{errors.sales}</div>}
              </div>

              {/* Settings */}
              <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 20 }}>
                <div style={{ fontWeight: 600, marginBottom: 14 }}>Pengaturan Kalkulasi</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <label style={{ fontSize: 14, color: 'var(--text-muted)', minWidth: 160 }}>Target Coverage (bulan)</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={targetMonths}
                    onChange={e => setTargetMonths(parseInt(e.target.value) || 3)}
                    style={{ width: 80 }}
                  />
                  <span style={{ fontSize: 13, color: 'var(--text-light)' }}>
                    Reorder jika stok &lt; {targetMonths} bulan
                  </span>
                </div>

                {/* Ongoing PO status */}
                <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    Ongoing PO (Belum Diterima):
                    {ongoingPO ? (
                      <span style={{ color: 'var(--success)', fontWeight: 600 }}>✓ {ongoingPO.length} item loaded</span>
                    ) : (
                      <span style={{ color: 'var(--warning)' }}>
                        Belum terhubung —{' '}
                        <button
                          onClick={() => setStep(0)}
                          style={{ background: 'none', border: 'none', color: 'var(--accent)', padding: 0, textDecoration: 'underline', fontSize: 13 }}
                        >
                          Setup dulu
                        </button>
                        {' '}atau lanjut tanpa data PO
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {errors.process && (
              <div style={{ background: 'var(--danger-light)', border: '1px solid #fecaca', borderRadius: 6, padding: '10px 14px', fontSize: 13, color: 'var(--danger)', marginTop: 16 }}>
                {errors.process}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
              <button onClick={() => setStep(0)} style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)' }}>
                ← Back
              </button>
              <button
                onClick={handleProcess}
                disabled={processing}
                style={{ background: 'var(--primary)', color: '#fff', padding: '10px 28px' }}
              >
                {processing ? 'Memproses...' : 'Hitung Rekomendasi PO →'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Results */}
        {step === 2 && results && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>Rekomendasi PO</h1>
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Target coverage: <strong>{targetMonths} bulan</strong>
                  {salesData.length > 0 && (
                    <> · Sales dari <strong>{salesData.length} bulan</strong></>
                  )}
                  {ongoingPO && (
                    <> · <strong>{ongoingPO.length}</strong> item on order diperhitungkan</>
                  )}
                </div>
              </div>
              <button
                onClick={reset}
                style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)' }}
              >
                ← Upload Baru
              </button>
            </div>

            <ResultTable results={results} targetMonths={targetMonths} />
          </div>
        )}
      </div>
    </div>
  )
}
