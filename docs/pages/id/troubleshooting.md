---
title: Pemecahan masalah: koneksi dan pemutaran | Kepuli-TV
description: Koneksi gagal, saluran tidak berputar, atau gambar tersendat? Arti setiap pesan di Kepuli-TV, kemungkinan penyebabnya, dan apa yang dicoba lebih dulu.
alt: Kepuli-TV memutar saluran langsung di samping daftar saluran
---

# Pemecahan masalah

Arti pesan-pesan di Kepuli-TV, apa yang biasanya menyebabkannya, dan apa yang
bisa dicoba, dimulai dari yang paling mungkin. Sebagian besar masalah berasal
dari alamat, izin browser, atau server penyedia.

## Koneksi gagal: apa yang diperiksa lebih dulu?

1. **Tempel, jangan diketik.** Salin seluruh alamat dari pesan penyediamu, dari
   `http` sampai akhir. Kepuli-TV mengenali jenis koneksinya dari alamat itu.
2. **Izinkan akses.** Browser bertanya apakah Kepuli-TV boleh menjangkau server
   penyediamu. Tanpa **Izinkan**, tidak ada yang bisa dimuat.
3. **Matikan VPN**, atau nyalakan, lalu coba lagi. Sebagian penyedia menolak
   koneksi lewat VPN, sebagian lain hanya berjalan dari negara tertentu.
4. **Coba data yang sama di pemutar lain atau di perangkat lain.** Jika di sana
   juga tidak berjalan, masalahnya ada di akun atau server, dan penyediamu bisa
   membantu.

## "Server tidak menjawab"

Server sama sekali tidak bisa dijangkau. Penyebab yang umum:

- alamat atau port salah ketik, atau `https` padahal penyedia memakai `http`,
  atau sebaliknya
- browser belum diizinkan menjangkau server: pesannya akan menyebutkan itu, dan
  **Izinkan akses** menjadi tombol pertama
- VPN, firewall, filter DNS, atau penyedia internetmu memblokir server
- server penyedia sedang mati: coba lagi dalam beberapa menit

## "Server tidak menerima nama pengguna dan kata sandi ini"

Salin lagi nama pengguna dan kata sandi dari pesan penyediamu: huruf besar dan
kecil berpengaruh, dan spasi di akhir mudah ikut tersalin. Jika sudah benar,
tanyakan kepada penyedia apakah akunnya aktif. Langganan yang sudah habis
diberitahukan beserta tanggalnya.

## "Server menolak akses"

Server menjawab, tetapi tidak meloloskan apa pun. Biasanya ini blokir
berdasarkan negara, VPN, atau terlalu banyak percobaan dalam waktu singkat.
Coba tanpa VPN atau lewat negara lain, tunggu beberapa menit, dan tanyakan
kepada penyedia alamat mana yang dipakai di tempatmu.

Beberapa server juga hanya menerima pemutar yang dikenalnya. Jika penyedia
memintamu memakai **User-Agent** tertentu, tuliskan di pengaturan koneksi, di
bawah **Pengaturan lanjutan** (mulai versi 1.22.0).

## "Alamat ini tidak menjawab seperti server Xtream Codes"

Alamatnya mengarah ke suatu tempat, tetapi bukan ke server Xtream Codes.
Periksa server dan port. Jika penyedia memberimu alamat daftar putar, pilih
**Alamat daftar putar (M3U)** dan tempel seluruhnya di sana. Mulai versi 1.21.0,
akun baru yang servernya hanya punya daftar putar otomatis terhubung lewat
daftar itu. Lihat [Xtream Codes](/xtream-codes-player/) dan
[Daftar putar M3U](/m3u-playlist-player/).

## "Alamat tidak mengembalikan daftar putar M3U"

Server mengirim halaman web atau pesan galat, bukan daftar putarnya: sering
berupa halaman login, pemberitahuan akun kedaluwarsa, atau alamat yang
terpotong. Buka alamat itu di tab browser. Daftar putar akan tersimpan sebagai
file atau tampil sebagai teks yang diawali `#EXTM3U`; kalau yang muncul halaman,
kamu perlu alamat lain dari penyedia.

## Portal Stalker tidak terhubung

Periksa apakah alamat portalnya sesuai dengan yang diberikan penyedia, sering
berakhiran `/c/`, dan apakah alamat MAC-nya yang terdaftar pada langgananmu.
Satu alamat MAC biasanya hanya bekerja di satu perangkat pada satu waktu. Lihat
[Portal Stalker](/stalker-portal-player/).

## Jenis koneksi apa yang saya punya?

- Satu alamat panjang berisi `username=` dan `password=`: tempel apa adanya.
- Server, nama pengguna, dan kata sandi terpisah: **Server dan kredensial
  (Xtream Codes)**.
- Alamat yang berakhiran `.m3u` atau `.m3u8`, atau sebuah file: **Alamat daftar
  putar (M3U)**.
- Alamat portal dan alamat MAC: **Portal Stalker (alamat MAC)**.

Jika kamu tidak punya satu pun, kamu perlu langganan atau daftar putar dulu:
Kepuli-TV hanya pemutar dan tidak menyertakan saluran. Penyedia yang hanya
menawarkan aplikasi atau situs web sendiri tidak bisa ditambahkan.

## Daftar termuat, tetapi saluran tidak berputar

- **Coba saluran lain.** Jika hanya satu yang gagal, mungkin sedang mati di
  penyedia.
- **"Izin diperlukan"** berarti siarannya datang dari server lain: pilih
  **Izinkan akses**, atau **Izinkan semua alamat** jika saluran mengalihkanmu ke
  server yang tidak disebutkan browser.
- **Ganti mode pemutaran** di bawah gambar dari **Otomatis** ke **TS** atau
  **HLS**.
- **Tutup perangkat lain.** Banyak langganan hanya mengizinkan satu koneksi
  sekaligus.
- **"Tidak ada siaran saat ini"** berarti penyedia mengirim pemberitahuan atau
  klip sebagai pengganti saluran, misalnya karena tidak ditayangkan di
  negaramu.

## Gambar tersendat atau berhenti

Pilih ukuran gambar yang lebih kecil di samping mode pemutaran, jika saluran
punya beberapa ukuran. Coba pakai kabel atau pindah lebih dekat ke router, dan
tonton salurannya di waktu yang lebih sepi: server penyedia sering paling sibuk
pada malam hari. Di pengaturan browser, pastikan akselerasi grafis menyala.
**Tampilkan statistik siaran di atas gambar** di pengaturan menampilkan
resolusi dan bitrate.

## Film tidak ada suaranya atau tidak berputar

Browser tidak memutar semua format. Kepuli-TV membongkar sendiri file MKV dan
mendekode suara AC-3, E-AC-3, dan DTS, tetapi beberapa file di luar
kemampuannya: menu ☰ di bawah gambar menyerahkannya ke VLC. Lihat
[MKV di browser](/mkv-player-browser/).

## Daftarnya lama, atau ada yang hilang

Di **Pengaturan › Akun dan data**, buka **Kelola data tersimpan** dan pilih
**Segarkan daftar**. Kategori yang kamu sembunyikan tetap tersembunyi sampai
kamu menampilkannya lagi.

## Tidak ada yang membantu

Tulis ke [contact@kepuli.tv](mailto:contact@kepuli.tv) atau buka
[isu di GitHub](https://github.com/BigTimeSam/kepuli-tv/issues). Sebutkan
browser atau perangkatmu, versi Kepuli-TV, jenis koneksi, dan pesan yang kamu
lihat. Jangan sertakan nama pengguna, kata sandi, atau alamat apa pun yang
memuatnya.
