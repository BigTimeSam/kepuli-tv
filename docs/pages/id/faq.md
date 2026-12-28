---
title: Tanya jawab | Kepuli-TV – Pemutar IPTV
description: Apakah Kepuli-TV gratis? Apakah ada salurannya? Bisakah dipakai di Android dan iPhone? Jawaban singkat tentang pemutar IPTV untuk Chrome, Firefox, Edge, dan Android.
alt: Kepuli-TV memutar saluran langsung di samping daftar saluran
---

# Tanya jawab

Jawaban singkat tentang Kepuli-TV, pemutar IPTV gratis untuk Chrome, Firefox,
Edge, dan Android, beserta tautan ke halaman yang memuat langkah-langkahnya.

## Apakah Kepuli-TV gratis?

Ya. Kepuli-TV gratis dan sumber terbuka dengan lisensi MIT. Tidak ada akun
pada kami, tidak ada versi berbayar, dan pemutar ini tidak mengirim apa pun
kepada kami.

## Apakah Kepuli-TV sudah berisi saluran?

Tidak. Kepuli-TV hanyalah pemutar. Tidak ada saluran, daftar putar, atau
media di dalamnya, dan ia tidak memutar apa-apa sampai kamu menambahkan akun
atau daftar putar dari penyediamu sendiri. Kami tidak menjual, menyediakan,
atau merekomendasikan langganan IPTV.

## Di browser apa saja ia berjalan?

Google Chrome 116 atau lebih baru, Mozilla Firefox 130 atau lebih baru, dan
Microsoft Edge di komputer, Firefox untuk Android 142 atau lebih baru, dan
Orion di iPhone. Lihat [Chrome](/iptv-player-chrome/),
[Firefox](/iptv-player-firefox/), [Android](/iptv-player-android/), dan
[iPhone](/iptv-player-iphone/).

## Apakah Kepuli-TV berafiliasi dengan penyedia IPTV?

Tidak, begitu juga dengan perusahaan lain: ini proyek independen. Gunakan
hanya untuk konten yang berhak kamu tonton.

## Bisakah dipakai di Android?

Ya. Kepuli-TV punya aplikasi tersendiri untuk ponsel dan tablet Android, yang
sedang diuji di Google Play: untuk ikut menguji hanya perlu tiga langkah, yang
ada di [halaman aplikasi Android](/iptv-app-android/). Kepuli-TV juga berjalan
di [Firefox untuk Android](/iptv-player-android/). Chrome untuk Android tidak
memasang ekstensi.

## Bisakah dipakai di Android TV dan Google TV?

Ya, lewat [aplikasi Android](/iptv-app-android/) yang sama, yang dikendalikan
dengan remote. Kamu bergabung dalam pengujian lewat ponsel atau komputer, lalu
menginstal aplikasinya dari Play Store televisi itu sendiri.

## Bisakah dipakai di iPhone?

Ya, di browser Orion, yang memasang pengaya Firefox di iOS. Safari tidak bisa.
Langkah-langkahnya ada di [halaman iPhone](/iptv-player-iphone/). Aplikasi
tersendiri untuk iPhone dan iPad akan segera hadir.

## Bagaimana cara menambahkan daftar putar M3U?

Tempel alamatnya di kolom pertama, atau pilih filenya, lalu tekan
**Hubungkan**. Lihat [Daftar putar M3U](/m3u-playlist-player/).

## Bagaimana cara terhubung dengan Xtream Codes?

Tempel alamat yang dikirim penyedia, atau isi server, nama pengguna, dan
kata sandi. Lihat [Xtream Codes](/xtream-codes-player/).

## Apakah portal Stalker dan alamat MAC didukung?

Ya: alamat portal dan alamat MAC yang terdaftar pada langgananmu sendiri.
Lihat [Portal Stalker](/stalker-portal-player/).

## "Server penyedia salah dikonfigurasi": apa artinya? {#https}

Kamu memasukkan alamat yang diawali `http://`, tetapi koneksi dialihkan ke
`https://`, dan di sana server tidak menjawab. Nama pengguna dan kata sandimu
bukan penyebabnya, dan kesalahannya bukan di Kepuli-TV.

**Contoh.** Penyedia memberimu alamat `http://tv.panel.example.com`. Server
menjawab di sana, tetapi pengaturan domainnya (DNS) berisi catatan HTTPS yang
menyuruh browser memakai HTTPS. Browser menurut dan membuka
`https://tv.panel.example.com`. Server tidak punya sertifikat yang sah untuk
nama itu, jadi koneksi gagal sebelum ada yang dimuat.

**Mengapa berfungsi di pemutar lain?** Banyak pemutar tidak membaca catatan itu
dan memakai alamat persis seperti yang kamu masukkan. Browser mengikuti catatan
itu, dan ekstensi tidak bisa mencegahnya. Kesalahannya juga bisa muncul dan
hilang, karena browser tidak selalu menerima catatan itu tepat waktu.

**Apa yang bisa kamu lakukan?**

- Minta alamat lain kepada penyedia. Banyak yang punya beberapa.
- Beri tahu penyedia: "Domain ini punya catatan HTTPS di DNS, tetapi HTTPS
  tidak berfungsi di server." Mereka bisa menambahkan sertifikat atau menghapus
  catatan itu.
- Jangan ubah protokol ke HTTPS di pengaturan: justru itulah yang gagal.

## Apakah ada panduan acara (EPG)?

Ya, dengan catch-up, pencarian acara, dan pengingat. Lihat
[panduan acara](/iptv-epg-guide/).

## Bisakah menonton film dan serial?

Ya. Film dan serial punya tab sendiri, dengan sampul, sinopsis, dan titik
lanjut, dan file MKV diputar di tab. Lihat
[MKV di browser](/mkv-player-browser/).

## Apakah perlu pemutar media terpisah?

Tidak. Semuanya diputar di Kepuli-TV sendiri. Untuk file langka yang tidak
bisa diputarnya, menu pemutar menyerahkan siaran ke VLC.

## Bisakah merekam?

Ya: saluran yang kamu tonton, atau acara yang dijadwalkan dari panduan.
Perekaman mati sampai kamu menyalakannya di pengaturan, dan rekaman hanya
untuk keperluan pribadi.

## Di mana nama pengguna dan kata sandiku disimpan?

Di penyimpanan milik pemutar di perangkatmu. Keduanya baru sampai ke
komputermu yang lain jika kamu menyalakan sinkronisasi dan menyertakan kata
sandi. Lihat [kebijakan privasi](/privacy/).

## Bahasa apa saja yang tersedia?

Tiga puluh, diganti di pengaturan.

## Ada yang tidak berfungsi. Ke mana harus bertanya?

[Pemecahan masalah](/troubleshooting/) membahas pesan-pesan dan penyebab yang
umum. Jika tidak membantu, tulis ke [contact@kepuli.tv](mailto:contact@kepuli.tv). Untuk bug, buka [isu di GitHub](https://github.com/BigTimeSam/kepuli-tv/issues)
dengan menyebut browser atau perangkatmu dan langkah-langkahnya, tanpa data loginmu.
