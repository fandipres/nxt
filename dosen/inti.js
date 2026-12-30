// Dipakai semua layar dosen: data kelas, antrean poin, kehadiran, navigasi, dan masuk.
const KUNCI = 'nxt_token_dosen', ANTRE = 'nxt_antre';
let data, kelas, versiPoin = 0, sekarang = 0, terakhir = null, mengirim = false, mengacak = false, battle = null;
const tampil = (id) => { for (const s of ['masuk', 'isi', 'memuat']) $(s).hidden = s !== id; };
const status = (t, galat) => { $('status').textContent = t; $('status').className = galat ? 'galat' : ''; if (t === 'Tersimpan.') setTimeout(() => { if ($('status').textContent === t) $('status').textContent = ''; }, 3000); };
const antre = () => JSON.parse(localStorage.getItem(ANTRE) || '[]');
const simpanAntre = (a) => localStorage.setItem(ANTRE, JSON.stringify(a));
const token = () => localStorage.getItem(KUNCI);
// Daftar tidak hadir hari ini, per kelas. Server menyimpan per tanggal, jadi besok kosong lagi.
const absenKelas = {}, absenBelum = new Set();
let versiAbsen = 0, jedaAbsen, menyimpanAbsen = false;
const absen = () => (absenKelas[kelas] ??= new Set());
const hadir = () => anggota().filter((m) => !absen().has(m.nim) && !m.catatan.izin);
function ubahAbsen(nim) {
  if (!absen().delete(nim)) absen().add(nim);
  versiAbsen++; absenBelum.add(kelas); gambar();
  clearTimeout(jedaAbsen); jedaAbsen = setTimeout(simpanAbsen, 600);
}
async function simpanAbsen() {
  if (menyimpanAbsen || !absenBelum.size || !token()) return;
  menyimpanAbsen = true;
  try {
    while (absenBelum.size) {
      const [k] = absenBelum, versi = versiAbsen;
      const h = await kirim({ aksi: 'absen', token: token(), kelas: k, nim: [...absenKelas[k]] });
      if (h.kode === 'sesi') return habis(h);
      if (!h.ok) {
        status('Kehadiran belum tersimpan. ' + h.pesan, true);
        if (['sibuk', 'jaringan'].includes(h.kode)) jedaAbsen = setTimeout(simpanAbsen, 15000);
        return;
      }
      if (versi === versiAbsen) absenBelum.delete(k); // berubah selama dikirim: kirim lagi
      versiAbsen++;
    }
    status('Tersimpan.');
  } finally { menyimpanAbsen = false; }
}
const anggota = () => data.mahasiswa.flatMap((m) => m.kelas.filter((k) => k.nama === kelas).map((k) => ({ nim: m.nim, nama: m.nama, catatan: k })));

// Acak nama, battle, dan presentasi digabung: penentu kalau giliran di satu kegiatan sama banyak. Kuis tidak dihitung karena semua ikut.
const totalKegiatan = (m) => m.catatan.giliran + m.catatan.battle + m.catatan.presentasi;
const majuHariIni = (jenis) => data.terpilih.filter((t) => t.kelas === kelas && t.jenis === jenis);
function undi(calon, jenis, jumlah, seluruh = true, terakhir) {
  const hari = majuHariIni(jenis);
  return pilihGiliran(calon.map((m) => ({ ...m, giliran: m.catatan[jenis], total: totalKegiatan(m), hari: hari.filter((t) => t.nim === m.nim).length })), jumlah, seluruh, terakhir);
}

function habis(h) { localStorage.removeItem(KUNCI); $('pesan').textContent = h.pesan; tampil('masuk'); }

async function muat() {
  if (!token()) return tampil('masuk');
  const pertama = !data;
  if (pertama) tampil('memuat');
  const versi = versiAbsen, poinAwal = versiPoin, h = await kirim({ aksi: 'kelas', token: token() });
  if (h.kode === 'sesi') return habis(h);
  if (!h.ok) { if (data) return status(h.pesan, true); $('pesan').textContent = h.pesan; return tampil('masuk'); }
  if (data && poinAwal !== versiPoin) return; // ada poin baru selama menunggu, dan data dimuat lagi setelah poin itu terkirim
  data = h; matkul = h.matkul || {}; semester = h.semester || {};
  antre().forEach(terapkan); // yang belum terkirim tetap dihitung, supaya orangnya tidak terpilih lagi
  // Jawaban yang sudah kedaluwarsa tidak boleh menimpa tanda tidak hadir yang baru diklik.
  if (versi === versiAbsen && !absenBelum.size) {
    for (const k of Object.keys(absenKelas)) delete absenKelas[k];
    for (const m of data.mahasiswa) for (const k of m.kelas) if (k.absen) (absenKelas[k.nama] ??= new Set()).add(m.nim);
  }
  const semua = urutKelas(data.mahasiswa.flatMap((m) => m.kelas.map((k) => k.nama)));
  if (pertama) pulihkanBattle();
  if (!semua.includes(kelas)) kelas = semua[0];
  isiPilihanKelas($('kelas'), semua, kelas);
  gambar();
  tampil('isi');
  if (pertama) bukaLayar(true);
  kirimAntrean(); simpanAbsen();
}

