# Undangan Uploader

Aplikasi sederhana untuk upload file HTML undangan dan menghasilkan URL publik di Vercel.

## Menjalankan lokal

1. Buat project di [Supabase](https://supabase.com) dan buka **SQL Editor**.
2. Jalankan seluruh isi `supabase.sql`.
3. Di Supabase, buka **Authentication > Providers > Email** dan aktifkan Email provider.
4. Buat user admin melalui **Authentication > Users > Add user**.
5. Salin `.env.example` menjadi `.env.local`, lalu isi URL project dan anon key dari **Project Settings > API**.
6. Jalankan:

```bash
npm install
npm run dev
```

Buka `http://localhost:3000/login` dan login dengan user Supabase.

## Deploy ke Vercel gratis

1. Push folder ini ke repository GitHub.
2. Di Vercel pilih **Add New Project**, lalu import repository tersebut.
3. Tambahkan environment variables `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Deploy. URL gratis akan berbentuk `https://nama-project.vercel.app`.
5. Jika nama project `undangan` tersedia, URL-nya menjadi `https://undangan.vercel.app`.

## Batasan versi awal

Versi ini menerima satu file `.html` maksimal 5 MB. Slug URL dan judul dibaca otomatis dari nilai `urlUndangan` (contoh `https://buatundanganonline.com/nuge-anang` menjadi `nuge-anang`), sedangkan judul dibaca dari `namaMempelai` dan dibuat dengan format `Undangan [nama mempelai]`. Nilai dapat berada di HTML atau diisi melalui JavaScript. Jika URL tidak ditemukan, nama mempelai atau nama file digunakan sebagai cadangan. Upload ulang dengan URL yang sama akan menimpa file lama (fitur Timpa), dan setiap undangan bisa dihapus dari daftar. CSS, JavaScript, dan gambar lokal harus sudah tertanam dalam HTML atau memakai URL eksternal. File ditampilkan dalam iframe sandbox agar HTML klien tidak berjalan langsung di dashboard.
