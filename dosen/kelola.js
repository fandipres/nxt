// Halaman Kelola. Sesinya di sessionStorage, jadi hilang saat tab ditutup, dan berbeda dari sesi halaman kelas.
const KUNCI = 'nxt_token_kelola', MENU = ['mahasiswa', 'tim', 'izin', 'aktif', 'kuis', 'penilaian', 'tanya', 'rekap'];
let data, kelas, layar = 'izin', tabel = null;
const tampil = (id) => { for (const s of ['masuk', 'isi', 'memuat']) $(s).hidden = s !== id; };
const status = (t, galat) => { $('status').textContent = t; $('status').className = galat ? 'galat' : ''; if (t === 'Tersimpan.') setTimeout(() => { if ($('status').textContent === t) $('status').textContent = ''; }, 3000); };
const habis = (h) => { sessionStorage.removeItem(KUNCI); data = null; $('pesan').textContent = h.pesan; tampil('masuk'); };
async function minta(d) {
  const h = await kirim({ ...d, token: sessionStorage.getItem(KUNCI) });
  if (h.kode === 'sesi') habis(h); else if (!h.ok) status(h.pesan, true);
  return h;
}
async function muat() {
  if (!sessionStorage.getItem(KUNCI)) return tampil('masuk');
  if (!data) tampil('memuat');
  const h = await minta({ aksi: 'kelola' });
  if (!h.ok) { if (h.kode !== 'sesi' && !data) { $('pesan').textContent = h.pesan; tampil('masuk'); } return; }
  data = h; matkul = h.matkul || {}; semester = h.semester || {}; $('lembar').href = h.url;
  const semua = urutKelas(data.mahasiswa.map((m) => m.kelas));
  if (!semua.includes(kelas)) kelas = semua[0];
  isiPilihanKelas($('kelas'), semua, kelas);
  tampil('isi'); gambar();
}
function gambar() {
  layar = MENU.find((m) => '#/' + m === location.hash) || (data.mahasiswa.length ? 'izin' : 'mahasiswa');
  for (const s of MENU) if ($(s)) $(s).hidden = s !== layar;
  document.querySelectorAll('[data-menu]').forEach((a, n) => { if (MENU[n] === layar) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (layar === 'izin') gambarIzin();
  if (layar === 'tim') gambarTim();
  if (layar === 'mahasiswa') gambarMahasiswa();
  if (layar === 'aktif') gambarAktif();
  if (layar === 'kuis') gambarKuis();
  clearTimeout(jedaNilai); if (layar === 'penilaian') { gambarPenilaian(); segarkanPenilaian(); }
  clearTimeout(jedaTanya); if (layar === 'tanya') { gambarTanya(); segarkanTanya(); }
}
const kosong = (teks) => [el('p', teks, { className: 'kartu' })];

// ---- Keaktifan selama semester. Yang perlu perhatian tampil paling atas.
const BATAS_HADIR = .75;
let tabelAktif = [];
function gambarAktif() {
  const isi = data.mahasiswa.filter((m) => m.kelas === kelas).map((m) => {
    const a = m.aktif, tanda = [a.pertemuan && a.hadir / a.pertemuan < BATAS_HADIR && 'Hadir di bawah 75%', !a.maju && 'Belum pernah maju'].filter(Boolean);
    return { tanda, baris: [m.nim, m.nama, tanda.join(', '), a.hadir, a.izin, a.alpa, a.maju, a.battle, a.presentasi, a.kuis, a.poin] };
  }).sort((a, b) => b.tanda.length - a.tanda.length || String(a.baris[1]).localeCompare(b.baris[1]));
  const n = data.mahasiswa.find((m) => m.kelas === kelas)?.aktif.pertemuan || 0;
  $('ketAktif').textContent = 'Dari ' + n + ' pertemuan yang tercatat. Kehadiran resmi tetap di MIKA.';
  tabelAktif = [['NIM', 'Nama', 'Perlu perhatian', 'Hadir', 'Izin', 'Tidak hadir', 'Maju', 'Battle', 'Presentasi', 'Kuis', 'Poin'], ...isi.map((x) => x.baris)];
  $('tabelAktif').replaceChildren(buatTabel(tabelAktif));
}
$('unduhAktif').onclick = () => unduhCsv(tabelAktif, 'keaktifan-' + kelas + '.csv');

function gambarPenilaian() {
  const daftar = data.penilaian.filter((p) => p.kelas === kelas);
  $('daftarPenilaian').replaceChildren(...(daftar.length ? daftar.map((p) => {
    const kotak = el('div', undefined, { className: 'kartu' }); kotak.append(el('h2', p.judul), el('p', tanggal(p.waktu) + (p.teman === false ? ', tanpa penilaian teman' : ', ' + p.orang + ' penilai teman') + (p.buka ? ', masih terbuka' : ''), { className: 'redup' }));
    if (p.orang || p.dosen) kotak.append(tabelPenilaian(p));
    kotak.append(el('p', ketGabungan(p, p.cukup)));
    const form = el('form', undefined, { className: 'nilai-dosen' }), b = el('button', 'Simpan nilai dosen', { className: 'utama' });
    p.aspek.forEach((a, i) => {
      const f = el('fieldset'), pilih = el('div', undefined, { className: 'pilihan' }); f.append(el('legend', a), pilih);
      for (let n = 1; n <= 5; n++) { const l = el('label'); l.append(el('input', undefined, { type: 'radio', name: 'd' + i, value: n, required: true, defaultChecked: p.dosen?.[i].nilai === n }), el('span', n)); pilih.append(l); }
      form.append(f);
    });
    form.append(b);
    form.onsubmit = async (e) => {
      e.preventDefault(); const d = new FormData(form); b.disabled = true; status('Menyimpan...');
      const h = await minta({ aksi: 'nilaiDosen', id: p.id, isi: p.aspek.map((a, i) => Number(d.get('d' + i))) });
      b.disabled = false; if (!h.ok) return;
      form.reset(); status('Tersimpan.'); segarkanPenilaian(true);
    };
    const buka = el('details', undefined, { open: !p.dosen && p === daftar[0] }); buka.append(el('summary', p.dosen ? 'Ubah nilai dosen' : 'Beri nilai dosen (5 paling baik)'), form); kotak.append(buka);
    if (p.komentar.length) { const ul = el('ul', undefined, { className: 'baris' }); ul.append(...p.komentar.map((k) => el('li', k))); kotak.append(el('h3', 'Komentar teman'), ul); }
    return kotak;
  }) : kosong('Belum ada penilaian. Buka dulu dari Aktivitas > Presentasi pada halaman dosen.')));
}
// Presentasi baru muncul sendiri. Tidak digambar ulang selama ada nilai yang sudah dipilih tetapi belum disimpan.
let jedaNilai;
async function segarkanPenilaian(paksa) {
  clearTimeout(jedaNilai);
  const h = await kirim({ aksi: 'kelola', token: sessionStorage.getItem(KUNCI) });
  if (layar !== 'penilaian' || !data) return;
  if (h.kode === 'sesi') return habis(h);
  const diisi = [...document.querySelectorAll('.nilai-dosen input')].some((i) => i.checked !== i.defaultChecked);
  if (h.ok && (paksa || !diisi) && JSON.stringify(h.penilaian) !== JSON.stringify(data.penilaian)) { data.penilaian = h.penilaian; gambarPenilaian(); }
  clearTimeout(jedaNilai); jedaNilai = setTimeout(segarkanPenilaian, 10000);
}

// ---- Bank soal kuis. Berlaku untuk semua kelas. Kuis yang sudah dijalankan punya salinan soal sendiri, jadi mengubahnya di sini aman.
let kuisAsal = '', kuisBerubah = false, nomorSoal = 0;
const formSoal = () => [...$('soalKuis').children];
function kartuSoal(q = { s: '', p: [], k: -1, n: 5 }) {
  const f = el('fieldset', undefined, { className: 'soal' }), id = 'soal' + ++nomorSoal, hapus = el('button', 'Hapus soal', { type: 'button', className: 'teks' });
  f.append(el('legend'), el('label', 'Pertanyaan', { htmlFor: id }), el('textarea', undefined, { id, value: q.s, required: true, maxLength: 500 }), el('p', 'Tandai jawaban yang benar. C dan D boleh kosong.', { className: 'redup' }));
  [...'ABCD'].forEach((h, i) => {
    const baris = el('div', undefined, { className: 'jawaban' });
    baris.append(el('input', undefined, { type: 'radio', name: id, value: i, required: true, checked: q.k === i, ariaLabel: h + ' jawaban yang benar' }), el('b', h), el('input', undefined, { type: 'text', value: q.p[i] || '', required: i < 2, maxLength: 200, autocomplete: 'off', ariaLabel: 'Pilihan ' + h }));
    f.append(baris);
  });
  const bawah = el('div', undefined, { className: 'jawaban' });
  bawah.append(el('label', 'Poin', { htmlFor: id + 'n' }), el('input', undefined, { id: id + 'n', type: 'number', min: 0, max: 100, step: 1, value: q.n ?? '', required: true }), hapus);
  hapus.onclick = () => { f.remove(); kuisBerubah = true; nomoriSoal(); };
  f.append(bawah); return f;
}
function nomoriSoal() {
  if (!formSoal().length) $('soalKuis').append(kartuSoal());
  formSoal().forEach((f, i) => { f.querySelector('legend').textContent = 'Soal ' + (i + 1); });
  $('tambahSoal').disabled = formSoal().length >= (data?.maksSoal || 30);
}
function bacaSoal(f) { return { s: f.querySelector('textarea').value, p: [...f.querySelectorAll('[type=text]')].map((x) => x.value), k: Number(f.querySelector('[type=radio]:checked')?.value ?? -1), n: f.querySelector('[type=number]').valueAsNumber }; }
function isiFormKuis(k) {
  kuisAsal = k?.nama || ''; kuisBerubah = false; $('formKuis').reset();
  $('judulKuis').textContent = k ? 'Ubah kuis' : 'Buat kuis'; $('namaKuis').value = kuisAsal; $('batalKuis').textContent = k ? 'Batal mengubah' : 'Kosongkan formulir';
  $('soalKuis').replaceChildren(...(k ? k.soal.map(kartuSoal) : [])); nomoriSoal();
}
const relaKuis = () => !kuisBerubah || confirm('Isi formulir kuis belum disimpan. Buang perubahannya?');
function gambarKuis() {
  if (!formSoal().length) isiFormKuis();
  $('daftarKuis').replaceChildren(...(data.kuis?.length ? data.kuis.map((k) => {
    const kotak = el('div', undefined, { className: 'kartu' }), tombol = el('div', undefined, { className: 'deret kiri' });
    tombol.append(el('button', 'Ubah', { className: 'garis', ariaLabel: 'Ubah ' + k.nama, onclick: () => { if (!relaKuis()) return; isiFormKuis(k); $('formKuis').scrollIntoView(); $('namaKuis').focus({ preventScroll: true }); } }),
      el('button', 'Hapus', { className: 'garis', ariaLabel: 'Hapus ' + k.nama, onclick: async (e) => {
        if (!confirm('Hapus ' + k.nama + ' dan ' + k.soal.length + ' soalnya? Poin dari kuis yang sudah dijalankan tetap ada.')) return;
        e.target.disabled = true; const h = await minta({ aksi: 'hapusKuis', nama: k.nama }); e.target.disabled = false; if (!h.ok) return;
        data.kuis = h.kuis; if (kuisAsal === k.nama) { kuisAsal = ''; kuisBerubah = true; $('judulKuis').textContent = 'Buat kuis'; } gambarKuis(); status('Kuis dihapus.');
      } }));
    kotak.append(el('h2', k.nama), el('p', k.soal.length + ' soal, paling banyak ' + Math.min(100, k.soal.reduce((t, q) => t + (q.n || 0), 0)) + ' poin', { className: 'redup' }), tombol); return kotak;
  }) : kosong('Belum ada kuis.')));
}
$('tambahSoal').onclick = () => { const n = formSoal().at(-1)?.querySelector('[type=number]').valueAsNumber, f = kartuSoal({ s: '', p: [], k: -1, n: n >= 0 ? n : 5 }); $('soalKuis').append(f); kuisBerubah = true; nomoriSoal(); f.querySelector('textarea').focus(); };
$('batalKuis').onclick = () => { if (relaKuis()) { isiFormKuis(); status(''); } };
$('formKuis').oninput = () => { kuisBerubah = true; };
$('berkasKuis').onchange = async () => {
  const f = $('berkasKuis').files[0]; if (!f) return;
  $('berkasKuis').value = ''; // berkas yang sama bisa dipilih lagi setelah dibetulkan
  let soal; try { soal = susunKuis(await bacaXlsx(f)); } catch { return status('Berkas ini tidak bisa dibaca. Simpan dari Excel sebagai .xlsx, tanpa kata sandi.', true); }
  if (!soal?.length) return status(soal ? 'Tidak ada soal di bawah baris judulnya.' : 'Kolom Soal, A, B, dan Kunci tidak ditemukan. Judul kolomnya harus sebaris.', true);
  const terisi = formSoal().filter((x) => { const q = bacaSoal(x); return q.s.trim() || q.p.some((y) => y.trim()); }), maks = data.maksSoal || 30;
  if (terisi.length + soal.length > maks) return status('Jumlahnya menjadi ' + (terisi.length + soal.length) + ' soal. Paling banyak ' + maks + ' per kuis.', true);
  $('soalKuis').replaceChildren(...terisi, ...soal.map(kartuSoal)); kuisBerubah = true; nomoriSoal();
  if (!$('namaKuis').value) $('namaKuis').value = f.name.replace(/\.xlsx$/i, '').slice(0, 80);
  const kurang = soal.filter((q) => q.k < 0 || !q.p[q.k] || q.n === null || !q.s || !q.p[0] || !q.p[1]).length;
  status(soal.length + ' soal diambil. ' + (kurang ? kurang + ' soal perlu dilengkapi sebelum disimpan.' : 'Periksa dulu, lalu simpan.'), !!kurang);
};
$('formKuis').onsubmit = async (e) => {
  e.preventDefault();
  const b = $('formKuis').querySelector('.utama'); b.disabled = true; status('Menyimpan...');
  const h = await minta({ aksi: 'simpanKuis', asal: kuisAsal, nama: $('namaKuis').value, soal: formSoal().map(bacaSoal) });
  b.disabled = false; if (!h.ok) return;
  data.kuis = h.kuis; isiFormKuis(); gambarKuis(); status('Tersimpan.');
};
addEventListener('beforeunload', (e) => { if (kuisBerubah) e.preventDefault(); });

// ---- Pertanyaan anonim
let jedaTanya;
function gambarTanya() {
  const urut = ['Tampil', 'Baru', 'Selesai'], daftar = data.tanya.filter((t) => t.kelas === kelas).sort((a, b) => urut.indexOf(a.status) - urut.indexOf(b.status));
  $('daftarTanya').replaceChildren(...(daftar.length ? daftar.map((t) => {
    const kotak = el('div', undefined, { className: 'kartu' }), tombol = el('div', undefined, { className: 'deret kiri' });
    kotak.append(el('p', t.isi), el('p', tanggal(t.waktu) + ', ' + ({ Tampil: 'sedang tampil di proyektor', Baru: 'belum dibahas', Selesai: 'selesai' }[t.status] || t.status), { className: 'redup' }));
    for (const [teks, s] of [['Tampilkan di proyektor', 'Tampil'], ['Selesai', 'Selesai']]) if (t.status !== s) tombol.append(el('button', teks, { className: 'garis', onclick: async (e) => {
      e.target.disabled = true; const h = await minta({ aksi: 'putusTanya', id: t.id, status: s }); e.target.disabled = false;
      if (h.ok) { data.tanya = h.tanya; gambarTanya(); }
    } }));
    kotak.append(tombol); return kotak;
  }) : kosong('Belum ada pertanyaan di kelas ini.')));
}
async function segarkanTanya() {
  const h = await kirim({ aksi: 'daftarTanya', token: sessionStorage.getItem(KUNCI) });
  if (layar !== 'tanya' || !data) return;
  if (h.kode === 'sesi') return habis(h);
  if (h.ok && JSON.stringify(h.tanya) !== JSON.stringify(data.tanya)) { data.tanya = h.tanya; gambarTanya(); }
  clearTimeout(jedaTanya); jedaTanya = setTimeout(segarkanTanya, 10000);
}
const WARNA_STATUS = { Disetujui: 'hijau', Ditolak: 'merah', Menunggu: 'krem' };
function gambarIzin() {
  const daftar = data.izin.filter((z) => z.kelas === kelas).sort((a, b) => (b.status === 'Menunggu') - (a.status === 'Menunggu'));
  $('daftarIzin').replaceChildren(...(daftar.length ? daftar.map((z) => {
    const kotak = el('div', undefined, { className: 'kartu' }), atas = el('div', undefined, { className: 'capaian' }), tombol = el('div', undefined, { className: 'deret kiri' });
    atas.append(el('h2', z.nama), el('b', z.status, { className: 'status ' + (WARNA_STATUS[z.status] || '') }));
    for (const [teks, s] of [['Setujui', 'Disetujui'], ['Tolak', 'Ditolak']]) if (z.status !== s) tombol.append(el('button', teks, { className: 'garis', onclick: async (e) => {
      e.target.disabled = true;
      const h = await minta({ aksi: 'putusIzin', id: z.id, status: s });
      e.target.disabled = false;
      if (h.ok) { z.status = s; status('Tersimpan.'); gambarIzin(); }
    } }));
    kotak.append(atas, el('p', tanggal(z.tanggal) + ', ' + z.jenis + ', NIM ' + z.nim), el('p', z.alasan), tombol);
    return kotak;
  }) : [el('p', 'Belum ada pengajuan izin di kelas ini.', { className: 'kartu' })]));
}

// ---- Kelas: nama, mata kuliah, dan daftar mahasiswa dari Excel
let orangBaru = [];
function semesterIni() { const t = new Date(), b = t.getMonth(), y = t.getFullYear() - (b < 7); return (b >= 7 || b < 1 ? 'Ganjil ' : 'Genap ') + y + '/' + (y + 1); } // ganjil Agustus sampai Januari
function gambarMahasiswa() {
  const orang = data.mahasiswa.filter((m) => m.kelas === kelas), belum = orang.filter((m) => !m.pin).length;
  $('daftarMk').replaceChildren(...[...new Set(Object.values(matkul))].map((m) => el('option', undefined, { value: m })));
  $('judulMhs').textContent = orang.length ? labelKelas(kelas) + ', ' + orang.length + ' mahasiswa' : 'Belum ada kelas'; $('semesterMhs').textContent = teksSemester(kelas);
  if (!$('semester').value) $('semester').value = semesterIni();
  $('kirimPin').hidden = !belum; $('kirimPin').textContent = 'Kirim PIN ke ' + belum + ' mahasiswa';
  $('tabelMhs').hidden = !orang.length;
  $('tabelMhs').replaceChildren(buatTabel([['NIM', 'Nama', 'Email', 'PIN'], ...orang.map((m) => [m.nim, m.nama, m.email, m.pin ? 'Sudah dikirim' : 'Belum'])]));
}
$('berkas').onchange = async () => {
  const f = $('berkas').files[0], tombol = $('formKelas').querySelector('button'); orangBaru = []; tombol.disabled = true;
  const tulis = (...isi) => $('hasilBerkas').replaceChildren(...isi), galat = (t) => tulis(el('p', t, { className: 'galat' }));
  if (!f) return tulis();
  let h; try { h = susunMahasiswa(await bacaXlsx(f)); } catch { return galat('Berkas ini tidak bisa dibaca. Simpan dari Excel sebagai .xlsx, tanpa kata sandi.'); }
  if (f !== $('berkas').files[0]) return;
  if (h.kurang.length) return galat('Kolom ini tidak ditemukan: ' + h.kurang.join(', ') + '. Judul kolomnya harus sebaris.');
  if (h.orang.length > 200) return galat('Berisi ' + h.orang.length + ' mahasiswa. Paling banyak 200 per kelas.');
  orangBaru = h.orang; tombol.disabled = !orangBaru.length;
  const daftar = el('details'), gulir = el('div', undefined, { className: 'gulir' });
  gulir.append(buatTabel([['NIM', 'Nama', 'Email'], ...orangBaru.map((o) => [o.nim, o.nama, o.email])])); daftar.append(el('summary', 'Lihat daftarnya'), gulir);
  tulis(el('p', orangBaru.length + ' mahasiswa siap disimpan.'), ...(h.salah.length ? [el('p', h.salah.length + ' baris dilewati: ' + h.salah.slice(0, 10).join(', ') + (h.salah.length > 10 ? ', dan lainnya' : '') + '.', { className: 'galat' })] : []), daftar);
};
$('formKelas').onsubmit = async (e) => {
  e.preventDefault();
  const b = $('formKelas').querySelector('button'), nama = $('namaKelas').value.trim(), mk = $('namaMk').value.trim();
  const sem = $('semester').value.trim(), cocok = (a, x) => !a || a.toLowerCase() === x.toLowerCase();
  const senama = [...new Set(data.mahasiswa.map((m) => m.kelas))].filter((k) => cocok(kelasSaja(k), nama)), sama = senama.find((k) => cocok(matkul[k], mk) && cocok(semester[k], sem));
  const ket = (k) => [labelKelas(k), teksSemester(k)].filter(Boolean).join(', ');
  if (sama && !confirm(ket(sama) + ' sudah ada. Perbarui dari berkas ini? Mahasiswa yang tidak ada di berkas tetap tersimpan.')) return;
  if (!sama && senama.length && !confirm('Kelas ' + nama + ' sudah dipakai untuk ' + senama.map(ket).join('; ') + '. Tambahkan ' + mk + ', Semester ' + sem + '? Poin, tim, dan pertemuannya terpisah.')) return;
  b.disabled = true; status('Menyimpan...');
  const h = await minta({ aksi: 'simpanKelas', kelas: nama, matkul: mk, semester: sem, orang: orangBaru });
  b.disabled = false; if (!h.ok) return;
  $('formKelas').reset(); $('hasilBerkas').replaceChildren(); orangBaru = []; b.disabled = true; kelas = h.kelas;
  await muat(); status('Kelas ' + labelKelas(h.kelas) + ' tersimpan, ' + h.baru + ' mahasiswa baru.');
};
$('kirimPin').onclick = async () => {
  if (!confirm($('kirimPin').textContent + '? ' + (data.uji ? 'Mode uji aktif, jadi semua email masuk ke alamatmu sendiri.' : 'Email langsung dikirim ke mahasiswa kelas ini yang belum punya PIN.'))) return;
  $('kirimPin').disabled = true; status('Mengirim PIN. Bisa sampai beberapa menit, jangan tutup halaman ini.');
  const h = await minta({ aksi: 'kirimPin', kelas }); $('kirimPin').disabled = false; if (!h.ok) return;
  await muat(); status('PIN terkirim: ' + h.terkirim + '.' + (h.sisa ? ' Belum terkirim: ' + h.sisa + ', jatah email hari ini habis. Lanjutkan besok.' : '') + (h.salah.length ? ' Dilewati karena emailnya bukan email kampus: ' + h.salah.join(', ') + '.' : ''), h.sisa || h.salah.length);
};

// ---- Tim: pilih mahasiswa, lalu masukkan ke tim
const terpilih = new Set();
const anggotaKelas = () => data.mahasiswa.filter((m) => m.kelas === kelas);
const tersaring = () => { const q = $('cari').value.trim().toLowerCase(); return anggotaKelas().filter((m) => (m.nama + ' ' + m.nim).toLowerCase().includes(q)).sort((a, b) => !!a.tim - !!b.tim || a.nama.localeCompare(b.nama)); };
function gambarPilihan() {
  const daftar = tersaring();
  $('pilihan').replaceChildren(...(daftar.length ? daftar.map((m) => {
    const label = el('label', undefined, { className: 'opsi' }), nama = el('span', m.nama); nama.append(el('small', m.nim + (m.tim ? ', ' + m.tim : '')));
    label.append(el('input', undefined, { type: 'checkbox', checked: terpilih.has(m.nim), onchange: (e) => { terpilih[e.target.checked ? 'add' : 'delete'](m.nim); hitungPilihan(); } }), nama); return label;
  }) : [el('p', anggotaKelas().length ? 'Tidak ada yang cocok.' : 'Buat kelasnya dulu di menu Kelas.')]));
  hitungPilihan();
}
function hitungPilihan() { const b = $('formTim').querySelector('button'); b.textContent = terpilih.size ? 'Masukkan ' + terpilih.size + ' orang ke tim' : 'Pilih mahasiswa dulu'; b.disabled = !terpilih.size; }
function gambarTim() {
  const tim = [...new Set(anggotaKelas().map((m) => m.tim).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id', { numeric: true }));
  $('daftarTim').replaceChildren(...tim.map((t) => el('option', undefined, { value: t })));
  $('semuaTim').replaceChildren(...tim.map((t) => {
    const kotak = el('div', undefined, { className: 'kartu' }), orang = anggotaKelas().filter((m) => m.tim === t); kotak.append(el('h2', t + ' (' + orang.length + ')'));
    for (const m of orang) { const b = el('button', m.nama, { type: 'button', ariaLabel: 'Keluarkan ' + m.nama + ' dari ' + t, onclick: () => { b.disabled = true; simpanTim([{ nim: m.nim, isi: '' }]).then((ok) => { if (!ok) b.disabled = false; }); } }); b.append(el('small', 'Keluarkan')); kotak.append(b); }
    return kotak;
  }));
  gambarPilihan();
}
async function simpanTim(isi) {
  const k = kelas; status('Menyimpan...');
  const h = await minta({ aksi: 'simpanIsian', jenis: 'tim', kelas: k, isi }); if (!h.ok) return false;
  for (const x of isi) data.mahasiswa.find((m) => m.kelas === k && m.nim === x.nim).tim = x.isi;
  status('Tersimpan.'); if (layar === 'tim') gambarTim(); return true;
}
$('cari').oninput = gambarPilihan;
$('cari').onkeydown = (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault(); const m = $('cari').value.trim() && tersaring()[0]; if (!m) return;
  terpilih.add(m.nim); $('cari').value = ''; gambarPilihan();
};
$('formTim').onsubmit = async (e) => {
  e.preventDefault();
  const ketik = $('namaTim').value.trim(), b = $('formTim').querySelector('button'); if (!ketik) return status('Isi nama timnya.', true);
  const nama = anggotaKelas().find((m) => m.tim.toLowerCase() === ketik.toLowerCase())?.tim || ketik, nims = [...terpilih];
  b.disabled = true; terpilih.clear();
  if (await simpanTim(nims.map((nim) => ({ nim, isi: nama })))) { $('namaTim').value = ''; $('cari').value = ''; gambarPilihan(); $('cari').focus(); } else { nims.forEach((n) => terpilih.add(n)); hitungPilihan(); }
};
$('acakTim').onsubmit = async (e) => {
  e.preventDefault();
  const nama = [...new Set($('timAcak').value.split(',').map((x) => x.trim().slice(0, 40)).filter(Boolean))], orang = anggotaKelas(), b = $('acakTim').querySelector('button');
  if (nama.length < 2) return status('Tulis minimal 2 nama tim.', true);
  if (!confirm(orang.length + ' mahasiswa dibagi acak ke ' + nama.length + ' tim.' + (orang.some((m) => m.tim) ? ' Tim yang sekarang akan diganti.' : '') + ' Lanjutkan?')) return;
  b.disabled = true; terpilih.clear(); await simpanTim(acakUrut(orang).map((m, n) => ({ nim: m.nim, isi: nama[n % nama.length] }))); b.disabled = false;
};

// ---- Rekap
$('buatRekap').onclick = async () => {
  $('buatRekap').disabled = true; status('Menghitung...');
  const h = await minta({ aksi: 'rekap' });
  $('buatRekap').disabled = false;
  if (!h.ok) return;
  status(''); tabel = h.tabel;
  $('ketRekap').textContent = h.baris + ' baris. Bonusnya kamu tambahkan sendiri ke nilai di MIKA.';
  $('tabelRekap').replaceChildren(buatTabel(tabel)); $('unduh').hidden = false;
};
$('unduh').onclick = () => unduhCsv(tabel, 'rekap-nxt.csv');
function buatTabel(isi) {
  const t = el('table'), kepala = el('thead'), badan = el('tbody');
  isi.forEach((r, i) => { const tr = el('tr'); tr.append(...r.map((x) => el(i ? 'td' : 'th', typeof x === 'number' ? angka(x) : x))); (i ? badan : kepala).append(tr); });
  t.append(kepala, badan); return t;
}
function unduhCsv(tabel, nama) {
  // Excel berbahasa Indonesia memakai titik koma sebagai pemisah dan koma untuk desimal.
  const koma = (1.1).toLocaleString().includes(','), pisah = koma ? ';' : ',';
  const sel = (x) => (typeof x === 'number' ? (koma ? String(x).replace('.', ',') : String(x)) : '"' + String(x).replace(/"/g, '""') + '"');
  const url = URL.createObjectURL(new Blob(['\ufeff' + tabel.map((r) => r.map(sel).join(pisah)).join('\r\n')], { type: 'text/csv' }));
  el('a', undefined, { href: url, download: nama }).click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

addEventListener('hashchange', () => { status(''); if (data) gambar(); });
$('kelas').onchange = () => { kelas = $('kelas').value; terpilih.clear(); gambar(); };
$('form').onsubmit = async (e) => {
  e.preventDefault();
  const b = $('form').querySelector('button'); b.disabled = true; $('pesan').textContent = 'Memeriksa...';
  const h = await kirim({ aksi: 'loginDosen', sandi: $('sandi').value, kelola: true });
  b.disabled = false; $('sandi').value = ''; $('pesan').textContent = h.ok ? '' : h.pesan;
  if (h.ok) { sessionStorage.setItem(KUNCI, h.token); muat(); }
};
$('keluar').onclick = () => {
  if (!relaKuis()) return;
  isiFormKuis(); $('daftarKuis').replaceChildren();
  kirim({ aksi: 'keluar', token: sessionStorage.getItem(KUNCI) }); sessionStorage.removeItem(KUNCI);
  data = null; tabel = null; clearTimeout(jedaTanya); for (const x of ['tabelAktif', 'daftarPenilaian', 'daftarTanya']) $(x).replaceChildren(); $('tabelRekap').replaceChildren(); for (const x of ['daftarIzin', 'tabelMhs', 'hasilBerkas', 'pilihan', 'semuaTim']) $(x).replaceChildren(); $('formKelas').reset(); orangBaru = []; terpilih.clear(); $('unduh').hidden = true; tampil('masuk');
};
muat();