function barisCatatan(r, sesudah) {
  const li = el('li'), b = el('button', 'Batalkan', { className: 'teks', type: 'button' });
  b.setAttribute('aria-label', 'Batalkan +' + r.poin + ' untuk ' + r.nama);
  b.onclick = async () => {
    if (!confirm('Batalkan +' + r.poin + ' untuk ' + r.nama + '?')) return;
    b.disabled = true;
    const h = await kirim({ aksi: 'batal', token: token(), id: r.id });
    if (h.kode === 'sesi') return habis(h);
    if (!h.ok) { b.disabled = false; return status(h.pesan, true); }
    status('Dibatalkan.'); sesudah();
  };
  li.append(el('div', r.nama + ' +' + r.poin + (r.alasan ? ', ' + r.alasan : '')), b);
  li.firstChild.append(el('small', tanggalJam(r.waktu), { className: 'jam' }));
  return li;
}

function gambar() {
  const dipilih = new Set([...document.querySelectorAll('#daftar input:checked')].map((i) => i.value));
  $('daftar').replaceChildren(...anggota().map((m) => {
    const l = el('label');
    l.append(el('input', undefined, { type: 'checkbox', value: m.nim, checked: dipilih.has(m.nim) }), m.nama); // poin tidak ditampilkan, karena daftar ini memuat semua orang
    return l;
  }));
  const baris = data.riwayat.filter((r) => r.kelas === kelas).slice(0, 20).map((r) => barisCatatan(r, muat));
  $('riwayat').replaceChildren(...(baris.length ? baris : [el('li', 'Belum ada catatan.')]));
  $('hadirkan').hidden = !absen().size;
  $('hadirkan').textContent = absen().size + ' tidak hadir hari ini';
  const izin = anggota().filter((m) => m.catatan.izin).length;
  $('namaKelas').textContent = kelas ? kelasSaja(kelas) : ''; $('semesterKelas').textContent = teksSemester(kelas); $('namaMatkul').textContent = matkul[kelas] || ''; $('infoKelas').textContent = anggota().length + ' mahasiswa' + (izin ? ', ' + izin + ' izin hari ini' : '');
  $('infoIzin').textContent = [izin && izin + ' mahasiswa izin hari ini, tidak ikut diacak.', data.izinMenunggu && data.izinMenunggu + ' pengajuan izin menunggu di Kelola.'].filter(Boolean).join(' ');
  gambarUrutan();
  gambarTim();
  gambarOrang(); gambarTerpilih(); gambarPresentasi(); gambarPilihan(); gambarMulai();
}

function terapkan(a) {
  for (const m of data.mahasiswa) if (a.nim.includes(m.nim)) for (const k of m.kelas) if (k.nama === a.kelas) { k.poin += a.poin; if (a.jenis !== 'poin') k[a.jenis]++; }
  if (a.jenis !== 'poin') data.terpilih.push(...a.nim.map((nim) => ({ nim, kelas: a.kelas, jenis: a.jenis, poin: a.poin })));
}
// Poin masuk antrean di browser dulu, jadi tidak hilang kalau internet kelas putus.
function catat(nims, jenis, poin, alasan) {
  const a = { id: crypto.randomUUID(), waktu: Date.now(), nim: nims, kelas, jenis, poin, alasan };
  simpanAntre([...antre(), a]); versiPoin++; terapkan(a);
  gambar();
  kirimAntrean();
}
async function kirimAntrean() {
  if (mengirim || !antre().length) return;
  mengirim = true;
  let ditolak = '';
  try {
    while (antre().length) {
      const satu = antre()[0];
      status('Menyimpan...');
      const h = await kirim({ aksi: 'poin', token: token(), ...satu });
      if (h.kode === 'sesi') return habis({ pesan: 'Sesi habis. Masuk lagi, dan poin yang belum tersimpan akan dikirim.' });
      if (!h.ok && h.kode !== 'data') return status('Poin belum tersimpan di server. Dicoba lagi otomatis.', true), setTimeout(kirimAntrean, 15000);
      if (!h.ok) ditolak = h.pesan;
      simpanAntre(antre().filter((a) => a.id !== satu.id));
    }
    status(ditolak || 'Tersimpan.', !!ditolak);
  } finally { mengirim = false; }
  if (!mengacak) muat();
}

