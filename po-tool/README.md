# PO Tool

Web app untuk generate rekomendasi Purchase Order berdasarkan data stok, sales history, dan ongoing PO.

## Stack
- React 18 + Vite
- SheetJS (xlsx) untuk parse file Accurate
- Google Apps Script sebagai backend untuk ongoing PO

## Setup & Run

```bash
npm install
npm run dev
```

## Build & Deploy

```bash
npm run build
```

Upload folder `dist/` ke hosting pilihan (Cloudflare Pages, Netlify, Vercel, dll).

## Input Files

| File | Source | Format |
|------|--------|--------|
| Data Stok | Accurate → Item List | XLS |
| Sales History | Accurate → Sales By Item | XLS (bisa multi-bulan) |
| Ongoing PO | Google Sheets (otomatis) | via Apps Script |

## Logika Kalkulasi

```
Qty PO = (Avg Sales/Bulan × Target Bulan) - Stok Sekarang - On Order (Belum Diterima)
```

- Jika hasil > 0 → **Perlu PO**
- Jika stok tahan < 1 bulan → **Urgent**
- Jika hasil ≤ 0 → **Skip**

## Apps Script Setup

1. Buka Google Sheet ongoing PO
2. Extensions → Apps Script
3. Paste kode dari `src/utils/useGSheets.js` (ada di comments)
4. Deploy as Web App → Anyone
5. Copy URL → paste di halaman Setup aplikasi
