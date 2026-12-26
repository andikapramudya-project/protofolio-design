# Portofolio Desain Grafis Aditya Mahmud

Situs portofolio statis (HTML, CSS, JS biasa tanpa build) untuk brand guideline, logo,
mockup produk, dan color identity. Di-host gratis di GitHub Pages.

Gaya: **Studio Editorial**. Latar netral (putih tulang / hitam), satu jenis huruf (Inter),
dan warna hanya datang dari karya. Halaman studi kasus mengikuti struktur brand guideline
Aditya: 01 Logo, 02 Color identity, 03 Typography, 04 Supergrafis, 05 Mood color, 06 Application.

- Beranda: satu kartu lebar per brand, lalu foto penerapannya (kemasan, seragam, merchandise, signage, media sosial) dengan filter.
- Setiap brand punya halaman sendiri di `karya/<id>/`, jadi link yang dibagikan menampilkan gambar brand itu.
- Semua gambar bisa diketuk untuk dibuka layar penuh, digeser, dan diperbesar.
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
- `hero`: gambar di layar pertama (`project`, `src`, `alt`). Ganti juga `<img>` di bagian `data-hero` pada `index.html` supaya gambar tetap cepat dimuat.
- `stats` (opsional): angka di hero, `{ "value", "suffix", "label" }`. Isi hanya dengan angka yang benar.
- `testimonials` (opsional): `{ "text", "name", "business" }`. Bagian "Kata klien" muncul otomatis jika terisi.
- `packages`: paket harga. Tambahkan `"featured": true` pada paket yang ingin disorot.
- `available`: `true` untuk menampilkan label "Menerima proyek baru".
- `photo`: path foto profil (misalnya `assets/profile.webp`, rasio 4:5). Jika dikosongkan, foto tidak ditampilkan.
- `bio`, `tools`: isi bagian Tentang.

### `data/projects.json`: daftar karya

Urutan di file = urutan di situs. Gunakan gambar asli, bukan ilustrasi contoh.

| Field | Isi |
| --- | --- |
| `id` | slug unik, sama dengan nama folder `karya/<id>/` |
| `name`, `type`, `client`, `city`, `year` | info brand (`city` boleh kosong) |
| `role` | lingkup pekerjaan |
| `summary`, `story` | ringkasan dan latar belakang |
| `colors` | palet brand `{ "name", "hex" }` |
| `cover`, `coverAlt` | gambar sampul |
| `imageSize` | ukuran asli gambar, misalnya `[1600, 900]` |
| `gallery` | foto di beranda: `{ "src", "label", "type", "home" }`. `type`: `kemasan`, `seragam`, `merch`, `signage`, atau `sosial`. Tanpa `"home": true`, foto hanya muncul saat difilter |
| `chapters` | bab studi kasus: `{ "title", "text", "images": [{ "src", "alt" }] }` |

Opsi bab: `"show": 2` menampilkan dua gambar pertama dan menyimpan sisanya di tombol "Lihat semua",
`"layout": "grid"` menyusun gambar dua kolom, dan `"swatches": true` menampilkan kartu warna.

#### Menambah karya baru

1. Simpan gambar di `assets/work/<id>/` dalam dua versi WebP: `nama-1600.webp` dan `nama-800.webp` (usahakan di bawah 150 KB). Tambahkan `og.jpg` 1200×630 untuk preview link.
2. Tambahkan datanya di `data/projects.json`.
3. Salin folder `karya/raw-ripe/` menjadi `karya/<id>/`, lalu ganti `data-case`, judul, deskripsi, dan alamat di `index.html`-nya.
4. Tambahkan alamatnya di `sitemap.xml`.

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
