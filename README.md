# Portofolio Desain Grafis Aditya Mahmud

Situs portofolio statis (HTML, CSS, JS biasa tanpa build) untuk logo, logo icon,
mockup produk, dan color identity. Di-host gratis di GitHub Pages.

Rujukan desain: ColorBlendr (warna dinamis) dan Behance (tampilan bersih dan interaktif).

- Seluruh warna halaman berasal dari satu warna *seed*. Saat sebuah karya di-hover atau dibuka, seluruh situs ikut berganti ke warna brand karya itu.
- Karya dibuka dalam penampil layar penuh ala Behance: gambar panjang, tombol Suka (tersimpan di browser pengunjung), tombol Bagikan, navigasi sebelumnya/berikutnya (tombol panah atau keyboard ← →), dan daftar karya lainnya.
- Grid karya dilengkapi filter, pencarian, dan overlay saat hover. Ada juga kartu profil di bagian Tentang serta tombol mode terang/gelap.

## Mengubah isi

Semua isi ada di folder `data/`, jadi tidak perlu menyentuh kode.

### `data/site.json`: profil, kontak & harga
- `name`, `initials`, `role`: nama dan keterangan di header.
- `whatsapp`: nomor WA dalam format internasional tanpa `+` (contoh `6281234567890`).
- `whatsappMessage`: pesan otomatis saat pengunjung menekan tombol WA.
- `instagram`, `behance`, `email`: tautan kontak.
- `stats`: angka di hero.
- `packages`: paket harga. Tambahkan `"featured": true` pada paket yang ingin disorot.
- `seed`: warna dasar situs saat tidak ada karya yang di-hover.
- `available`: `true` untuk menampilkan label "Menerima proyek baru".
- `photo`: path foto profil (misalnya `assets/profile.webp`). Jika dikosongkan, yang tampil adalah inisial.
- `bio`, `tools`: isi bagian Tentang. `tools` juga muncul di setiap karya, kecuali karya itu punya `tools` sendiri.

### `data/projects.json`: daftar karya
Setiap karya (brand) berisi:

| Field | Isi |
| --- | --- |
| `id` | slug unik, dipakai di link `#karya/<id>` |
| `name`, `client`, `city`, `year` | info brand |
| `tags` | filter: `logo`, `mockup`, `signage`, `merch`, `stationery`, `color` |
| `summary`, `story` | ringkasan dan cerita di balik logo |
| `colors` | palet brand `{ "name", "hex" }`. Warna pertama menjadi warna situs saat karya ini di-hover (bisa diganti dengan field `seed`). |
| `mark` | bentuk logo placeholder (`sun`, `leaf`, `basket`, `lens`, `drop`, `kawung`) |
| `mockups` | jenis mockup placeholder: `cup`, `signbox`, `tote`, `tshirt`, `stationery` |
| `images` | foto karya asli (lihat di bawah) |

### Menambahkan foto karya asli
Simpan gambar di `assets/work/<id>/` (format WebP atau JPG, lebar sekitar 1600px, di bawah 300 KB),
lalu isi `images` dengan urutan berikut:

1. sampul kartu
2. logo utama (tampil saat kartu di-hover dan di bagian atas detail)
3. dan seterusnya: mockup, sesuai urutan `mockups`; foto tambahan ditampilkan di galeri

```json
"images": [
  { "src": "assets/work/kopi-senja/cover.webp", "alt": "Gelas Kopi Senja" },
  { "src": "assets/work/kopi-senja/logo.webp", "alt": "Logo Kopi Senja" },
  "assets/work/kopi-senja/cup.webp"
]
```

Supaya gambar tajam di layar retina tapi tetap ringan di HP, setiap gambar boleh diberi
beberapa ukuran lewat `srcset`, plus `width`/`height` ukuran aslinya (mencegah halaman "melompat" saat gambar dimuat):

```json
{
  "src": "assets/work/kopi-senja/cup-1600.webp",
  "srcset": "assets/work/kopi-senja/cup-800.webp 800w, assets/work/kopi-senja/cup-1600.webp 1600w",
  "width": 1600, "height": 1200,
  "alt": "Gelas take-away Kopi Senja dengan logo matahari oranye"
}
```

Tulis `alt` sebagai deskripsi singkat isi gambar. Jika kosong, situs memakai "Nama brand: jenis mockup".

Selama `images` kosong, situs menggambar placeholder dari bentuk logo dan palet warnanya.

## Menjalankan di komputer

Buka lewat server lokal (file JSON tidak bisa dimuat lewat `file://`):

```
python3 -m http.server 8000
```

lalu buka http://localhost:8000.

## Deploy

Settings → Pages → Build and deployment → *Deploy from a branch* → `main` / `(root)`.
Situs akan tampil di `https://andikapramudya-project.github.io/protofolio-design/`.

Setelah domain final diketahui (misalnya domain sendiri), ganti alamat `andikapramudya-project.github.io/protofolio-design/`
di `index.html` (tag `canonical`, `og:url`, `og:image`, JSON-LD), `robots.txt`, dan `sitemap.xml`.
Gambar preview saat link dibagikan ada di `assets/og-image.png` (1200×630).

Font: Plus Jakarta Sans & Instrument Serif (SIL Open Font License).
