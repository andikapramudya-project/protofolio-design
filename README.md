# Portofolio Desain Grafis Aditya Mahmud

Situs portofolio statis (HTML, CSS, JS biasa tanpa build) untuk brand guideline, logo,
mockup produk, dan color identity. Di-host gratis di GitHub Pages.

Gaya: **Studio Editorial**. Latar netral (putih tulang / hitam), satu jenis huruf (Inter),
dan warna hanya datang dari karya. Halaman studi kasus mengikuti struktur brand guideline
Aditya: 01 Logo, 02 Color identity, 03 Typography, 04 Supergrafis, 05 Mood color, 06 Application.

- Bagian atas menampilkan satu logo di berbagai media (gelas, kemasan, seragam, dan lainnya). Digeser di HP atau dipilih lewat tombol.
- Grid karya dengan filter. Karya yang diberi `"featured": true` tampil lebar lengkap dengan ringkasan dan palet warnanya.
- Di HP ada menu bawah (Karya, Layanan, Tentang, WhatsApp) yang mudah dijangkau jempol.
- Gambar studi kasus bisa dibuka layar penuh, digeser, dan diperbesar.
- Studi kasus layar penuh: info klien, cerita, daftar bab yang menempel di atas, palet warna yang bisa diklik untuk menyalin HEX, navigasi ← → antarkarya, dan tombol Bagikan.
- Nomor bab otomatis memakai warna brand pertama yang cukup kontras dengan latar.
- Mode terang/gelap, aman untuk pembaca layar dan pengguna yang mematikan animasi.

## Mengubah isi

Semua isi ada di folder `data/`, jadi tidak perlu menyentuh kode.

### `data/site.json`: profil, kontak & harga
- `name`, `initials`, `role`: nama dan keterangan di header.
- `lead` (opsional): kalimat di samping judul utama.
- `whatsapp`: nomor WA dalam format internasional tanpa `+` (contoh `6281234567890`).
- `whatsappMessage`: pesan otomatis saat pengunjung menekan tombol WA.
- `instagram`, `behance`, `email`: tautan kontak.
- `stats`: angka di bawah hero, misalnya `{ "value": 40, "suffix": "+", "label": "brand dirancang" }`. Jika kosong (`[]`), tidak ditampilkan. Isi hanya dengan angka asli.
- `showcase`: foto di hero. `project` = `id` karya, `items` = daftar `{ "label", "src", "alt" }`.
- `packages`: paket harga. Tambahkan `"featured": true` pada paket yang ingin disorot.
- `available`: `true` untuk menampilkan label "Menerima proyek baru".
- `photo`: path foto profil (misalnya `assets/profile.webp`, rasio 4:5). Jika dikosongkan, bagian foto tidak ditampilkan.
- `bio`, `tools`: isi bagian Tentang.

### `data/projects.json`: daftar karya

Urutan di file = urutan di situs. Field umum:

| Field | Isi |
| --- | --- |
| `id` | slug unik, dipakai di link `#karya/<id>` |
| `name`, `client`, `city`, `year` | info brand (`city` boleh kosong) |
| `role` | lingkup pekerjaan, tampil di bagian "Lingkup" |
| `tags` | filter: `guideline`, `logo`, `mockup`, `signage`, `merch`, `stationery`, `color` |
| `featured` | `true` agar kartu tampil lebar |
| `concept` | `true` untuk karya contoh, diberi label "Contoh konsep". Hapus untuk karya klien asli |
| `summary`, `story` | ringkasan dan latar belakang |
| `colors` | palet brand `{ "name", "hex" }`, tampil sebagai kartu warna (HEX, RGB, CMYK) |
| `cover`, `coverAlt` | gambar sampul kartu dan studi kasus |
| `hover` | gambar yang muncul saat kartu di-hover |
| `imageSize` | ukuran asli gambar, misalnya `[1600, 900]` (mencegah halaman melompat saat gambar dimuat) |
| `chapters` | bab studi kasus (lihat di bawah) |

#### Karya asli dengan bab (contoh: Raw & Ripe)

Ekspor setiap halaman guideline sebagai gambar, simpan di `assets/work/<id>/`, lalu isi `chapters`:

```json
"chapters": [
  { "title": "Logo", "text": "Penjelasan singkat bab ini.", "images": ["assets/work/raw-ripe/04-1600.webp"] },
  { "title": "Color identity", "text": "...", "swatches": true, "images": ["assets/work/raw-ripe/11-1600.webp"] }
]
```

- `"swatches": true` menampilkan kartu warna dari `colors` di bab itu.
- Tips ukuran: simpan dua versi WebP, `nama-1600.webp` dan `nama-800.webp`. Situs otomatis memakai versi 800px di HP. Usahakan di bawah 150 KB per gambar.
- Gambar bisa juga ditulis sebagai objek `{ "src", "alt", "srcset", "width", "height" }`.

#### Karya contoh tanpa foto

Karya yang belum punya `chapters` digambar otomatis dari `mark` (bentuk logo: `sun`, `leaf`, `basket`, `lens`, `drop`, `kawung`),
`colors`, dan `mockups` (`cup`, `signbox`, `tote`, `tshirt`, `stationery`), dengan bab Logo, Color identity, dan Application.
Ganti karya contoh ini dengan karya asli sebelum situs dibagikan.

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

Font: Inter (SIL Open Font License).
