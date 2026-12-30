/* Bank soal Adu Cerdas.
   Tabel: "kunci=jawaban=tingkat!bukan pengecoh". Pengecoh diambil dari jawaban lain di tabel yang sama.
   Soal lepas: "tingkat|pertanyaan|jawaban benar|salah|salah|salah". Tingkat 1 mudah, 2 sedang, 3 sulit. */
(function (root) {
  'use strict';
  const BANK = [];
  const add = q => BANK.push(q);
  function table(c, tmpl, rows, base = 2) {
    const list = rows.split(';').map(s => s.trim()).filter(Boolean).map(s => {
      const [main, no] = s.split('!'), [k, a, l] = main.split('=');
      return { k, a, l: +(l || base), no: no ? no.split(',') : [] };
    });
    const pool = [...new Set(list.map(r => r.a))];
    for (const r of list) add({ c, l: r.l, q: tmpl.replace('#', r.k), a: r.a, pool: pool.filter(x => x !== r.a && !r.no.includes(x)) });
  }
  function hand(c, text) {
    for (const s of text.trim().split('\n')) {
      const [l, q, a, ...w] = s.trim().split('|');
      add({ c, l: +l, q, a, pool: w });
    }
  }
  const years = (c, rows) => rows.trim().split('\n').forEach(s => { const [l, q, a] = s.trim().split('|'); add({ c, l: +l, q, a, year: true }); });

  /* ---------- Geografi ---------- */
  const CAP = 'Apa ibu kota negara #?';
  table('Geografi', CAP, 'Malaysia=Kuala Lumpur=1;Thailand=Bangkok=1;Filipina=Manila=1;Vietnam=Hanoi=1;Kamboja=Phnom Penh=2;Laos=Vientiane=2;Myanmar=Naypyidaw=2;Brunei Darussalam=Bandar Seri Begawan=1;Timor Leste=Dili=1;Jepang=Tokyo=1;Korea Selatan=Seoul=1;Korea Utara=Pyongyang=1;Tiongkok=Beijing=1;Mongolia=Ulaanbaatar=2;India=New Delhi=1;Pakistan=Islamabad=2;Bangladesh=Dhaka=2;Nepal=Kathmandu=2;Bhutan=Thimphu=3;Maladewa=Malé=2;Afghanistan=Kabul=2');
  table('Geografi', CAP, 'Arab Saudi=Riyadh=1;Iran=Teheran=1;Irak=Baghdad=1;Suriah=Damaskus=2;Lebanon=Beirut=2;Yordania=Amman=2;Turki=Ankara=2;Qatar=Doha=1;Kuwait=Kota Kuwait=1;Oman=Muskat=2;Bahrain=Manama=2;Yaman=Sanaa=2;Uni Emirat Arab=Abu Dhabi=2;Uzbekistan=Tashkent=3;Kazakhstan=Astana=3;Kirgizstan=Bishkek=3;Tajikistan=Dushanbe=3;Turkmenistan=Ashgabat=3;Azerbaijan=Baku=3;Georgia=Tbilisi=3;Armenia=Yerevan=3');
  table('Geografi', CAP, 'Inggris=London=1;Prancis=Paris=1;Jerman=Berlin=1;Italia=Roma=1;Spanyol=Madrid=1;Portugal=Lisbon=1;Belanda=Amsterdam=1;Belgia=Brussel=2;Swiss=Bern=2;Austria=Wina=2;Polandia=Warsawa=2;Ceko=Praha=2;Slowakia=Bratislava=3;Hungaria=Budapest=2;Rumania=Bukares=2;Bulgaria=Sofia=2;Yunani=Athena=1;Rusia=Moskwa=1;Ukraina=Kyiv=1;Belarus=Minsk=3;Lituania=Vilnius=3;Latvia=Riga=3;Estonia=Tallinn=3;Finlandia=Helsinki=2;Swedia=Stockholm=1;Norwegia=Oslo=1;Denmark=Kopenhagen=1;Islandia=Reykjavik=2;Irlandia=Dublin=2;Kroasia=Zagreb=2;Serbia=Beograd=2;Slovenia=Ljubljana=3;Bosnia dan Herzegovina=Sarajevo=2;Albania=Tirana=3;Makedonia Utara=Skopje=3;Montenegro=Podgorica=3;Moldova=Chișinău=3;Malta=Valletta=3');
  table('Geografi', CAP, 'Mesir=Kairo=1;Maroko=Rabat=2;Aljazair=Aljir=2;Tunisia=Tunis=2;Libya=Tripoli=2;Sudan=Khartoum=2;Etiopia=Addis Ababa=2;Kenya=Nairobi=2;Uganda=Kampala=3;Rwanda=Kigali=3;Somalia=Mogadishu=2;Nigeria=Abuja=2;Ghana=Accra=3;Senegal=Dakar=2;Mali=Bamako=3;Kamerun=Yaoundé=3;Angola=Luanda=3;Mozambik=Maputo=3;Madagaskar=Antananarivo=3;Zimbabwe=Harare=3;Zambia=Lusaka=3;Namibia=Windhoek=3;Botswana=Gaborone=3;Burkina Faso=Ouagadougou=3');
  table('Geografi', CAP, 'Amerika Serikat=Washington, D.C.=1;Kanada=Ottawa=2;Meksiko=Kota Meksiko=1;Kuba=Havana=2;Jamaika=Kingston=2;Haiti=Port-au-Prince=3;Panama=Kota Panama=1;Kosta Rika=San José=3;Brasil=Brasília=2;Argentina=Buenos Aires=1;Cile=Santiago=2;Peru=Lima=2;Kolombia=Bogotá=2;Venezuela=Caracas=2;Ekuador=Quito=2;Uruguay=Montevideo=3;Paraguay=Asunción=3;Suriname=Paramaribo=2;Guyana=Georgetown=3;Australia=Canberra=2;Selandia Baru=Wellington=2;Papua Nugini=Port Moresby=2;Fiji=Suva=3;Samoa=Apia=3;Vanuatu=Port Vila=3;Kepulauan Solomon=Honiara=3');
  table('Geografi', 'Mata uang negara # adalah …', 'Thailand=Baht=1;Vietnam=Dong=1;Kamboja=Riel=2;Laos=Kip=2;Myanmar=Kyat=2;Malaysia=Ringgit=1;Jepang=Yen=1;Korea Selatan=Won=1;Tiongkok=Yuan=1;Mongolia=Tugrik=3;Bangladesh=Taka=2;Bhutan=Ngultrum=3;Maladewa=Rufiyaa=3;Iran=Rial=2;Turki=Lira=1;Polandia=Zloty=2;Ceko=Koruna=2;Hungaria=Forint=2;Rumania=Leu=3;Rusia=Rubel=1;Ukraina=Hryvnia=3;Georgia=Lari=3;Armenia=Dram=3;Azerbaijan=Manat=3;Kazakhstan=Tenge=3;Uzbekistan=Som=3;Afrika Selatan=Rand=2;Nigeria=Naira=2;Ghana=Cedi=3;Etiopia=Birr=3;Zambia=Kwacha=3;Angola=Kwanza=3;Maroko=Dirham=2;Brasil=Real=2;Peru=Sol=3;Paraguay=Guarani=3;Papua Nugini=Kina=3;Tonga=Paʻanga=3;Inggris=Pound sterling=1;Swiss=Franc=2');
  table('Geografi', '# berada di negara mana?', 'Menara Eiffel=Prancis=1;Tembok Besar=Tiongkok=1;Taj Mahal=India=1;Colosseum=Italia=1;Machu Picchu=Peru=2;Patung Kristus Penebus=Brasil=1;Petra=Yordania=2;Angkor Wat=Kamboja=1;Patung Liberty=Amerika Serikat=1;Big Ben=Inggris=1;Sagrada Família=Spanyol=2;Parthenon=Yunani=2;Hagia Sophia=Turki=1;Gunung Fuji=Jepang=1;Burj Khalifa=Uni Emirat Arab=1;Piramida Giza=Mesir=1;Sydney Opera House=Australia=1;Gerbang Brandenburg=Jerman=2;Katedral Santo Basil=Rusia=2;Menara Kembar Petronas=Malaysia=1;Chichén Itzá=Meksiko=2;Air Terjun Angel=Venezuela=3;Pulau Paskah=Cile=2;Atomium=Belgia=3;Shwedagon=Myanmar=2;Teluk Ha Long=Vietnam=2;Sigiriya=Sri Lanka=3;Borobudur=Indonesia=1;Wat Arun=Thailand=2;Kinderdijk=Belanda=3;Gunung Kilimanjaro=Tanzania=2;Danau Bled=Slovenia=3;Kastel Bran=Rumania=3;Merlion=Singapura=1;Patung Putri Duyung Kecil=Denmark=2;Jembatan Charles=Ceko=3;Istana Schönbrunn=Austria=3;Masjid Hassan II=Maroko=3;Gurun Atacama=Cile=3!Peru;Laguna Biru (Blue Lagoon) Grindavík=Islandia=2;Paro Taktsang=Bhutan=3;Menara CN=Kanada=2');
  table('Geografi', 'Negara # terletak di benua …', 'Mesir=Afrika=1;Kenya=Afrika=1;Nigeria=Afrika=1;Maroko=Afrika=1;Ghana=Afrika=1;Senegal=Afrika=2;Namibia=Afrika=2;Lesotho=Afrika=3;Malawi=Afrika=3;Chad=Afrika=2;Eritrea=Afrika=3;Brasil=Amerika Selatan=1;Argentina=Amerika Selatan=1;Peru=Amerika Selatan=1;Suriname=Amerika Selatan=2;Uruguay=Amerika Selatan=2;Bolivia=Amerika Selatan=2;Guyana=Amerika Selatan=3;Kanada=Amerika Utara=1;Meksiko=Amerika Utara=1;Kuba=Amerika Utara=2;Belize=Amerika Utara=3;Honduras=Amerika Utara=2;Portugal=Eropa=1;Polandia=Eropa=1;Estonia=Eropa=2;Andorra=Eropa=3;Liechtenstein=Eropa=3;Mongolia=Asia=1;Yaman=Asia=1;Bhutan=Asia=2;Tajikistan=Asia=2;Fiji=Oseania=2;Tuvalu=Oseania=3;Nauru=Oseania=3;Palau=Oseania=3');
  hand('Geografi', `
1|Samudra terluas di dunia adalah …|Samudra Pasifik|Samudra Atlantik|Samudra Hindia|Samudra Arktik
1|Benua terluas di dunia adalah …|Asia|Afrika|Amerika Utara|Eropa
1|Gunung tertinggi di dunia dari permukaan laut adalah …|Everest|K2|Kangchenjunga|Lhotse
2|Gunung tertinggi di Afrika adalah …|Kilimanjaro|Gunung Kenya|Ras Dashen|Atlas
3|Gunung tertinggi di Amerika Selatan adalah …|Aconcagua|Chimborazo|Huascarán|Cotopaxi
2|Gurun pasir panas terluas di dunia adalah …|Sahara|Gobi|Kalahari|Arab
2|Negara terkecil di dunia menurut luas wilayah adalah …|Vatikan|Monako|Nauru|San Marino
1|Negara terluas di dunia adalah …|Rusia|Kanada|Tiongkok|Amerika Serikat
2|Palung terdalam di dunia adalah Palung …|Mariana|Jawa|Tonga|Filipina
2|Danau terdalam di dunia adalah Danau …|Baikal|Tanganyika|Superior|Matano
3|Danau dengan permukaan terendah di Bumi adalah …|Laut Mati|Danau Assal|Laut Kaspia|Danau Eyre
2|Pulau terluas di dunia adalah …|Greenland|Papua|Kalimantan|Madagaskar
1|Garis khayal yang membagi Bumi menjadi utara dan selatan disebut garis …|Khatulistiwa|Bujur|Wallace|Tanggal Internasional
2|Garis bujur 0 derajat melewati kawasan …|Greenwich|Paris|Berlin|Lisbon
2|Terusan yang menghubungkan Laut Merah dan Laut Tengah adalah Terusan …|Suez|Panama|Kiel|Korintus
1|Terusan Panama menghubungkan Samudra Pasifik dengan Samudra …|Atlantik|Hindia|Arktik|Selatan
3|Selat yang memisahkan Asia dan Amerika Utara adalah Selat …|Bering|Magellan|Gibraltar|Hormuz
2|Selat yang memisahkan Spanyol dan Maroko adalah Selat …|Gibraltar|Bosporus|Bering|Dover
2|Sungai yang melewati kota Paris adalah Sungai …|Seine|Thames|Rhein|Donau
2|Sungai yang melewati kota London adalah Sungai …|Thames|Seine|Tiber|Donau
3|Sungai yang melewati kota Roma adalah Sungai …|Tiber|Po|Arno|Rhein
1|Negeri Sakura adalah julukan untuk negara …|Jepang|Korea Selatan|Tiongkok|Vietnam
1|Negeri Kanguru adalah julukan untuk negara …|Australia|Selandia Baru|Afrika Selatan|Fiji
1|Negeri Kincir Angin adalah julukan untuk negara …|Belanda|Belgia|Denmark|Jerman
2|Negeri Gajah Putih adalah julukan untuk negara …|Thailand|India|Myanmar|Laos
2|Negeri Tirai Bambu adalah julukan untuk negara …|Tiongkok|Jepang|Vietnam|Mongolia
3|Negara yang wilayahnya dikelilingi seluruhnya oleh Afrika Selatan adalah …|Lesotho|Eswatini|Botswana|Namibia
3|Negara di Asia Tenggara yang tidak memiliki laut adalah …|Laos|Kamboja|Myanmar|Vietnam
2|Kota yang wilayahnya berada di dua benua, Asia dan Eropa, adalah …|Istanbul|Ankara|Athena|Kairo
2|Bendera negara yang bergambar daun mapel adalah bendera …|Kanada|Lebanon|Siprus|Norwegia
3|Bendera negara yang bergambar pohon aras (cedar) adalah bendera …|Lebanon|Suriah|Siprus|Kanada
3|Satu-satunya bendera negara yang tidak berbentuk segi empat adalah bendera …|Nepal|Bhutan|Swiss|Qatar
3|Ibu kota negara bagian California adalah …|Sacramento|Los Angeles|San Francisco|San Diego
2|Kota terbesar di Australia menurut jumlah penduduk pada 2020 adalah …|Sydney|Canberra|Perth|Adelaide`);

  /* ---------- Indonesia ---------- */
  table('Indonesia', 'Apa ibu kota Provinsi #?', 'Aceh=Banda Aceh=1;Sumatera Utara=Medan=1;Sumatera Barat=Padang=1;Riau=Pekanbaru=1;Kepulauan Riau=Tanjungpinang=2!Tanjungpandan;Jambi=Kota Jambi=1;Sumatera Selatan=Palembang=1;Kepulauan Bangka Belitung=Pangkalpinang=2;Bengkulu=Kota Bengkulu=1;Lampung=Bandar Lampung=1;Banten=Serang=2;Jawa Barat=Bandung=1;Jawa Tengah=Semarang=1;Jawa Timur=Surabaya=1;Bali=Denpasar=1;Nusa Tenggara Barat=Mataram=1;Nusa Tenggara Timur=Kupang=1;Kalimantan Barat=Pontianak=1;Kalimantan Tengah=Palangka Raya=2;Kalimantan Selatan=Banjarbaru=3;Kalimantan Timur=Samarinda=2;Kalimantan Utara=Tanjung Selor=3;Sulawesi Utara=Manado=1;Gorontalo=Kota Gorontalo=1;Sulawesi Tengah=Palu=2;Sulawesi Barat=Mamuju=2;Sulawesi Selatan=Makassar=1;Sulawesi Tenggara=Kendari=2;Maluku=Ambon=1;Maluku Utara=Sofifi=3;Papua=Jayapura=1;Papua Barat=Manokwari=2;Papua Barat Daya=Kota Sorong=3;Papua Tengah=Nabire=3');
  const PROV = [
    ['Rumah adat # berasal dari …', 'Gadang=Sumatera Barat=1;Tongkonan=Sulawesi Selatan=1!Sulawesi Barat;Honai=Papua=1;Krong Bade=Aceh=2;Bolon=Sumatera Utara=2;Limas=Sumatera Selatan=2;Nuwo Sesat=Lampung=3;Kebaya=DKI Jakarta=2;Lamin=Kalimantan Timur=3;Baileo=Maluku=3;Banua Tada=Sulawesi Tenggara=3;Dulohupa=Gorontalo=3;Tambi=Sulawesi Tengah=3;Dalam Loka=Nusa Tenggara Barat=3;Bubungan Lima=Bengkulu=3;Bubungan Tinggi=Kalimantan Selatan=3;Selaso Jatuh Kembar=Riau=3'],
    ['Tari # berasal dari …', 'Saman=Aceh=1;Seudati=Aceh=2;Kecak=Bali=1;Pendet=Bali=1;Piring=Sumatera Barat=1;Reog Ponorogo=Jawa Timur=1;Jaipong=Jawa Barat=1;Tor-Tor=Sumatera Utara=1;Gending Sriwijaya=Sumatera Selatan=2;Lego-Lego=Nusa Tenggara Timur=3;Cakalele=Maluku=2!Maluku Utara;Maengket=Sulawesi Utara=3;Pakarena=Sulawesi Selatan=2;Yapong=DKI Jakarta=2;Lariangi=Sulawesi Tenggara=3;Sekapur Sirih=Jambi=3!Riau,Kepulauan Riau;Sajojo=Papua=2;Kancet Papatai=Kalimantan Timur=3;Gandrung Banyuwangi=Jawa Timur=1'],
    ['Alat musik # berasal dari …', 'Angklung=Jawa Barat=1;Sasando=Nusa Tenggara Timur=1;Kolintang=Sulawesi Utara=2;Tifa=Papua=1!Maluku,Maluku Utara;Saluang=Sumatera Barat=2;Gambang Kromong=DKI Jakarta=2;Panting=Kalimantan Selatan=3;Gordang Sambilan=Sumatera Utara=3;Rapai=Aceh=3;Ceng-Ceng=Bali=2'],
    ['Makanan khas # berasal dari …', 'Rendang=Sumatera Barat=1;Pempek=Sumatera Selatan=1;Gudeg=DI Yogyakarta=1!Jawa Tengah;Rawon=Jawa Timur=1;Papeda=Papua=1!Maluku,Maluku Utara;Konro=Sulawesi Selatan=2;Ayam Betutu=Bali=1;Ayam Taliwang=Nusa Tenggara Barat=2;Kerak Telor=DKI Jakarta=1;Bika Ambon=Sumatera Utara=2;Tinutuan=Sulawesi Utara=2;Kaledo=Sulawesi Tengah=3;Binte Biluhuta=Gorontalo=3;Seruit=Lampung=3;Sei Sapi=Nusa Tenggara Timur=2;Pendap=Bengkulu=3;Rujak Cingur=Jawa Timur=2;Karedok=Jawa Barat=2;Arsik=Sumatera Utara=2;Rabeg=Banten=3;Sate Lilit=Bali=1;Lempah Kuning=Kepulauan Bangka Belitung=3']
  ];
  const provinces = [...new Set(PROV.flatMap(([, r]) => r.split(';').map(s => s.split('!')[0].split('=')[1])))];
  for (const [t, r] of PROV) { const from = BANK.length; table('Indonesia', t, r); for (const q of BANK.slice(from)) { const no = (r.split(';').find(s => t.replace('#', s.split('=')[0]) === q.q).split('!')[1] || '').split(','); q.pool = provinces.filter(x => x !== q.a && !no.includes(x)); } }
  table('Indonesia', 'Bandara # melayani kota …', 'Ngurah Rai=Denpasar=1;Juanda=Surabaya=1;Kualanamu=Medan=1;Sultan Hasanuddin=Makassar=1;Minangkabau=Padang=1;Sultan Mahmud Badaruddin II=Palembang=2;Husein Sastranegara=Bandung=2;Ahmad Yani=Semarang=2;Adi Soemarmo=Surakarta=2;Hang Nadim=Batam=2;Sam Ratulangi=Manado=2;Sentani=Jayapura=2;Pattimura=Ambon=1;Supadio=Pontianak=3;Syamsudin Noor=Banjarmasin=3;Sultan Aji Muhammad Sulaiman Sepinggan=Balikpapan=2;El Tari=Kupang=3;Sultan Syarif Kasim II=Pekanbaru=2;Sultan Iskandar Muda=Banda Aceh=2;Radin Inten II=Bandar Lampung=3;Haluoleo=Kendari=3;Tjilik Riwut=Palangka Raya=3;Fatmawati Soekarno=Bengkulu=3;Mutiara SIS Al-Jufrie=Palu=3;Juwata=Tarakan=3');
  table('Indonesia', '# berada di provinsi …', 'Danau Toba=Sumatera Utara=1;Danau Maninjau=Sumatera Barat=2;Danau Ranau=Sumatera Selatan=3!Lampung;Danau Poso=Sulawesi Tengah=2;Danau Towuti=Sulawesi Selatan=3;Danau Batur=Bali=1;Danau Kelimutu=Nusa Tenggara Timur=1;Danau Sentani=Papua=2;Danau Tondano=Sulawesi Utara=2;Danau Sembuluh=Kalimantan Tengah=3;Gunung Rinjani=Nusa Tenggara Barat=1;Gunung Agung=Bali=1;Gunung Leuser=Aceh=3!Sumatera Utara;Gunung Tangkuban Parahu=Jawa Barat=1;Gunung Bromo=Jawa Timur=1;Gunung Dempo=Sumatera Selatan=3!Bengkulu;Gunung Lokon=Sulawesi Utara=3;Gunung Gamalama=Maluku Utara=3;Taman Nasional Way Kambas=Lampung=2;Taman Nasional Ujung Kulon=Banten=1;Taman Nasional Komodo=Nusa Tenggara Timur=1;Taman Nasional Bunaken=Sulawesi Utara=2;Taman Nasional Wakatobi=Sulawesi Tenggara=2;Taman Nasional Tanjung Puting=Kalimantan Tengah=3;Taman Nasional Baluran=Jawa Timur=2;Candi Borobudur=Jawa Tengah=1;Candi Muaro Jambi=Jambi=1;Candi Muara Takus=Riau=3;Candi Penataran=Jawa Timur=3;Pantai Senggigi=Nusa Tenggara Barat=2;Pantai Parai Tenggiri=Kepulauan Bangka Belitung=3;Ngarai Sianok=Sumatera Barat=2;Pasar Terapung Lok Baintan=Kalimantan Selatan=2;Jam Gadang=Sumatera Barat=1');
  table('Indonesia', 'Pahlawan nasional # berasal dari …', 'Cut Nyak Dhien=Aceh=1;Teuku Umar=Aceh=1;Pattimura=Maluku=1;Tuanku Imam Bonjol=Sumatera Barat=1;Sisingamangaraja XII=Sumatera Utara=1;Sultan Hasanuddin=Sulawesi Selatan=1;I Gusti Ngurah Rai=Bali=1;Pangeran Antasari=Kalimantan Selatan=2;Dewi Sartika=Jawa Barat=2;Bung Tomo=Jawa Timur=2;Sam Ratulangi=Sulawesi Utara=2;Frans Kaisiepo=Papua=2;Radin Inten II=Lampung=3;Sultan Ageng Tirtayasa=Banten=2;Fatmawati=Bengkulu=3;Ki Hajar Dewantara=DI Yogyakarta=2;Sultan Thaha Syaifuddin=Jambi=3;Izaak Huru Doko=Nusa Tenggara Timur=3;Nani Wartabone=Gorontalo=3;Tjilik Riwut=Kalimantan Tengah=3');
  hand('Indonesia', `
1|Semboyan negara Indonesia adalah …|Bhinneka Tunggal Ika|Tut Wuri Handayani|Ing Ngarsa Sung Tulada|Jalesveva Jayamahe
1|Lagu kebangsaan Indonesia Raya diciptakan oleh …|W.R. Supratman|Ismail Marzuki|Kusbini|Ibu Sud
2|Lagu Halo, Halo Bandung sering dikaitkan dengan pencipta …|Ismail Marzuki|Ibu Sud|A.T. Mahmud|Kusbini
2|Lagu Bagimu Negeri diciptakan oleh …|Kusbini|W.R. Supratman|Cornel Simanjuntak|Ismail Marzuki
2|Lagu Hari Merdeka diciptakan oleh …|H. Mutahar|W.R. Supratman|Ibu Sud|C. Simanjuntak
1|Sila pertama Pancasila dilambangkan dengan …|Bintang|Rantai|Pohon beringin|Padi dan kapas
1|Sila ketiga Pancasila dilambangkan dengan …|Pohon beringin|Kepala banteng|Rantai|Bintang
1|Sila kelima Pancasila dilambangkan dengan …|Padi dan kapas|Rantai|Kepala banteng|Pohon beringin
2|Jumlah bulu pada masing-masing sayap Garuda Pancasila adalah …|17|8|19|45
2|Jumlah bulu ekor Garuda Pancasila adalah …|8|17|19|45
3|Jumlah bulu leher Garuda Pancasila adalah …|45|17|19|8
1|Gunung tertinggi di Indonesia adalah …|Puncak Jaya|Semeru|Kerinci|Rinjani
2|Gunung tertinggi di Pulau Jawa adalah …|Semeru|Slamet|Merapi|Arjuno
2|Gunung api tertinggi di Indonesia adalah …|Kerinci|Semeru|Rinjani|Slamet
1|Danau terluas di Indonesia adalah Danau …|Toba|Singkarak|Poso|Sentani
2|Danau terdalam di Indonesia adalah Danau …|Matano|Toba|Poso|Batur
2|Sungai terpanjang di Indonesia adalah Sungai …|Kapuas|Mahakam|Barito|Musi
1|Selat yang memisahkan Jawa dan Sumatra adalah Selat …|Sunda|Bali|Karimata|Makassar
2|Selat yang memisahkan Kalimantan dan Sulawesi adalah Selat …|Makassar|Karimata|Sunda|Lombok
2|Selat yang memisahkan Bali dan Lombok adalah Selat …|Lombok|Bali|Alas|Sape
3|Selat yang memisahkan Lombok dan Sumbawa adalah Selat …|Alas|Lombok|Sape|Badung
1|Jembatan Ampera melintasi Sungai …|Musi|Kapuas|Mahakam|Batanghari
1|Jembatan Suramadu menghubungkan Surabaya dengan Pulau …|Madura|Bali|Bawean|Lombok
1|Kota Pahlawan adalah julukan untuk kota …|Surabaya|Bandung|Semarang|Medan
1|Kota Kembang adalah julukan untuk kota …|Bandung|Bogor|Malang|Solo
1|Kota Hujan adalah julukan untuk kota …|Bogor|Bandung|Padang|Pontianak
2|Kota Khatulistiwa adalah julukan untuk kota …|Pontianak|Banjarmasin|Palu|Samarinda
2|Kota Seribu Sungai adalah julukan untuk kota …|Banjarmasin|Pontianak|Palembang|Samarinda
2|Kota Atlas adalah julukan untuk kota …|Semarang|Surakarta|Tegal|Kudus
1|Hewan endemik terkenal di Pulau Komodo adalah …|Komodo|Anoa|Babirusa|Tarsius
2|Anoa adalah hewan endemik dari pulau …|Sulawesi|Kalimantan|Sumatra|Papua
2|Burung maleo adalah satwa endemik dari pulau …|Sulawesi|Papua|Kalimantan|Jawa
2|Bekantan adalah satwa endemik dari pulau …|Kalimantan|Sulawesi|Sumatra|Jawa
2|Garis antara fauna Asiatis dan peralihan di Indonesia disebut garis …|Wallace|Weber|Khatulistiwa|Greenwich
2|Bunga nasional Indonesia yang dijuluki puspa bangsa adalah …|Melati putih|Anggrek bulan|Padma raksasa|Kenanga
3|Bunga yang dijuluki puspa pesona Indonesia adalah …|Anggrek bulan|Melati putih|Padma raksasa|Cempaka
1|Batik diakui UNESCO sebagai warisan budaya takbenda pada tahun …|2009|2003|2015|1999
1|Hari Batik Nasional diperingati setiap tanggal …|2 Oktober|21 April|28 Oktober|1 Juni
1|Hari Kartini diperingati setiap tanggal …|21 April|2 Mei|20 Mei|22 Desember
1|Hari Pendidikan Nasional diperingati setiap tanggal …|2 Mei|1 Mei|20 Mei|5 Oktober
1|Hari Pahlawan diperingati setiap tanggal …|10 November|1 Oktober|28 Oktober|17 Agustus
1|Hari Ibu di Indonesia diperingati setiap tanggal …|22 Desember|21 April|12 November|1 Desember
2|Hari Kebangkitan Nasional diperingati setiap tanggal …|20 Mei|2 Mei|1 Juni|28 Oktober
2|Hari Kesaktian Pancasila diperingati setiap tanggal …|1 Oktober|1 Juni|18 Agustus|5 Oktober
1|Pulau Dewata adalah julukan untuk pulau …|Bali|Lombok|Sumba|Flores
2|Bumi Lancang Kuning adalah julukan untuk provinsi …|Riau|Jambi|Aceh|Lampung
1|Pulau terluas yang seluruhnya milik Indonesia adalah …|Sumatra|Jawa|Kalimantan|Papua
2|Titik paling barat Indonesia berada di Pulau …|Benggala|Rote|Miangas|Natuna
3|Pulau paling selatan di Indonesia adalah Pulau …|Pamana (Ndana)|Miangas|Weh|Enggano
3|Pulau terluar Indonesia di utara Sulawesi yang dekat dengan Filipina adalah Pulau …|Miangas|Rote|Sebatik|Enggano
2|Pulau Sebatik terbagi antara Indonesia dan negara …|Malaysia|Filipina|Brunei|Singapura
2|Kabupaten penghasil timah yang terkenal berada di Pulau …|Bangka|Bali|Sumba|Buru
2|Kawah Ijen terkenal dengan fenomena api berwarna …|Biru|Hijau|Ungu|Putih
1|Kain ulos berasal dari suku …|Batak|Bugis|Dayak|Asmat
2|Suku yang terkenal dengan perahu pinisi adalah suku …|Bugis|Dayak|Baduy|Sasak
2|Suku Sasak adalah penduduk asli pulau …|Lombok|Sumba|Flores|Buton
2|Suku Baduy tinggal di provinsi …|Banten|Jawa Tengah|Lampung|Jawa Timur
2|Suku Tengger tinggal di sekitar gunung …|Bromo|Merapi|Rinjani|Kerinci`);

  /* ---------- Sejarah ---------- */
  years('Sejarah', `
1|Tahun berapa Indonesia memproklamasikan kemerdekaan?|1945
1|Tahun berapa Sumpah Pemuda diikrarkan?|1928
2|Tahun berapa Konferensi Asia Afrika di Bandung berlangsung?|1955
2|Tahun berapa organisasi Budi Utomo berdiri?|1908
2|Tahun berapa Perang Diponegoro dimulai?|1825
3|Tahun berapa Perang Diponegoro berakhir?|1830
2|Tahun berapa VOC didirikan?|1602
3|Tahun berapa VOC dibubarkan?|1799
2|Tahun berapa Dekret Presiden 5 Juli dikeluarkan?|1959
2|Tahun berapa Belanda mengakui kedaulatan Indonesia?|1949
2|Tahun berapa pemilu pertama di Indonesia digelar?|1955
2|Tahun berapa Presiden Soeharto mengundurkan diri?|1998
2|Tahun berapa ASEAN didirikan?|1967
2|Tahun berapa Gunung Krakatau meletus dahsyat hingga memicu tsunami besar?|1883
3|Tahun berapa Gunung Tambora meletus dahsyat?|1815
1|Tahun berapa tsunami besar melanda Aceh?|2004
2|Tahun berapa Timor Leste resmi berdaulat?|2002
2|Tahun berapa Perang Dunia I dimulai?|1914
2|Tahun berapa Perang Dunia I berakhir?|1918
2|Tahun berapa Perang Dunia II dimulai di Eropa?|1939
1|Tahun berapa Perang Dunia II berakhir?|1945
1|Tahun berapa manusia pertama mendarat di Bulan?|1969
2|Tahun berapa Tembok Berlin mulai dibuka dan runtuh?|1989
2|Tahun berapa Uni Soviet bubar?|1991
2|Tahun berapa Revolusi Prancis dimulai?|1789
2|Tahun berapa Amerika Serikat menyatakan kemerdekaan?|1776
2|Tahun berapa kapal Titanic tenggelam?|1912
2|Tahun berapa Perserikatan Bangsa-Bangsa berdiri?|1945
3|Tahun berapa Konstantinopel jatuh ke tangan Kesultanan Utsmaniyah?|1453
2|Tahun berapa Columbus pertama kali mencapai Amerika?|1492
3|Tahun berapa Magna Carta disahkan?|1215
2|Tahun berapa Malaka jatuh ke tangan Portugis?|1511
2|Tahun berapa Nelson Mandela menjadi presiden Afrika Selatan?|1994
2|Tahun berapa kecelakaan nuklir Chernobyl terjadi?|1986
2|Tahun berapa Malaya merdeka dari Inggris?|1957
2|Tahun berapa Singapura menjadi negara merdeka?|1965
2|Tahun berapa India merdeka dari Inggris?|1947
3|Tahun berapa Filipina merdeka dari Amerika Serikat?|1946
2|Tahun berapa Hong Kong dikembalikan kepada Tiongkok?|1997
2|Tahun berapa Republik Rakyat Tiongkok didirikan?|1949
2|Tahun berapa Yuri Gagarin terbang ke luar angkasa?|1961
3|Tahun berapa satelit Sputnik 1 diluncurkan?|1957
3|Tahun berapa Perang Korea dimulai?|1950
2|Tahun berapa Perang Vietnam berakhir dengan jatuhnya Saigon?|1975
3|Tahun berapa Terusan Suez dibuka?|1869
3|Tahun berapa Terusan Panama dibuka?|1914
2|Tahun berapa serangan ke Pearl Harbor terjadi?|1941
2|Tahun berapa John F. Kennedy tertembak di Dallas?|1963`);
  hand('Sejarah', `
1|Presiden pertama Indonesia adalah …|Soekarno|Soeharto|B.J. Habibie|Mohammad Hatta
1|Wakil presiden pertama Indonesia adalah …|Mohammad Hatta|Adam Malik|Sutan Sjahrir|Soekarno
1|Presiden ketiga Indonesia adalah …|B.J. Habibie|Abdurrahman Wahid|Megawati Soekarnoputri|Soeharto
2|Presiden keempat Indonesia adalah …|Abdurrahman Wahid|B.J. Habibie|Megawati Soekarnoputri|Susilo Bambang Yudhoyono
1|Presiden perempuan pertama Indonesia adalah …|Megawati Soekarnoputri|Fatmawati|Puan Maharani|Kartini
2|Perdana menteri pertama Indonesia adalah …|Sutan Sjahrir|Mohammad Hatta|Amir Sjarifuddin|Ali Sastroamidjojo
1|Teks proklamasi kemerdekaan Indonesia diketik oleh …|Sayuti Melik|Soekarno|Ahmad Soebardjo|Sukarni
2|Bendera pusaka Merah Putih dijahit oleh …|Fatmawati|Dewi Sartika|Kartini|S.K. Trimurti
2|Peristiwa Soekarno dan Hatta dibawa golongan muda sebelum proklamasi terjadi di …|Rengasdengklok|Karawang Timur|Cirebon|Linggarjati
2|Naskah proklamasi dirumuskan di rumah Laksamana …|Maeda|Yamamoto|Terauchi|Nagano
2|Kerajaan Hindu tertua di Indonesia adalah …|Kutai|Tarumanagara|Majapahit|Singasari
2|Kerajaan maritim yang berpusat di Palembang adalah …|Sriwijaya|Majapahit|Mataram|Pajajaran
1|Mahapatih Majapahit yang mengucapkan Sumpah Palapa adalah …|Gajah Mada|Hayam Wuruk|Raden Wijaya|Ken Arok
2|Raja Majapahit pada masa puncak kejayaannya adalah …|Hayam Wuruk|Raden Wijaya|Jayanegara|Kertanegara
2|Pendiri Kerajaan Majapahit adalah …|Raden Wijaya|Ken Arok|Hayam Wuruk|Gajah Mada
2|Pendiri Kerajaan Singasari adalah …|Ken Arok|Raden Wijaya|Kertajaya|Airlangga
2|Kerajaan Islam pertama di Pulau Jawa adalah …|Demak|Pajang|Banten|Mataram Islam
2|Kesultanan Islam awal yang terkenal di Aceh Utara adalah …|Samudra Pasai|Demak|Ternate|Gowa
3|Raja Mataram Islam yang menyerang Batavia pada 1628 dan 1629 adalah …|Sultan Agung|Panembahan Senopati|Amangkurat I|Pakubuwono I
2|Candi Borobudur dibangun pada masa wangsa …|Syailendra|Isyana|Rajasa|Sanjaya
1|Candi Prambanan adalah candi bercorak agama …|Hindu|Buddha|Islam|Konghucu
3|Kitab Negarakertagama ditulis oleh …|Mpu Prapanca|Mpu Tantular|Mpu Sedah|Mpu Kanwa
3|Kitab Sutasoma ditulis oleh …|Mpu Tantular|Mpu Prapanca|Mpu Panuluh|Mpu Kanwa
2|Sistem tanam paksa di Hindia Belanda dicetuskan oleh …|Van den Bosch|Daendels|Raffles|J.P. Coen
2|Jalan Raya Pos dari Anyer ke Panarukan dibangun pada masa …|Daendels|Raffles|Van den Bosch|J.P. Coen
3|Buku Max Havelaar ditulis dengan nama pena …|Multatuli|Snouck Hurgronje|Van Deventer|Chairil Anwar
2|Pertempuran 10 November 1945 terjadi di kota …|Surabaya|Semarang|Bandung|Ambarawa
2|Peristiwa Bandung Lautan Api terjadi pada tahun …|1946|1945|1948|1949
2|Panglima besar pertama TNI adalah …|Soedirman|A.H. Nasution|Oerip Soemohardjo|Gatot Soebroto
1|Kaisar Prancis yang kalah di Waterloo adalah …|Napoleon Bonaparte|Louis XVI|Charles de Gaulle|Louis XIV
2|Pendiri Kekaisaran Mongol adalah …|Genghis Khan|Kublai Khan|Timur Lenk|Attila
2|Kaisar pertama Romawi adalah …|Augustus|Julius Caesar|Nero|Konstantinus
2|Presiden pertama Amerika Serikat adalah …|George Washington|Abraham Lincoln|Thomas Jefferson|John Adams
2|Presiden Amerika Serikat yang menghapus perbudakan pada masa Perang Saudara adalah …|Abraham Lincoln|George Washington|Theodore Roosevelt|Andrew Jackson
1|Tokoh kemerdekaan India yang terkenal dengan perlawanan tanpa kekerasan adalah …|Mahatma Gandhi|Jawaharlal Nehru|Indira Gandhi|Subhas Chandra Bose
2|Orang pertama yang menginjakkan kaki di Bulan adalah …|Neil Armstrong|Buzz Aldrin|Yuri Gagarin|Michael Collins
3|Orang ketiga dalam misi Apollo 11 yang tetap mengorbit Bulan adalah …|Michael Collins|Buzz Aldrin|John Glenn|Alan Shepard
2|Kota Jepang pertama yang dijatuhi bom atom adalah …|Hiroshima|Nagasaki|Tokyo|Osaka
2|Kota Romawi yang terkubur letusan Gunung Vesuvius adalah …|Pompeii|Napoli|Kartago|Sparta
3|Penjelajah yang ekspedisinya pertama kali mengelilingi dunia adalah …|Ferdinand Magellan|Vasco da Gama|James Cook|Marco Polo
3|Pelaut Portugis yang mencapai India lewat Tanjung Harapan adalah …|Vasco da Gama|Bartolomeu Dias|Ferdinand Magellan|Alfonso de Albuquerque
2|Peradaban Mesopotamia tumbuh di antara Sungai Eufrat dan Sungai …|Tigris|Nil|Indus|Yordan
2|Huruf kuno bergambar milik bangsa Mesir disebut …|Hieroglif|Pallawa|Paku|Kanji
2|Tulisan paku berasal dari peradaban …|Sumeria|Maya|Mesir|Yunani`);

  /* ---------- Sains ---------- */
  table('Sains', 'Lambang kimia untuk unsur # adalah …', 'Hidrogen=H=1;Helium=He=1;Karbon=C=1;Nitrogen=N=1;Oksigen=O=1;Natrium=Na=1;Magnesium=Mg=1;Aluminium=Al=1;Silikon=Si=2;Fosfor=P=2;Belerang=S=2;Klorin=Cl=1;Kalium=K=2;Kalsium=Ca=1;Besi=Fe=1;Tembaga=Cu=2;Seng=Zn=2;Perak=Ag=2;Emas=Au=1;Raksa=Hg=2;Timbal=Pb=2;Timah=Sn=3;Iodin=I=2;Neon=Ne=1;Argon=Ar=2;Litium=Li=1;Berilium=Be=2;Boron=B=2;Fluorin=F=2;Titanium=Ti=2;Kromium=Cr=2;Mangan=Mn=2;Kobalt=Co=2;Nikel=Ni=2;Arsen=As=3;Bromin=Br=2;Kripton=Kr=3;Platina=Pt=2;Tungsten (wolfram)=W=3;Uranium=U=2;Radium=Ra=3;Antimon=Sb=3;Barium=Ba=3;Xenon=Xe=3;Bismut=Bi=3;Plutonium=Pu=3;Selenium=Se=3;Stronsium=Sr=3');
  table('Sains', 'Ilmu yang mempelajari # disebut …', 'serangga=Entomologi=2;gempa bumi=Seismologi=1;tumbuhan=Botani=1;hewan=Zoologi=1;burung=Ornitologi=3;ikan=Iktiologi=3;jamur=Mikologi=3;virus=Virologi=1;bakteri=Bakteriologi=1;benda langit=Astronomi=1;cuaca dan atmosfer=Meteorologi=2;gunung api=Vulkanologi=1;fosil dan makhluk purba=Paleontologi=2;jaringan tubuh=Histologi=3;sel=Sitologi=3;pewarisan sifat=Genetika=1;reptil dan amfibi=Herpetologi=3;jantung=Kardiologi=2;kulit dan penyakitnya=Dermatologi=2;saraf=Neurologi=2;darah=Hematologi=3;ginjal=Nefrologi=3;tulang=Osteologi=3;kanker=Onkologi=3;bahasa=Linguistik=1;asal-usul kata=Etimologi=2;pembuatan peta=Kartografi=2;penduduk dan perubahannya=Demografi=2;mata uang=Numismatika=3;perbintangan dan ramalan zodiak=Astrologi=2!Astronomi;masyarakat=Sosiologi=1;peninggalan sejarah lewat penggalian=Arkeologi=1!Paleontologi;lautan=Oseanografi=2;tanah=Pedologi=3');
  table('Sains', 'Alat untuk mengukur # adalah …', 'suhu=Termometer=1;tekanan udara=Barometer=1;kecepatan angin=Anemometer=2;kelembapan udara=Higrometer=2;getaran gempa=Seismograf=1;kuat arus listrik=Amperemeter=1;tegangan listrik=Voltmeter=1;hambatan listrik=Ohmmeter=2;tekanan darah=Sfigmomanometer (tensimeter)=2;jarak tempuh kendaraan=Odometer=2;laju kendaraan=Spidometer=1;massa jenis cairan=Hidrometer=3;gaya=Dinamometer (neraca pegas)=2;ketinggian tempat=Altimeter=2;intensitas cahaya=Luksmeter=3;curah hujan=Ombrometer=3;kedalaman laut dengan gelombang suara=Fathometer=3;tebal benda sangat tipis=Mikrometer sekrup=2;kadar gula=Sakarimeter=3');
  table('Sains', 'Satuan SI untuk # adalah …', 'gaya=Newton=1;energi=Joule=1;daya=Watt=1;tekanan=Pascal=1;kuat arus listrik=Ampere=1;tegangan listrik=Volt=1;hambatan listrik=Ohm=1;frekuensi=Hertz=1;muatan listrik=Coulomb=2;kapasitansi=Farad=3;suhu termodinamika=Kelvin=1;intensitas cahaya=Candela=2;jumlah zat=Mol=2;fluks magnetik=Weber=3;kerapatan fluks magnetik=Tesla=3;induktansi=Henry=3;aktivitas radioaktif=Becquerel=3');
  hand('Sains', `
1|Planet terbesar di tata surya adalah …|Jupiter|Saturnus|Neptunus|Uranus
1|Planet terdekat dengan Matahari adalah …|Merkurius|Venus|Mars|Bumi
2|Planet terpanas di tata surya adalah …|Venus|Merkurius|Mars|Jupiter
1|Planet yang dijuluki Planet Merah adalah …|Mars|Venus|Merkurius|Jupiter
2|Planet yang berotasi hampir rebah pada sisinya adalah …|Uranus|Neptunus|Saturnus|Mars
2|Satelit alami terbesar di tata surya adalah …|Ganymede|Titan|Io|Bulan
3|Titan adalah satelit alami milik planet …|Saturnus|Jupiter|Uranus|Neptunus
2|Triton adalah satelit alami milik planet …|Neptunus|Uranus|Saturnus|Mars
2|Phobos dan Deimos adalah satelit alami planet …|Mars|Jupiter|Uranus|Saturnus
1|Benda langit yang menjadi pusat tata surya adalah …|Matahari|Bumi|Bulan|Bintang Utara
2|Galaksi tempat Bumi berada bernama …|Bima Sakti|Andromeda|Triangulum|Sombrero
2|Gas yang paling banyak terdapat di atmosfer Bumi adalah …|Nitrogen|Oksigen|Karbon dioksida|Argon
1|Gas yang dihirup manusia untuk bernapas adalah …|Oksigen|Nitrogen|Karbon dioksida|Helium
1|Rumus kimia air adalah …|H2O|CO2|O2|NaCl
1|Rumus kimia garam dapur adalah …|NaCl|KCl|H2O|CaCO3
2|Rumus kimia asam sulfat adalah …|H2SO4|HCl|HNO3|H2CO3
2|Rumus kimia metana adalah …|CH4|CO2|C2H6|NH3
2|Rumus kimia amonia adalah …|NH3|NO2|CH4|N2O
3|Rumus kimia glukosa adalah …|C6H12O6|C12H22O11|CH3COOH|C2H5OH
1|Proses tumbuhan membuat makanan dengan bantuan cahaya disebut …|Fotosintesis|Respirasi|Transpirasi|Fermentasi
1|Zat hijau daun disebut …|Klorofil|Karoten|Hemoglobin|Antosianin
1|Organ yang memompa darah adalah …|Jantung|Paru-paru|Hati|Ginjal
1|Organ yang menyaring darah dan menghasilkan urine adalah …|Ginjal|Hati|Limpa|Pankreas
2|Organ dalam tubuh manusia yang menghasilkan insulin adalah …|Pankreas|Hati|Ginjal|Lambung
2|Organ terbesar pada tubuh manusia adalah …|Kulit|Hati|Paru-paru|Usus halus
2|Tulang terpanjang pada tubuh manusia adalah tulang …|Paha|Betis|Lengan atas|Kering
3|Tulang terkecil pada tubuh manusia adalah tulang …|Sanggurdi|Martil|Landasan|Hidung
2|Jumlah tulang pada orang dewasa umumnya adalah …|206|186|226|306
2|Jumlah kromosom pada sel tubuh manusia adalah …|46|23|48|44
2|Sel darah yang membantu pembekuan darah adalah …|Trombosit|Eritrosit|Leukosit|Limfosit
2|Sel darah yang membawa oksigen adalah …|Eritrosit|Leukosit|Trombosit|Monosit
2|Golongan darah yang dikenal sebagai donor universal sel darah merah adalah …|O negatif|AB positif|A positif|B negatif
2|Golongan darah yang dikenal sebagai penerima universal sel darah merah adalah …|AB positif|O negatif|A negatif|B positif
2|Kekurangan vitamin C dapat menyebabkan penyakit …|Sariawan (skorbut)|Rabun senja|Beri-beri|Rakitis
2|Kekurangan vitamin A dapat menyebabkan …|Rabun senja|Skorbut|Beri-beri|Gondok
3|Kekurangan vitamin B1 dapat menyebabkan …|Beri-beri|Skorbut|Rabun senja|Rakitis
2|Kekurangan yodium dapat menyebabkan penyakit …|Gondok|Rakitis|Anemia|Skorbut
2|Vitamin yang dibentuk kulit dengan bantuan sinar matahari adalah vitamin …|D|A|C|K
3|Vitamin yang berperan dalam pembekuan darah adalah vitamin …|K|C|E|B12
1|Hewan yang mengalami metamorfosis sempurna adalah …|Kupu-kupu|Belalang|Kecoak|Jangkrik
1|Mamalia terbesar di dunia adalah …|Paus biru|Gajah Afrika|Paus sperma|Hiu paus
1|Hewan darat tercepat di dunia adalah …|Citah|Singa|Kuda|Antelop
2|Burung terbesar di dunia adalah …|Burung unta|Kasuari|Emu|Kondor
2|Mamalia yang bisa terbang aktif adalah …|Kelelawar|Tupai terbang|Kubung|Platipus
2|Mamalia yang bertelur adalah …|Platipus|Koala|Kelelawar|Lumba-lumba
2|Jumlah jantung yang dimiliki gurita adalah …|3|1|2|4
1|Jumlah kaki laba-laba adalah …|8|6|10|12
1|Jumlah kaki serangga adalah …|6|8|4|10
2|Hewan yang bernapas dengan trakea adalah …|Belalang|Katak|Ikan|Cacing tanah
2|Hewan yang bernapas dengan kulitnya adalah …|Cacing tanah|Belalang|Paus|Kadal
1|Hewan pemakan tumbuhan disebut …|Herbivor|Karnivor|Omnivor|Insektivor
1|Hewan pemakan daging disebut …|Karnivor|Herbivor|Omnivor|Detritivor
2|Hubungan yang menguntungkan kedua makhluk hidup disebut simbiosis …|Mutualisme|Parasitisme|Komensalisme|Amensalisme
2|Hubungan yang menguntungkan satu pihak tanpa merugikan pihak lain disebut simbiosis …|Komensalisme|Mutualisme|Parasitisme|Amensalisme
1|Air membeku pada suhu … derajat Celsius pada tekanan normal.|0|10|-10|4
1|Air mendidih pada suhu … derajat Celsius pada tekanan normal.|100|90|120|80
1|Perubahan wujud dari cair menjadi gas disebut …|Menguap|Mengembun|Menyublim|Membeku
1|Perubahan wujud dari gas menjadi cair disebut …|Mengembun|Menguap|Mencair|Menyublim
2|Perubahan wujud langsung dari padat menjadi gas disebut …|Menyublim|Mengembun|Mencair|Mengkristal
2|Kecepatan cahaya di ruang hampa sekitar … km per detik.|300.000|150.000|30.000|3.000.000
2|Hukum kelembaman dikenal sebagai Hukum Newton ke-…|1|2|3|4
2|Hukum aksi-reaksi dikenal sebagai Hukum Newton ke-…|3|1|2|4
3|Suhu nol mutlak kira-kira sama dengan … derajat Celsius.|-273|-373|-100|-459
2|Cermin yang dipakai sebagai kaca spion kendaraan biasanya cermin …|Cembung|Cekung|Datar|Silinder
2|Lensa untuk membantu penderita rabun jauh adalah lensa …|Cekung|Cembung|Silinder|Bifokal
2|Lensa untuk membantu penderita rabun dekat adalah lensa …|Cembung|Cekung|Silinder|Datar
3|Logam yang berwujud cair pada suhu ruang adalah …|Raksa|Timbal|Seng|Timah
2|Unsur paling ringan adalah …|Hidrogen|Helium|Litium|Oksigen
2|Mineral paling keras yang terbentuk alami dan umum dikenal adalah …|Intan|Kuarsa|Topas|Korundum
2|Batuan yang terbentuk dari pembekuan magma disebut batuan …|Beku|Sedimen|Metamorf|Kapur
2|Marmer termasuk jenis batuan …|Metamorf|Beku|Sedimen|Vulkanik
2|Lapisan atmosfer tempat terjadinya cuaca adalah …|Troposfer|Stratosfer|Mesosfer|Termosfer
2|Lapisan ozon terutama berada di lapisan atmosfer …|Stratosfer|Troposfer|Mesosfer|Eksosfer
3|Bagian sel yang dikenal sebagai penghasil energi adalah …|Mitokondria|Ribosom|Lisosom|Badan Golgi
3|Bagian sel yang berperan dalam pembuatan protein adalah …|Ribosom|Mitokondria|Vakuola|Lisosom
2|Skala untuk mengukur tingkat keasaman adalah skala …|pH|Richter|Mohs|Beaufort
2|Skala untuk mengukur kekerasan mineral adalah skala …|Mohs|Richter|pH|Beaufort
3|Skala untuk mengukur kekuatan angin adalah skala …|Beaufort|Mohs|Richter|Scoville
3|Skala untuk mengukur tingkat kepedasan cabai adalah skala …|Scoville|Mohs|Beaufort|Kelvin`);
  table('Sains', 'Siapa tokoh yang dikenal sebagai penemu atau pencetus #?', 'teori relativitas=Albert Einstein=1;hukum gravitasi universal=Isaac Newton=1;teori evolusi lewat seleksi alam=Charles Darwin=1;penisilin=Alexander Fleming=2;vaksin cacar=Edward Jenner=2;sinar-X=Wilhelm Röntgen=2;telepon yang dipatenkan tahun 1876=Alexander Graham Bell=1;pesawat bermesin pertama yang berhasil terbang=Wright bersaudara=1;mesin uap yang disempurnakan pada abad ke-18=James Watt=2;dinamit=Alfred Nobel=2;tabel periodik=Dmitri Mendeleev=2;hukum pewarisan sifat pada kacang ercis=Gregor Mendel=2;huruf Braille=Louis Braille=1;baterai (tumpukan volta)=Alessandro Volta=2;induksi elektromagnetik=Michael Faraday=3;unsur radium dan polonium=Marie dan Pierre Curie=2;model Tata Surya yang berpusat di Matahari pada abad ke-16=Nicolaus Copernicus=2;proses pasteurisasi=Louis Pasteur=2;World Wide Web=Tim Berners-Lee=2;mesin cetak huruf lepas di Eropa=Johannes Gutenberg=2;barometer raksa=Evangelista Torricelli=3;hukum gerak planet=Johannes Kepler=2;bakteri penyebab TBC=Robert Koch=3;elektron=J.J. Thomson=3;neutron=James Chadwick=3;golongan darah ABO=Karl Landsteiner=3;prinsip gaya apung=Archimedes=2;insulin untuk pengobatan diabetes=Frederick Banting=3;kode titik dan garis untuk telegraf=Samuel Morse=1;mesin diesel=Rudolf Diesel=1;hukum hubungan arus, tegangan, dan hambatan listrik=Georg Ohm=3');

  /* ---------- Bahasa ---------- */
  table('Bahasa', 'Apa bahasa Inggris dari kata "#"?', 'kupu-kupu=Butterfly=1;capung=Dragonfly=2;belalang=Grasshopper=2;jangkrik=Cricket=2;kura-kura darat=Tortoise=2;landak=Porcupine=3;tupai=Squirrel=2;musang=Civet=3;ubur-ubur=Jellyfish=1;bintang laut=Starfish=1;gurita=Octopus=1;kepiting=Crab=1;udang karang besar=Lobster=2;burung hantu=Owl=1;burung merak=Peacock=2;angsa=Goose=2;bebek=Duck=1;rusa=Deer=1;unta=Camel=1;badak=Rhinoceros=2;kelelawar=Bat=1;siput=Snail=1;cacing=Worm=1;lebah=Bee=1;semut=Ant=1;ketumbar=Coriander=3;kunyit=Turmeric=3;jahe=Ginger=1;lengkuas=Galangal=3;bawang putih=Garlic=1;terong=Eggplant=2;mentimun=Cucumber=1;kubis=Cabbage=2;bayam=Spinach=2;jagung=Corn=1;semangka=Watermelon=1;nanas=Pineapple=1;kayu manis=Cinnamon=2;cengkih=Clove=3;pala=Nutmeg=3;gergaji=Saw=2;palu=Hammer=1;obeng=Screwdriver=2;tang=Pliers=3;paku=Nail=2;sekop=Shovel=2;tangga lipat=Stepladder=3;gunting=Scissors=1;jembatan=Bridge=1;air terjun=Waterfall=1;pelangi=Rainbow=1;petir=Lightning=2;gempa bumi=Earthquake=1;banjir=Flood=1;kekeringan=Drought=3;tukang ledeng=Plumber=2;tukang kayu=Carpenter=2;pemadam kebakaran=Firefighter=1;akuntan=Accountant=1;hakim=Judge=2;jaksa=Prosecutor=3;penerjemah lisan=Interpreter=3;sendok=Spoon=1;garpu=Fork=1;wajan=Frying pan=2');
  table('Bahasa', 'Kata yang artinya paling dekat dengan "#" adalah …', 'absurd=Mustahil=2;akurat=Teliti=1!Benar,Pasti;ambigu=Bermakna ganda=2;anomali=Penyimpangan=2;asumsi=Anggapan=1;bonafide=Tepercaya=3!Dapat dipercaya,Benar;defisit=Kekurangan=1;elaborasi=Penjabaran rinci=3;fana=Tidak kekal=2;fluktuasi=Naik turun=2;friksi=Gesekan=2;gegabah=Ceroboh=1;holistik=Menyeluruh=2;implisit=Tersirat=2!Terpendam,Rahasia;insentif=Perangsang kerja=2;kapabel=Mampu=2;klandestin=Rahasia=3!Terpendam,Tersirat;kolosal=Sangat besar=2;kontemporer=Masa kini=2!Terbaru;kredibel=Dapat dipercaya=2!Tepercaya,Benar;kulminasi=Puncak=2;laten=Terpendam=3!Rahasia,Tersirat;lugas=Apa adanya=2;mutakhir=Terbaru=1!Masa kini;nisbi=Relatif=3;niscaya=Pasti=2!Benar;otodidak=Belajar sendiri=1;paradoks=Pertentangan=3;pionir=Perintis=1;pragmatis=Praktis=2;rancu=Kacau=2;relevan=Berkaitan=1;resesi=Kelesuan ekonomi=2;sahih=Benar=2!Pasti,Tepercaya,Dapat dipercaya,Teliti;signifikan=Berarti=2;skeptis=Ragu-ragu=1;sporadis=Kadang-kadang=3;stagnan=Terhenti=2;subtil=Halus=3;trivial=Sepele=2;ulet=Gigih=1;universal=Umum=1;urgen=Mendesak=1;verifikasi=Pemeriksaan kebenaran=1;versatil=Serbaguna=3;virtual=Maya=1');
  table('Bahasa', 'Lawan kata dari "#" adalah …', 'abadi=Sementara=1;abstrak=Konkret=1;aktif=Pasif=1;amatir=Profesional=1;boros=Hemat=1;curam=Landai=2;dermawan=Kikir=1!Hemat;ekspor=Impor=1;eksplisit=Implisit=2;fakta=Fiksi=1;gersang=Subur=1;heterogen=Homogen=1;induksi=Deduksi=2;internal=Eksternal=1;jinak=Liar=1;kuno=Modern=1;maksimal=Minimal=1;makro=Mikro=1;maskulin=Feminin=1;mayoritas=Minoritas=1;monoton=Bervariasi=2!Homogen;mudik=Milir=3;optimis=Pesimis=1;orisinal=Tiruan=1;produsen=Konsumen=1;progresif=Regresif=2;sakral=Profan=3;senior=Yunior=1;statis=Dinamis=1;surplus=Defisit=1;tunggal=Jamak=2;vertikal=Horizontal=1;vokal=Konsonan=1;kohesi=Adhesi=2;proteksi=Pembiaran=3;antipati=Simpati=2');
  hand('Bahasa', `
1|Bentuk baku yang benar adalah …|Apotek|Apotik|Apoteik|Apotec
1|Bentuk baku yang benar adalah …|Nasihat|Nasehat|Naseehat|Nasihad
2|Penulisan kata baku yang benar adalah …|Risiko|Resiko|Risikoh|Resico
2|Penulisan kata baku yang tepat adalah …|Praktik|Praktek|Pratik|Pratek
2|Di antara kata berikut, yang baku adalah …|Izin|Ijin|Idzin|Ijzin
2|Di antara kata berikut, yang ditulis baku adalah …|Analisis|Analisa|Analisys|Analysis
2|Kata baku untuk urutan kegiatan adalah …|Jadwal|Jadual|Jadwel|Djadwal
3|Di antara kata berikut, yang baku adalah …|Sekadar|Sekedar|Sekadarr|Skedar
2|Kalimat ajakan disebut kalimat …|Persuasif|Deklaratif|Interogatif|Eksklamatif
1|Kalimat yang berisi pertanyaan disebut kalimat …|Interogatif|Imperatif|Deklaratif|Eksklamatif
1|Kalimat yang berisi perintah disebut kalimat …|Imperatif|Interogatif|Deklaratif|Naratif
2|Majas yang memberi sifat manusia pada benda mati disebut …|Personifikasi|Hiperbola|Metafora|Ironi
1|Majas yang melebih-lebihkan sesuatu disebut …|Hiperbola|Litotes|Ironi|Personifikasi
3|Majas yang merendahkan diri untuk kesopanan disebut …|Litotes|Hiperbola|Sinekdoke|Metonimia
2|Majas sindiran halus dengan mengatakan kebalikannya disebut …|Ironi|Hiperbola|Metafora|Alegori
1|Pantun terdiri atas … baris dalam satu bait.|4|2|6|8
2|Sajak akhir pantun pada umumnya berpola …|a-b-a-b|a-a-b-b|a-b-b-a|a-b-c-d
2|Dua baris pertama pada pantun disebut …|Sampiran|Isi|Larik|Rima
2|Puisi yang terdiri atas 14 baris disebut …|Soneta|Haiku|Gurindam|Pantun
2|Puisi pendek Jepang dengan pola 5-7-5 disebut …|Haiku|Soneta|Tanka|Syair
3|Puisi lama yang satu baitnya dua baris dan berisi nasihat adalah …|Gurindam|Seloka|Talibun|Haiku
1|Peribahasa "besar pasak daripada tiang" berarti …|Pengeluaran lebih besar daripada pendapatan|Rumah yang terlalu tinggi|Orang yang sombong|Bekerja tanpa hasil
1|Peribahasa "air beriak tanda tak dalam" berarti …|Orang yang banyak bicara biasanya kurang ilmunya|Sungai yang berbahaya|Orang yang pendiam|Masalah yang rumit
2|Peribahasa "tong kosong nyaring bunyinya" menggambarkan orang yang …|Bodoh tetapi banyak bicara|Kaya tetapi pelit|Pintar dan rendah hati|Rajin tetapi lupa
2|Peribahasa "sambil menyelam minum air" berarti …|Mengerjakan dua hal sekaligus|Bekerja dengan ceroboh|Mencari keuntungan curang|Belajar berenang
2|Peribahasa "tak ada gading yang tak retak" berarti …|Tidak ada yang sempurna|Gajah pasti mati|Barang mahal mudah rusak|Usaha pasti berhasil
2|Peribahasa "habis manis sepah dibuang" berarti …|Dibuang setelah tidak berguna|Makan sampai habis|Hidup hemat|Menyesal di akhir
2|Ungkapan "tangan kanan" berarti orang …|Kepercayaan|Yang kidal|Yang suka mencuri|Yang dermawan
1|Ungkapan "kambing hitam" berarti orang yang …|Disalahkan|Dipuja|Penakut|Beruntung
1|Ungkapan "buah tangan" berarti …|Oleh-oleh|Hasil kerja keras|Buah segar|Jari tangan
2|Ungkapan "naik daun" berarti …|Sedang populer|Sedang marah|Sedang sakit|Naik jabatan
2|"Arigatou" adalah ucapan terima kasih dalam bahasa …|Jepang|Korea|Mandarin|Thailand
2|"Gracias" adalah ucapan terima kasih dalam bahasa …|Spanyol|Italia|Portugis|Prancis
2|"Danke" adalah ucapan terima kasih dalam bahasa …|Jerman|Belanda|Swedia|Rusia
2|"Merci" adalah ucapan terima kasih dalam bahasa …|Prancis|Italia|Spanyol|Yunani
2|"Kamsahamnida" adalah ucapan terima kasih dalam bahasa …|Korea|Jepang|Vietnam|Mandarin
2|"Spasibo" adalah ucapan terima kasih dalam bahasa …|Rusia|Polandia|Jerman|Turki
3|"Obrigado" adalah ucapan terima kasih dalam bahasa …|Portugis|Spanyol|Italia|Rumania
2|"Hola" adalah sapaan dalam bahasa …|Spanyol|Prancis|Jerman|Rusia
3|"Matur nuwun" adalah ucapan terima kasih dalam bahasa …|Jawa|Sunda|Bali|Madura
2|"Hatur nuhun" adalah ucapan terima kasih dalam bahasa …|Sunda|Jawa|Batak|Minang
3|"Matur suksma" adalah ucapan terima kasih dalam bahasa …|Bali|Sasak|Jawa|Bugis
2|"Horas" adalah salam khas suku …|Batak|Minang|Dayak|Bugis`);

  /* ---------- Seni & Budaya ---------- */
  table('Seni & Budaya', 'Siapa penulis karya "#"?', 'Laskar Pelangi=Andrea Hirata=1;Bumi Manusia=Pramoedya Ananta Toer=1;Siti Nurbaya=Marah Rusli=2;Salah Asuhan=Abdoel Moeis=3;Tenggelamnya Kapal Van der Wijck=Hamka=2;Layar Terkembang=Sutan Takdir Alisjahbana=2;Belenggu=Armijn Pane=3;Ronggeng Dukuh Paruk=Ahmad Tohari=2;Negeri 5 Menara=Ahmad Fuadi=1;Ayat-Ayat Cinta=Habiburrahman El Shirazy=1;Cantik Itu Luka=Eka Kurniawan=2;Supernova=Dee Lestari=2;Saman=Ayu Utami=3;Robohnya Surau Kami=A.A. Navis=3;Atheis=Achdiat K. Mihardja=3;Senja di Jakarta=Mochtar Lubis=3;Romeo dan Juliet=William Shakespeare=1;Harry Potter=J.K. Rowling=1;The Lord of the Rings=J.R.R. Tolkien=1;1984=George Orwell=2;Don Quixote=Miguel de Cervantes=2;War and Peace=Leo Tolstoy=2;Pride and Prejudice=Jane Austen=2;The Old Man and the Sea=Ernest Hemingway=2;Oliver Twist=Charles Dickens=2;Les Misérables=Victor Hugo=2;Crime and Punishment=Fyodor Dostoevsky=2;The Alchemist=Paulo Coelho=2;One Hundred Years of Solitude=Gabriel García Márquez=3;Norwegian Wood (novel)=Haruki Murakami=2;The Divine Comedy=Dante Alighieri=3;Twenty Thousand Leagues Under the Seas=Jules Verne=2;Murder on the Orient Express=Agatha Christie=2;Frankenstein=Mary Shelley=3;The Metamorphosis=Franz Kafka=3');
  table('Seni & Budaya', 'Siapa seniman yang membuat karya "#"?', 'Mona Lisa=Leonardo da Vinci=1;The Starry Night=Vincent van Gogh=1;Guernica=Pablo Picasso=2;The Scream=Edvard Munch=2;Girl with a Pearl Earring=Johannes Vermeer=2;The Persistence of Memory=Salvador Dalí=2;Patung David di Firenze=Michelangelo=2;The Birth of Venus=Sandro Botticelli=3;The Night Watch=Rembrandt=3;Water Lilies=Claude Monet=2;The Kiss (1908)=Gustav Klimt=3;Penangkapan Pangeran Diponegoro=Raden Saleh=2;The Great Wave off Kanagawa=Katsushika Hokusai=2;The School of Athens=Raphael=3;The Thinker=Auguste Rodin=2;Campbell\'s Soup Cans=Andy Warhol=2');
  hand('Seni & Budaya', `
1|Alat musik piano dimainkan dengan cara …|Ditekan|Ditiup|Digesek|Dipetik
1|Alat musik biola dimainkan dengan cara …|Digesek|Dipetik|Ditiup|Dipukul
1|Alat musik suling dimainkan dengan cara …|Ditiup|Dipetik|Dipukul|Digesek
1|Jumlah senar pada gitar standar adalah …|6|4|5|8
2|Jumlah senar pada biola adalah …|4|6|5|3
2|Jumlah tuts pada piano standar adalah …|88|76|61|96
2|Komponis Simfoni No. 9 yang kehilangan pendengaran adalah …|Ludwig van Beethoven|Wolfgang Amadeus Mozart|Johann Sebastian Bach|Frédéric Chopin
2|Komponis opera The Magic Flute adalah …|Wolfgang Amadeus Mozart|Giuseppe Verdi|Richard Wagner|Ludwig van Beethoven
3|Komponis The Four Seasons adalah …|Antonio Vivaldi|Johann Sebastian Bach|Joseph Haydn|Franz Schubert
3|Komponis balet Swan Lake adalah …|Pyotr Tchaikovsky|Igor Stravinsky|Claude Debussy|Franz Liszt
1|Warna primer cat pada umumnya adalah merah, kuning, dan …|Biru|Hijau|Ungu|Jingga
1|Campuran warna biru dan kuning menghasilkan warna …|Hijau|Ungu|Jingga|Cokelat
1|Campuran warna merah dan kuning menghasilkan warna …|Jingga|Hijau|Ungu|Cokelat
1|Campuran warna merah dan biru menghasilkan warna …|Ungu|Hijau|Jingga|Abu-abu
2|Seni melipat kertas dari Jepang disebut …|Origami|Ikebana|Bonsai|Kirigami
2|Seni merangkai bunga dari Jepang disebut …|Ikebana|Origami|Bonsai|Haiku
2|Seni mengerdilkan pohon di pot disebut …|Bonsai|Ikebana|Origami|Hidroponik
2|Seni menulis indah disebut …|Kaligrafi|Tipografi|Litografi|Fotografi
2|Seni membuat tembikar dari tanah liat disebut …|Keramik|Mozaik|Patung|Ukir
2|Tokoh wayang yang dikenal berotot kawat tulang besi adalah …|Gatotkaca|Arjuna|Bima|Kresna
2|Ayah para punakawan dalam wayang Jawa adalah …|Semar|Gareng|Petruk|Bagong
2|Jumlah saudara Pandawa adalah …|5|4|7|100
2|Jumlah saudara Kurawa adalah …|100|5|50|99
2|Istri Rama dalam kisah Ramayana adalah …|Sinta|Drupadi|Srikandi|Kunti
2|Raja raksasa yang menculik Sinta adalah …|Rahwana|Kumbakarna|Duryudana|Kangsa
2|Kera putih dalam kisah Ramayana bernama …|Hanoman|Subali|Sugriwa|Anggada
1|Kimono adalah pakaian tradisional dari negara …|Jepang|Korea|Tiongkok|Vietnam
2|Hanbok adalah pakaian tradisional dari negara …|Korea|Jepang|Mongolia|Thailand
2|Áo dài adalah pakaian tradisional dari negara …|Vietnam|Kamboja|Laos|Filipina
1|Sari adalah pakaian tradisional perempuan dari negara …|India|Iran|Mesir|Turki
2|Sushi adalah makanan khas dari negara …|Jepang|Korea|Tiongkok|Vietnam
1|Pizza Margherita berasal dari kota …|Napoli|Roma|Milan|Venesia
1|Kimchi adalah makanan khas dari negara …|Korea|Jepang|Tiongkok|Thailand
2|Tom yum adalah makanan khas dari negara …|Thailand|Vietnam|Laos|Malaysia
2|Pho adalah makanan khas dari negara …|Vietnam|Thailand|Kamboja|Filipina
2|Paella adalah makanan khas dari negara …|Spanyol|Italia|Portugal|Meksiko
2|Tacos adalah makanan khas dari negara …|Meksiko|Spanyol|Brasil|Argentina
3|Borscht adalah sup merah berbahan utama …|Bit|Tomat|Wortel|Paprika
2|Hummus dibuat dari bahan utama …|Kacang arab|Kacang hijau|Kentang|Jagung
2|Tahu dibuat dari bahan utama …|Kedelai|Kacang hijau|Beras|Jagung
2|Tarian tango berasal dari kawasan …|Argentina dan Uruguay|Spanyol dan Portugal|Kuba dan Meksiko|Italia dan Yunani
2|Tarian samba identik dengan negara …|Brasil|Argentina|Kuba|Spanyol
2|Flamenco berasal dari negara …|Spanyol|Portugal|Meksiko|Italia`);

  /* ---------- Olahraga ---------- */
  table('Olahraga', 'Negara mana yang menjuarai Piala Dunia FIFA putra tahun #?', '1930=Uruguay=3;1954=Jerman Barat=3!Jerman;1958=Brasil=3;1966=Inggris=2;1978=Argentina=2;1982=Italia=2;1986=Argentina=2;1990=Jerman Barat=3!Jerman;1994=Brasil=2;1998=Prancis=1;2002=Brasil=1;2006=Italia=1;2010=Spanyol=1;2014=Jerman=1!Jerman Barat;2018=Prancis=1;2022=Argentina=1');
  table('Olahraga', 'Kota mana yang menjadi tuan rumah Olimpiade musim panas tahun #?', '1896=Athena=2;1936=Berlin=3;1964=Tokyo=3;1968=Kota Meksiko=3;1972=München=3;1976=Montreal=3;1980=Moskwa=3;1984=Los Angeles=3;1988=Seoul=2;1992=Barcelona=2;1996=Atlanta=2;2000=Sydney=2;2004=Athena=2;2008=Beijing=1;2012=London=1;2016=Rio de Janeiro=1;2024=Paris=1');
  table('Olahraga', 'Istilah "#" dipakai dalam olahraga …', 'smash dan shuttlecock=Bulu tangkis=1;slam dunk=Basket=1!Bola voli;home run=Bisbol=1;hole in one=Golf=1;tendangan penjuru=Sepak bola=1;skakmat=Catur=1;knock out=Tinju=1;ace dan deuce=Tenis=2!Bulu tangkis,Bola voli,Tenis meja;touchdown=American football=2!Rugbi;ippon=Judo=3!Karate;wicket=Kriket=3;spare dan strike pada pin=Boling=2;tosser dan libero=Bola voli=3!Sepak bola;gaya kupu-kupu=Renang=1;peloton=Balap sepeda=3;scrum=Rugbi=3!American football;tolak peluru=Atletik=1;palang bertingkat=Senam artistik=2;jurus tunggal, ganda, dan regu=Pencak silat=2');
  hand('Olahraga', `
1|Jumlah pemain satu tim sepak bola di lapangan adalah …|11|10|9|12
1|Jumlah pemain satu tim basket di lapangan adalah …|5|6|7|4
1|Jumlah pemain satu tim bola voli di lapangan adalah …|6|5|7|8
2|Jumlah pemain satu tim futsal di lapangan adalah …|5|6|7|4
2|Lama pertandingan sepak bola normal adalah …|2 x 45 menit|2 x 40 menit|4 x 15 menit|2 x 30 menit
2|Jumlah kotak pada papan catur adalah …|64|81|49|100
1|Bidak catur yang bergerak berbentuk huruf L adalah …|Kuda|Gajah|Benteng|Menteri
1|Bidak catur yang hanya bergerak diagonal adalah …|Gajah|Kuda|Benteng|Raja
2|Panjang lari maraton adalah sekitar …|42,195 km|40 km|45,5 km|21,097 km
1|Jumlah cincin pada lambang Olimpiade adalah …|5|4|6|7
2|Peraih medali emas Olimpiade pertama Indonesia di tunggal putri bulu tangkis adalah …|Susi Susanti|Mia Audina|Maria Kristin|Yuni Kartika
2|Peraih medali emas tunggal putra bulu tangkis Olimpiade 1992 adalah …|Alan Budikusuma|Ardy Wiranata|Taufik Hidayat|Hariyanto Arbi
2|Peraih medali emas tunggal putra bulu tangkis Olimpiade 2004 adalah …|Taufik Hidayat|Alan Budikusuma|Sony Dwi Kuncoro|Lin Dan
2|Pasangan ganda putri Indonesia peraih emas Olimpiade Tokyo 2020 adalah Greysia Polii dan …|Apriyani Rahayu|Liliyana Natsir|Nitya Krishinda|Siti Fadia
2|Pasangan ganda campuran Indonesia peraih emas Olimpiade 2016 adalah Tontowi Ahmad dan …|Liliyana Natsir|Greysia Polii|Debby Susanto|Vita Marissa
2|Piala beregu putra bulu tangkis disebut Piala …|Thomas|Uber|Sudirman|Davis
2|Piala beregu putri bulu tangkis disebut Piala …|Uber|Thomas|Sudirman|Suhandinata
2|Piala beregu campuran bulu tangkis disebut Piala …|Sudirman|Thomas|Uber|Davis
2|Kejuaraan beregu putra tenis dunia disebut Piala …|Davis|Thomas|Stanley|Ryder
2|Turnamen Grand Slam tenis yang dimainkan di lapangan rumput adalah …|Wimbledon|Roland Garros|Australia Terbuka|AS Terbuka
2|Turnamen Grand Slam tenis yang dimainkan di tanah liat adalah …|Roland Garros|Wimbledon|Australia Terbuka|AS Terbuka
3|Pemegang rekor dunia lari 100 meter putra dengan catatan 9,58 detik adalah …|Usain Bolt|Carl Lewis|Tyson Gay|Yohan Blake
2|Perenang Amerika peraih medali emas Olimpiade terbanyak adalah …|Michael Phelps|Mark Spitz|Ian Thorpe|Ryan Lochte
2|Petinju yang dijuluki The Greatest adalah …|Muhammad Ali|Mike Tyson|Joe Frazier|George Foreman
2|Pebasket yang identik dengan nomor 23 di Chicago Bulls adalah …|Michael Jordan|Kobe Bryant|LeBron James|Magic Johnson
2|Pesepak bola yang dijuluki La Pulga adalah …|Lionel Messi|Diego Maradona|Cristiano Ronaldo|Neymar
2|Pesepak bola Brasil yang memenangi tiga Piala Dunia sebagai pemain adalah …|Pelé|Ronaldo|Romário|Zico
2|Klub sepak bola yang bermarkas di Old Trafford adalah …|Manchester United|Manchester City|Liverpool|Chelsea
2|Klub sepak bola yang bermarkas di Anfield adalah …|Liverpool|Everton|Arsenal|Manchester United
2|Klub sepak bola yang bermarkas di Camp Nou adalah …|Barcelona|Real Madrid|Atlético Madrid|Valencia
2|Klub sepak bola yang bermarkas di Santiago Bernabéu adalah …|Real Madrid|Barcelona|Sevilla|Atlético Madrid
2|Stadion San Siro berada di kota …|Milan|Roma|Turin|Napoli
2|Stadion utama Gelora Bung Karno berada di kota …|Jakarta|Bandung|Surabaya|Palembang
1|Sirkuit Mandalika berada di pulau …|Lombok|Bali|Jawa|Sumba
2|Induk organisasi sepak bola Indonesia adalah …|PSSI|PBSI|PERBASI|PBVSI
2|Induk organisasi bulu tangkis Indonesia adalah …|PBSI|PSSI|PASI|PRSI
2|Induk organisasi atletik Indonesia adalah …|PASI|PBSI|PRSI|PERCASI
3|Induk organisasi catur Indonesia adalah …|PERCASI|PERBASI|PERBAKIN|PASI
2|Indonesia menjadi tuan rumah Asian Games pada tahun 1962 dan …|2018|2006|2010|2014
2|Maskot Asian Games 2018 Bhin Bhin adalah burung …|Cenderawasih|Garuda|Merak|Maleo
2|Kartu yang membuat pemain sepak bola harus keluar lapangan adalah kartu …|Merah|Kuning|Hijau|Biru
2|Olahraga taekwondo berasal dari negara …|Korea|Jepang|Tiongkok|Thailand
2|Olahraga karate modern berasal dari negara …|Jepang|Korea|Tiongkok|Mongolia
2|Olahraga muay thai berasal dari negara …|Thailand|Myanmar|Kamboja|Vietnam
3|Olahraga sumo mengharuskan pegulat bertanding di arena yang disebut …|Dohyo|Tatami|Dojo|Ring`);

  /* ---------- Teknologi ---------- */
  hand('Teknologi', `
1|CPU adalah singkatan dari …|Central Processing Unit|Computer Power Unit|Central Program Utility|Control Processing User
2|RAM adalah singkatan dari …|Random Access Memory|Read Access Memory|Rapid Action Memory|Random Active Module
2|ROM adalah singkatan dari …|Read-Only Memory|Random-Only Memory|Read-Open Module|Run-Only Memory
2|USB adalah singkatan dari …|Universal Serial Bus|United System Board|Universal Signal Box|User Serial Bridge
2|HTML dipakai untuk membuat …|Struktur halaman web|Basis data|Animasi 3D|Sistem operasi
2|URL adalah singkatan dari …|Uniform Resource Locator|Universal Read Link|United Resource Line|User Route Locator
2|Wi-Fi memancarkan data lewat gelombang …|Radio|Suara|Inframerah|Ultraviolet
2|PDF adalah singkatan dari …|Portable Document Format|Public Data File|Printed Document Form|Personal Digital File
2|GPS adalah singkatan dari …|Global Positioning System|General Place Service|Global Phone Signal|Geographic Point Sensor
2|LED adalah singkatan dari …|Light-Emitting Diode|Low Energy Display|Light Electric Device|Liquid Emission Display
1|1 kilobyte dalam hitungan biner sama dengan … byte.|1024|1000|512|2048
1|Bilangan biner hanya memakai angka …|0 dan 1|1 dan 2|0 sampai 7|0 sampai 9
2|Bilangan heksadesimal memakai basis …|16|8|10|2
3|Bilangan biner 1010 sama dengan bilangan desimal …|10|8|12|5
3|Bilangan biner 1111 sama dengan bilangan desimal …|15|16|14|31
3|Bilangan heksadesimal FF sama dengan bilangan desimal …|255|256|225|155
1|Pendiri Microsoft bersama Paul Allen adalah …|Bill Gates|Steve Jobs|Larry Page|Mark Zuckerberg
1|Pendiri Apple bersama Steve Wozniak adalah …|Steve Jobs|Bill Gates|Tim Cook|Elon Musk
1|Pendiri Facebook adalah …|Mark Zuckerberg|Jack Dorsey|Jeff Bezos|Larry Page
1|Pendiri Amazon adalah …|Jeff Bezos|Elon Musk|Bill Gates|Jack Ma
2|Pendiri Google bersama Sergey Brin adalah …|Larry Page|Sundar Pichai|Eric Schmidt|Steve Jobs
2|Pendiri Alibaba adalah …|Jack Ma|Pony Ma|Lei Jun|Robin Li
2|Pencipta kernel Linux adalah …|Linus Torvalds|Dennis Ritchie|Richard Stallman|Bill Gates
3|Pencipta bahasa pemrograman Python adalah …|Guido van Rossum|James Gosling|Brendan Eich|Bjarne Stroustrup
3|Pencipta bahasa pemrograman JavaScript adalah …|Brendan Eich|James Gosling|Guido van Rossum|Rasmus Lerdorf
3|Pencipta bahasa pemrograman C adalah …|Dennis Ritchie|Bjarne Stroustrup|James Gosling|Ken Thompson
2|Tokoh yang dijuluki pemrogram komputer pertama adalah …|Ada Lovelace|Grace Hopper|Alan Turing|Charles Babbage
2|Tokoh yang memecahkan sandi Enigma dan merintis ilmu komputer adalah …|Alan Turing|Charles Babbage|John von Neumann|Claude Shannon
1|Sistem operasi ponsel yang dikembangkan Google adalah …|Android|iOS|Windows|Symbian
1|Tombol pintas untuk menyalin di Windows adalah …|Ctrl + C|Ctrl + V|Ctrl + X|Ctrl + Z
1|Tombol pintas untuk menempel di Windows adalah …|Ctrl + V|Ctrl + C|Ctrl + P|Ctrl + S
1|Tombol pintas untuk membatalkan langkah terakhir di Windows adalah …|Ctrl + Z|Ctrl + Y|Ctrl + X|Ctrl + A
2|Tombol pintas untuk memilih semua di Windows adalah …|Ctrl + A|Ctrl + S|Ctrl + F|Ctrl + P
1|Program lembar kerja buatan Microsoft adalah …|Excel|Word|PowerPoint|Outlook
2|Fungsi Excel untuk menghitung rata-rata adalah …|AVERAGE|SUM|COUNT|MEDIAN
2|Fungsi Excel untuk menjumlahkan adalah …|SUM|COUNT|MAX|ROUND
3|Rumus di Excel selalu diawali dengan tanda …|=|#|@|&
2|Serangan yang memancing korban memberikan kata sandi lewat pesan palsu disebut …|Phishing|Caching|Hosting|Streaming
2|Program jahat yang mengunci data dan meminta tebusan disebut …|Ransomware|Spyware|Adware|Firmware
2|Alat pelindung jaringan dari akses tidak sah disebut …|Firewall|Router|Modem|Switch
2|Layanan menyimpan data di internet disebut penyimpanan …|Awan|Lokal|Sementara|Magnetik
2|Domain internet untuk Indonesia adalah …|.id|.in|.io|.ina
3|Domain internet untuk Jepang adalah …|.jp|.ja|.jn|.jpn
2|Satelit komunikasi pertama Indonesia bernama …|Palapa A1|Telkom-1|Garuda-1|BRIsat
2|Pesawat buatan IPTN rancangan B.J. Habibie yang terbang pada 1995 adalah …|N250 Gatotkaca|CN235|R80|N219
2|Kode dua dimensi yang dipindai kamera ponsel disebut kode …|QR|Morse|ASCII|Biner
2|Standar kode karakter yang memuat hampir semua aksara dunia adalah …|Unicode|ASCII|Morse|Braille
2|Mobil listrik menyimpan energi terutama di …|Baterai|Karburator|Alternator|Radiator
2|Alat yang mengubah energi gerak menjadi listrik adalah …|Generator|Motor listrik|Transformator|Baterai
2|Alat untuk menaikkan atau menurunkan tegangan listrik AC adalah …|Transformator|Generator|Resistor|Dioda
2|Panel surya mengubah energi cahaya menjadi energi …|Listrik|Gerak|Bunyi|Kimia
2|Komponen elektronik yang menghambat arus listrik adalah …|Resistor|Kapasitor|Dioda|Transistor
3|Komponen elektronik yang menyimpan muatan listrik adalah …|Kapasitor|Resistor|Dioda|Induktor`);

  /* ---------- Umum ---------- */
  hand('Umum', `
1|Jumlah hari dalam satu tahun kabisat adalah …|366|365|364|367
1|Jumlah hari pada bulan Februari di tahun kabisat adalah …|29|28|30|31
1|Jumlah menit dalam satu hari adalah …|1.440|1.240|2.400|1.360
2|Jumlah detik dalam satu jam adalah …|3.600|600|6.000|2.400
1|Satu windu sama dengan … tahun.|8|5|10|12
1|Satu dasawarsa sama dengan … tahun.|10|8|12|100
1|Satu lustrum sama dengan … tahun.|5|8|10|25
1|Satu abad sama dengan … tahun.|100|10|1.000|50
1|Satu lusin sama dengan … buah.|12|10|20|144
2|Satu gros sama dengan … buah.|144|120|100|200
2|Satu kodi sama dengan … lembar.|20|12|10|24
2|Satu rim kertas sama dengan … lembar.|500|100|1.000|250
1|Satu kuintal sama dengan … kilogram.|100|10|1.000|50
1|Satu ton sama dengan … kilogram.|1.000|100|10.000|500
2|Satu hektare sama dengan … meter persegi.|10.000|1.000|100|100.000
2|Satu mil darat kira-kira sama dengan … kilometer.|1,6|1,2|2,0|0,9
2|Satu inci sama dengan … sentimeter.|2,54|2,24|3,04|1,54
2|Angka Romawi untuk 50 adalah …|L|C|D|X
2|Angka Romawi untuk 500 adalah …|D|C|L|M
1|Angka Romawi untuk 100 adalah …|C|L|D|M
2|Angka Romawi XIX sama dengan …|19|21|29|9
3|Angka Romawi MCMXLV sama dengan …|1945|1965|1954|1845
1|Markas besar PBB berada di kota …|New York|Jenewa|Washington, D.C.|Paris
1|Sekretariat ASEAN berada di kota …|Jakarta|Bangkok|Kuala Lumpur|Singapura
2|Markas WHO berada di kota …|Jenewa|New York|Paris|Wina
2|Markas UNESCO berada di kota …|Paris|Jenewa|London|Roma
3|Markas FAO berada di kota …|Roma|Paris|Jenewa|Wina
3|Mahkamah Internasional berada di kota …|Den Haag|Jenewa|Brussel|Paris
2|Badan PBB yang mengurus anak-anak adalah …|UNICEF|UNESCO|WHO|ILO
2|Badan PBB yang mengurus ketenagakerjaan adalah …|ILO|WHO|IMF|FAO
2|Badan PBB yang mengurus pengungsi adalah …|UNHCR|UNICEF|UNDP|UNESCO
1|BMKG bertugas memantau …|Cuaca, iklim, dan gempa|Harga pangan|Penerbangan|Kesehatan
1|BPOM bertugas mengawasi …|Obat dan makanan|Perbankan|Tambang|Pendidikan
2|Lembaga yang mengawasi jasa keuangan di Indonesia adalah …|OJK|KPK|BPK|KPU
2|Lembaga yang menyelenggarakan pemilu di Indonesia adalah …|KPU|KPK|MK|BPS
2|Lembaga yang memberantas korupsi di Indonesia adalah …|KPK|KPU|OJK|BPS
2|Lembaga yang menghitung statistik resmi Indonesia adalah …|BPS|BPK|BNN|BIN
2|Lembaga yang mencetak uang rupiah adalah …|Perum Peruri|Bank Mandiri|OJK|LPS
1|Bank sentral Indonesia adalah …|Bank Indonesia|Bank Negara Indonesia|Bank Mandiri|Bank Rakyat Indonesia
2|Pajak yang dikenakan saat membeli barang atau jasa disebut …|PPN|PPh|PBB|BPHTB
2|PPh adalah singkatan dari Pajak …|Penghasilan|Perhotelan|Perdagangan|Penjualan
2|Kenaikan harga barang secara umum dan terus-menerus disebut …|Inflasi|Deflasi|Devaluasi|Subsidi
2|Penurunan harga barang secara umum disebut …|Deflasi|Inflasi|Ekspansi|Revaluasi
2|Pasar dengan hanya satu penjual disebut …|Monopoli|Oligopoli|Monopsoni|Duopoli
3|Pasar dengan hanya satu pembeli disebut …|Monopsoni|Monopoli|Oligopoli|Oligopsoni
2|Catatan harta, utang, dan modal perusahaan pada suatu tanggal disebut …|Neraca|Laporan laba rugi|Kuitansi|Faktur
2|Rumus dasar akuntansi adalah harta sama dengan utang ditambah …|Modal|Beban|Pendapatan|Laba
2|Selisih positif antara pendapatan dan beban disebut …|Laba|Rugi|Modal|Utang
1|Warna lampu lalu lintas untuk berhenti adalah …|Merah|Kuning|Hijau|Biru
1|Nomor darurat kebakaran yang umum di Indonesia adalah …|113|110|118|108
2|Nomor darurat polisi di Indonesia adalah …|110|113|118|123
2|Nomor darurat terpadu di Indonesia adalah …|112|911|999|100
1|Hewan kecil yang cerdik dalam dongeng Nusantara adalah …|Kancil|Gajah|Kerbau|Kura-kura
1|Tokoh cerita rakyat yang dikutuk menjadi batu karena durhaka adalah …|Malin Kundang|Sangkuriang|Timun Mas|Lutung Kasarung
1|Legenda Gunung Tangkuban Parahu menceritakan tokoh bernama …|Sangkuriang|Malin Kundang|Jaka Tarub|Panji Laras
2|Tokoh yang diminta membangun seribu candi dalam semalam adalah …|Bandung Bondowoso|Sangkuriang|Jaka Tarub|Aji Saka
2|Perempuan dalam legenda seribu candi adalah …|Roro Jonggrang|Dayang Sumbi|Nawang Wulan|Bawang Putih
2|Bidadari yang selendangnya disembunyikan Jaka Tarub adalah …|Nawang Wulan|Dayang Sumbi|Roro Jonggrang|Purbasari
1|Hewan dalam shio tahun pertama adalah …|Tikus|Naga|Harimau|Kelinci
2|Jumlah shio dalam penanggalan Tionghoa adalah …|12|10|8|14
2|Hewan terakhir dalam urutan shio adalah …|Babi|Anjing|Ayam|Monyet
2|Zodiak yang dilambangkan dengan timbangan adalah …|Libra|Virgo|Taurus|Gemini
2|Zodiak yang dilambangkan dengan kepiting adalah …|Cancer|Scorpio|Pisces|Aries
2|Zodiak yang dilambangkan dengan sepasang ikan adalah …|Pisces|Aquarius|Cancer|Gemini
2|Batu permata berwarna hijau adalah …|Zamrud|Rubi|Safir|Topas
2|Batu permata berwarna merah adalah …|Rubi|Zamrud|Safir|Opal
2|Kopi luwak berasal dari biji kopi yang dimakan hewan …|Musang|Monyet|Tupai|Kelelawar
2|Negara penghasil kopi terbesar di dunia adalah …|Brasil|Vietnam|Indonesia|Kolombia
2|Bahan utama cokelat berasal dari biji …|Kakao|Kopi|Vanila|Kelapa
2|Madu dihasilkan oleh …|Lebah|Kupu-kupu|Semut|Tawon kertas
2|Mutiara dihasilkan oleh …|Kerang|Karang|Kepiting|Siput sawah
2|Kain sutra dihasilkan dari kepompong …|Ulat sutra|Laba-laba|Lebah|Kapas
3|Mata uang yang dipakai bersama oleh banyak negara Uni Eropa mulai beredar tunai pada tahun …|2002|1995|2008|1989
3|Bank Dunia berkantor pusat di kota …|Washington, D.C.|New York|London|Jenewa
3|Markas OPEC berada di kota …|Wina|Riyadh|Jenewa|Doha
3|Satu karat pada batu permata sama dengan … gram.|0,2|0,5|1|2
2|Bahan utama kaca adalah pasir …|Silika|Besi|Vulkanik|Garam
2|Kertas umumnya dibuat dari serat …|Kayu|Wol|Nilon|Kaca`);

  /* ---------- Matematika: dibuat dari pola, daftarnya selalu sama ---------- */
  {
    let s = 20261229;
    const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647, int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    const fmt = n => String(n).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.'), seen = new Set();
    const make = (count, l, fn) => {
      for (let n = 0, guard = 0; n < count && guard < 5000; guard++) {
        const [q, a, near] = fn();
        if (seen.has(q) || a < 0 || !Number.isInteger(a)) continue;
        const w = [...new Set(near)].filter(x => x !== a && x >= 0 && Number.isInteger(x));
        if (w.length < 3) continue;
        seen.add(q); n++;
        add({ c: 'Matematika', l, q, a: fmt(a), pool: w.map(fmt) });
      }
    };
    make(14, 1, () => { const a = int(12, 49), b = int(3, 9); return [`Berapa hasil dari ${a} x ${b}?`, a * b, [a * b + b, a * b - b, a * b + 10, a * b - 10]]; });
    make(12, 1, () => { const a = int(120, 890), b = int(35, 99); return [`Berapa hasil dari ${a} + ${b}?`, a + b, [a + b + 10, a + b - 10, a + b + 1, a + b - 1]]; });
    make(12, 1, () => { const b = int(4, 12), a = b * int(12, 30); return [`Berapa hasil dari ${a} : ${b}?`, a / b, [a / b + 1, a / b - 1, a / b + 2, a / b + 10]]; });
    make(12, 2, () => { const a = int(3, 15), b = int(4, 12), c = int(5, 30); return [`Berapa hasil dari ${c} + ${a} x ${b}?`, c + a * b, [(c + a) * b, c + a * b + a, c + a * b - b, c * a + b]]; });
    make(12, 2, () => { const p = [10, 15, 20, 25, 30, 40, 60, 75][int(0, 7)], n = int(4, 40) * 20, a = n * p / 100; return [`Berapa ${p}% dari ${n}?`, a, [a + 10, a - 10, a * 2, a + 5, n - a]]; });
    make(12, 2, () => { const d = [10, 20, 25, 30, 40, 50][int(0, 5)], n = int(4, 40) * 10000, a = n * (100 - d) / 100; return [`Harga barang Rp${fmt(n)} didiskon ${d}%. Berapa rupiah yang dibayar?`, a, [n * d / 100, a + 10000, a - 10000, a + 20000]]; });
    make(12, 2, () => { const a = int(2, 12), d = int(3, 11); return [`Bilangan berikutnya dari ${a}, ${a + d}, ${a + 2 * d}, ${a + 3 * d}, … adalah …`, a + 4 * d, [a + 5 * d, a + 4 * d + 1, a + 4 * d - 2, a + 4 * d + 3]]; });
    make(10, 2, () => { const v = int(6, 18) * 5, t = int(2, 6); return [`Mobil melaju ${v} km/jam selama ${t} jam. Berapa km jaraknya?`, v * t, [v * t + v, v * t - 10, v * t + 10, v + t]]; });
    make(10, 2, () => { const p = int(6, 25), l = int(4, 18); return [`Berapa luas persegi panjang berukuran ${p} cm x ${l} cm, dalam cm persegi?`, p * l, [2 * (p + l), p * l + l, p * l - p, p * l + 10]]; });
    make(10, 2, () => { const a = int(11, 25); return [`Berapa hasil dari ${a} kuadrat?`, a * a, [a * a + a, a * a - a, a * a + 10, 2 * a]]; });
    make(10, 3, () => { const a = int(2, 5), r = int(2, 4); return [`Bilangan berikutnya dari ${a}, ${a * r}, ${a * r ** 2}, ${a * r ** 3}, … adalah …`, a * r ** 4, [a * r ** 4 + a, a * r ** 3 * 2 + a, a * r ** 4 - r, a * r ** 5]]; });
    make(12, 3, () => { const x = int(3, 15), a = int(3, 9), b = int(4, 30); return [`Jika ${a}x + ${b} = ${a * x + b}, berapa nilai x?`, x, [x + 1, x - 1, x + 2, x + 3]]; });
    make(10, 3, () => { const a = int(3, 6), n = int(3, 5), m = Math.min(n, 9 - a); return [`Berapa hasil dari ${a} pangkat ${m}?`, a ** m, [a * m, a ** m + a, a ** m - a, a ** (m - 1), a ** m + 10]]; });
    make(10, 3, () => { const a = int(4, 20), d = int(2, 9), n = int(10, 20), z = n / 2 * (2 * a + (n - 1) * d); return [`Barisan aritmetika diawali ${a} dengan beda ${d}. Berapa suku ke-${n}?`, a + (n - 1) * d, [a + n * d, a + (n - 2) * d, n * d, a + (n - 1) * d + 1]]; });
    make(10, 3, () => { const g = int(2, 9), p = [[3, 4], [2, 3], [4, 5], [3, 5], [5, 6], [2, 5]][int(0, 5)]; const a = g * p[0], b = g * p[1]; return [`Berapa FPB dari ${a} dan ${b}?`, g, [g + 1, g * 2, 1, g + 2, g * p[0]]]; });
    make(10, 3, () => { const g = int(2, 6), p = [[3, 4], [2, 3], [4, 5], [3, 5], [2, 5]][int(0, 4)]; const a = g * p[0], b = g * p[1], k = g * p[0] * p[1]; return [`Berapa KPK dari ${a} dan ${b}?`, k, [a * b, k + a, k * 2, k - g, g]]; });
  }
  hand('Matematika', `
1|Jumlah sudut dalam sebuah segitiga adalah … derajat.|180|90|360|270
2|Jumlah sudut dalam sebuah segi empat adalah … derajat.|360|180|270|540
1|Jumlah sisi pada trapesium adalah …|4|3|5|6
1|Segitiga yang ketiga sisinya sama panjang disebut segitiga …|Sama sisi|Sama kaki|Siku-siku|Sembarang
2|Jumlah rusuk pada kubus adalah …|12|6|8|10
2|Jumlah titik sudut pada kubus adalah …|8|6|12|10
1|Jumlah sisi pada kubus adalah …|6|8|12|4
1|Nilai pi yang dibulatkan dua angka di belakang koma adalah …|3,14|3,41|2,71|3,12
2|Bilangan prima genap satu-satunya adalah …|2|4|0|1
2|Bilangan prima terkecil setelah 10 adalah …|11|12|13|17
3|Bilangan prima terkecil setelah 90 adalah …|97|91|93|99
2|Akar kuadrat dari 144 adalah …|12|14|11|16
2|Akar kuadrat dari 225 adalah …|15|25|13|17
3|Akar pangkat tiga dari 512 adalah …|8|6|16|12
2|Sudut yang besarnya kurang dari 90 derajat disebut sudut …|Lancip|Tumpul|Siku-siku|Refleks
2|Sudut yang besarnya antara 90 dan 180 derajat disebut sudut …|Tumpul|Lancip|Siku-siku|Lurus
2|Sisi terpanjang pada segitiga siku-siku disebut …|Hipotenusa|Diameter|Apotema|Alas
2|Segitiga siku-siku dengan sisi tegak 3 dan 4 memiliki sisi miring …|5|6|7|12
3|Segitiga siku-siku dengan sisi tegak 5 dan 12 memiliki sisi miring …|13|17|15|14
2|Nilai tengah dari data yang sudah diurutkan disebut …|Median|Modus|Rata-rata|Jangkauan
2|Nilai yang paling sering muncul dalam data disebut …|Modus|Median|Rata-rata|Kuartil
3|Peluang munculnya angka genap pada satu lemparan dadu adalah …|1/2|1/3|1/6|2/3
3|Nilai 5 faktorial (5!) adalah …|120|25|60|720
3|Nilai sinus 30 derajat adalah …|1/2|1|0|1/3`);

  /* ---------- Soal tambahan dari bank2.js dan bank3.js ---------- */
  (root.SOAL_LAGI || []).forEach(f => f({ add, table, hand, years }));

  /* ---------- Soal titipan ---------- */
  const TITIP = 'Murni Teguh';
  hand(TITIP, `
2|Kapan Rumah Sakit Murni Teguh mulai berdiri?|12 Desember 2012|11 November 2011|10 Oktober 2010|12 Desember 2010
3|Saat ini ada berapa cabang Murni Teguh?|11|8|9|14
2|Murni Teguh Memorial Hospital termasuk rumah sakit tipe apa?|A swasta|A negeri|B swasta|B negeri
1|Klinik kecantikan mana yang merupakan bagian dari bisnis Murni Teguh?|Rassure|Erha|Natasha|ZAP
2|Kedai kopi mana yang satu grup dengan Murni Teguh?|Kopie Doeloe|Kopi Kenangan|Janji Jiwa|Fore Coffee
1|Mal mana yang dekat dengan Murni Teguh Memorial Hospital?|Centre Point|Sun Plaza|Delipark|Thamrin Plaza
3|Gedung Bangka ada berapa lantai?|6|4|5|8`);

  /* ---------- Memilih soal ---------- */
  const key = q => { let h = 5381; for (const ch of q.q + '|' + q.a) h = (Math.imul(h, 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(36); };
  const shuffle = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  BANK.forEach(q => (q.id = key(q)));
  function options(q) {
    let wrong;
    if (q.year) {
      const y = +q.a, set = new Set();
      while (set.size < 3) { const d = 1 + Math.floor(Math.random() * 12), x = y + (Math.random() < .5 ? -d : d); if (x <= 2025) set.add(String(x)); }
      wrong = [...set];
    } else wrong = shuffle(q.pool).slice(0, 3);
    return shuffle([q.a, ...wrong]);
  }
  // Mudah di awal, sulit di akhir. used = id soal yang pernah keluar.
  function pick(count, cat, used) {
    const share = [Math.round(count * .4), 0, Math.round(count * .25)];
    share[1] = count - share[0] - share[2];
    const out = [], reset = [];
    // Kuis campuran selalu memuat satu soal titipan, selama masih ada yang belum keluar.
    const guest = cat ? null : shuffle(BANK.filter(q => q.c === TITIP && !used.has(q.id)))[0];
    for (let l = 1; l <= 3; l++) {
      const all = BANK.filter(q => q.l === l && (!cat || q.c === cat));
      let fresh = shuffle(all.filter(q => !used.has(q.id)));
      if (fresh.length < share[l - 1]) { reset.push(...all.map(q => q.id)); fresh = [...fresh, ...shuffle(all.filter(q => used.has(q.id)))]; }
      // Kategori diusahakan bergantian.
      const chosen = [], seen = {};
      if (guest && guest.l === l) { chosen.push(guest); seen[TITIP] = 1; fresh = fresh.filter(q => q !== guest); }
      while (chosen.length < share[l - 1] && fresh.length) {
        const least = Math.min(...fresh.map(q => seen[q.c] || 0)), i = cat ? 0 : fresh.findIndex(q => (seen[q.c] || 0) === least);
        const q = fresh.splice(i, 1)[0]; seen[q.c] = (seen[q.c] || 0) + 1; chosen.push(q);
      }
      out.push(...shuffle(chosen));
    }
    return { list: out, reset };
  }
  root.BANK = { all: BANK, cats: [...new Set(BANK.map(q => q.c))].filter(c => BANK.filter(q => q.c === c).length >= 20) /* kategori kecil hanya keluar di Campur semua */, pick, options };
})(globalThis);
