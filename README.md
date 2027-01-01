# Main Bareng

Halaman untuk memilih game bersama teman.

- `index.html`: halaman pilih game
- `kribo/`: Ayo Party, ketik panah lalu joget di ketukan ke-4, sampai 4 pemain atau lawan bot. Lagu sendiri dibuka dari HP tiap pemain dan tidak pernah diunggah, `tempo.js` mengukur ketukannya. Daftar 10 lagu YouTube ada di `video.js`, diputar lewat pemutar resmi YouTube
- `senam/`: Joget Kribo, tirukan gerakan dan tempo instruktur
- `cerdas/`: Adu Cerdas, kuis pilihan ganda sampai 6 pemain atau lawan bot
- `jagoan/`: Jagoan RT, duel 1 lawan 1 lewat room, lawan bot, atau berdua di satu keyboard. Gerakan khas dan rangkaian tiap jagoan ada di tabel `MV` dalam `rules.js`, yang memakai angka bulat tanpa acak supaya dua HP selalu sama, bantingan bersambung Barong ada di tabel `GULAT`, pose tiap gerakan ada di `gerak.js` dan `gerak2.js` dan dihaluskan di `scene.js`, `net.js` menebak lalu mengoreksi tombol lawan
- `balap/`: Balap Kampung, balap mobil 3D sampai 6 pemain, kursi kosong diisi bot. `rules.js` berisi 5 map, item, dan bot. Tiap HP menghitung mobilnya sendiri. `scene.js` memakai three.js dari CDN
- `zona/`: Zona Merah, tembak-tembakan 3D sampai 10 orang (5 lawan 5) atau lawan bot, mode regu dan semua lawan semua. `rules.js` berisi aturan dan bot, `map.js` map aula 3 lantai, `room.js` main bareng. Setelah mengubah `map.js` atau `light.js`, jalankan `node zona/bake.js` untuk membuat ulang `cahaya.png`
- `bola/`: Liga Kampung, sepak bola 3D sebelas lawan sebelas dengan peraturan lengkap. Komputer menampilkan lapangan, HP menjadi stik lewat kode room, paling banyak 2 lawan 2 orang, sisanya bot. `stik.js` isi kiriman tombol, `sambung.js` jalur langsung HP ke komputer, `bola.js` gerak pemain dan bola, `laga.js` peraturan dan waktu, `tim.js` otak bot dan kiper, `negara.js` tim dan seragam, `scene.js` gambar 3D, `gerak.js` rekaman gerak manusia (data dari mocap.cs.cmu.edu, dibuat dengan dana NSF EIA-0196217), `suara.js` suara
- `papan.js`: leaderboard untuk semua game di atas. Disimpan di browser tiap pemain dan digabung saat bertemu di room
- `pusat.js`: mengumpulkan catatan leaderboard di satu Firebase supaya isinya sama untuk semua orang. Alamatnya diisi di `URL_PUSAT` (file yang sama ada di repository `mahjong`), aturan keamanannya `firebase-rules.json`. Hanya aktif di alamat resminya, supaya percobaan di komputer sendiri tidak tercatat
- `catat.js`: statistik kunjungan lewat Google Analytics, tanpa nama pemain dan kode room, ditambah satu baris per kunjungan di Firebase bagian `buka` (jam WIB, halaman, perangkat, kode acak per browser) yang hanya bisa dibaca pemilik di Firebase console. Hanya aktif di alamat resminya (file yang sama ada di repository `mahjong`)
- Mahjong ada di repository `mahjong`

Tes aturan: `node kribo/test.js`, `node kribo/test-tempo.js`, `node senam/test.js`, `node cerdas/test.js`, `node jagoan/test.js`, `node balap/test.js`, `node zona/test.js`, `node zona/test-room.js`, `node bola/test.js`, `node bola/test-laga.js`, `node test-papan.js`, `node test-pusat.js`, dan `node test-catat.js`
