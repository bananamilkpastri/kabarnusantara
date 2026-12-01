# KabarNusantara - Portal Berita Otomatis Bergaya WordPress

Website portal berita berbahasa Indonesia dengan desain klasik-modern ala WordPress (Newspaper/Magazine style) yang mengambil berita terbaru secara otomatis setiap hari dari sumber RSS terpercaya (Antara News, CNN Indonesia, dll).

## Fitur Utama
- **Desain Bergaya WordPress**: Header, Breaking News Ticker, Hero Grid, Sidebar Widget (Populer, Kategori, Status Update), dan Footer 3 kolom.
- **Update Otomatis Harian**:
  1. **Otomatis di Browser (Real-time)**: Mengambil berita terbaru dari RSS feed dan menyimpannya di cache browser.
  2. **Otomatis via GitHub Actions**: Workflow terjadwal setiap hari pukul 06:00 WIB untuk memperbarui `data/news.json`.
- **Siap Deploy**: Bisa langsung di-upload ke **Vercel**, **Netlify**, atau **GitHub Pages** tanpa perlu database atau PHP.
- **Mode Gelap (Dark Mode)** & **Pencarian Berita** instan.

## Cara Menjalankan di Lokal
Cukup buka file `index.html` di browser, atau jalankan dengan live server:
```bash
npx serve .
```

## Cara Deploy ke GitHub Pages / Vercel / Netlify
1. Upload seluruh folder ini ke repository GitHub Anda.
2. Untuk **GitHub Pages**: Aktifkan di *Settings > Pages > Source: main branch*.
3. Untuk **Vercel / Netlify**: Hubungkan repository GitHub Anda, dan langsung klik *Deploy* (tidak perlu build command).