$('penuh').onclick = (e) => {
  if (e.detail) $('penuh').blur(); // diklik dengan mouse: Spasi berikutnya untuk mengacak, bukan menutup layar penuh
  if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen();
};
$('tombolKode').onclick = () => $('kode').showModal();
$('kode').onclick = () => $('kode').close(); // klik di mana saja menutup
document.onfullscreenchange = () => { $('penuh').textContent = document.fullscreenElement ? 'Keluar layar penuh' : 'Layar penuh'; };
$('kelas').onchange = () => { kelas = $('kelas').value; terakhir = null; $('daftar').replaceChildren(); bersihPanggung('Siapa berikutnya?'); gambar(); if (!berjalan()) bukaLayar(); if (!$('pertemuan').hidden) bukaPertemuan(); if (!$('sesi').hidden) bukaSesi(jenisSesi); segarkanPenilaian(); segarkanTanya(); };
// ---- Navigasi. Fitur kelas baru cukup ditambah ke AKTIVITAS dan diberi kartu di layar Aktivitas.
const AKTIVITAS = ['acak', 'battle', 'presentasi', 'kuis', 'tanya'];
const GRUP = [[['beranda']], [['orang', 'Kehadiran'], ['poin', 'Beri poin']], [['aktivitas']], [['urutan', 'Peringkat'], ['pertemuan', 'Per pertemuan']]];
function bukaLayar(baruDimuat) {
  let id = [...GRUP.flat().map((x) => x[0]), ...AKTIVITAS].find((x) => '#/' + x === location.hash) || 'beranda';
  if (data && BUTUH_PERTEMUAN.includes(id) && !berjalan()) {
    id = 'beranda'; history.replaceState(null, '', '#/beranda');
    status('Mulai pertemuan dulu, supaya poinnya tercatat di pertemuan yang benar.', true);
  }
  const main = AKTIVITAS.includes(id), layar = id === 'kuis' ? 'sesi' : id, grup = GRUP.find((x) => x.some((y) => y[0] === id));
  for (const s of document.querySelectorAll('.layar')) s.hidden = s.id !== layar;
  document.querySelectorAll('[data-menu]').forEach((a, n) => { a.hidden = main; if (GRUP[n] === grup) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $('kembali').hidden = !main;
  $('anak').hidden = !grup || grup.length < 2;
  $('anak').replaceChildren(...(grup || []).map(([x, teks]) => { const a = el('a', teks, { href: '#/' + x }); if (x === id) a.setAttribute('aria-current', 'page'); return a; }));
  scrollTo(0, 0);
  if (!data) return;
  if (id === 'battle' && !battle && !mengacak && !baruDimuat) muat(); // tim mungkin baru diisi
  if (id === 'pertemuan') baruDimuat ? bukaPertemuan() : muat().then(bukaPertemuan);
  if (layar === 'sesi') bukaSesi(id);
  if (id === 'presentasi') segarkanPenilaian();
  if (id === 'tanya') segarkanTanya();
}
addEventListener('hashchange', () => bukaLayar());

$('form').onsubmit = async (e) => {
  e.preventDefault();
  const b = $('form').querySelector('button');
  b.disabled = true; $('pesan').textContent = 'Memeriksa...';
  const h = await kirim({ aksi: 'loginDosen', sandi: $('sandi').value });
  b.disabled = false; $('sandi').value = '';
  $('pesan').textContent = h.ok ? '' : h.pesan;
  if (h.ok) { localStorage.setItem(KUNCI, h.token); muat(); }
};
$('keluar').onclick = () => {
  if (antre().length && !confirm('Masih ada poin yang belum tersimpan. Tetap keluar? Poinnya dikirim saat kamu masuk lagi di browser ini.')) return;
  kirim({ aksi: 'keluar', token: token() });
  localStorage.removeItem(KUNCI); data = null; tampil('masuk');
};
