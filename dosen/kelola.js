// Halaman Kelola. Sesinya di sessionStorage, jadi hilang saat tab ditutup, dan berbeda dari sesi halaman kelas.
const KUNCI = 'nxt_token_kelola', MENU = ['izin', 'nilai', 'tim', 'rekap'];
let data, kelas, layar = 'izin', tabel = null;
const tampil = (id) => { for (const s of ['masuk', 'isi', 'memuat']) $(s).hidden = s !== id; };
const status = (t, galat) => { $('status').textContent = t; $('status').className = galat ? 'galat' : ''; if (t === 'Tersimpan.') setTimeout(() => { if ($('status').textContent === t) $('status').textContent = ''; }, 3000); };
const habis = (h) => { sessionStorage.removeItem(KUNCI); data = null; $('pesan').textContent = h.pesan; tampil('masuk'); };
const berubah = () => [...document.querySelectorAll('#barisIsian input')].filter((i) => i.value.trim() !== i.dataset.awal);
const bolehPindah = () => !berubah().length || confirm('Ada isian yang belum disimpan. Tinggalkan?');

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
  data = h; $('lembar').href = h.url;
  const semua = [...new Set(data.mahasiswa.map((m) => m.kelas))].sort();
  if (!semua.includes(kelas)) kelas = semua[0];
  $('kelas').replaceChildren(...semua.map((k) => el('option', k, { value: k, selected: k === kelas })));
  tampil('isi'); gambar();
}
function gambar() {
  layar = MENU.find((m) => '#/' + m === location.hash) || 'izin';
  $('izin').hidden = layar !== 'izin'; $('isian').hidden = layar !== 'nilai' && layar !== 'tim'; $('rekap').hidden = layar !== 'rekap';
  document.querySelectorAll('[data-menu]').forEach((a, n) => { if (MENU[n] === layar) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $('barisIsian').replaceChildren();
  if (layar === 'izin') gambarIzin();
  if (layar === 'nilai' || layar === 'tim') gambarIsian();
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

// ---- Nilai dan tim memakai isian yang sama
function gambarIsian() {
  const nilai = layar === 'nilai', milik = data.nilai.filter((n) => n.kelas === kelas), komponen = [...new Map(milik.map((n) => [n.komponen, n.bobot]))];
  $('judulIsian').textContent = nilai ? 'Nilai' : 'Tim';
  $('komponen').hidden = !nilai || !komponen.length;
  const pilih = $('komponen').value;
  $('komponen').replaceChildren(...komponen.map(([k, b]) => el('option', k + ' (' + angka(b) + '%)', { value: k, selected: k === pilih })));
  $('ketIsian').textContent = nilai ? (komponen.length ? 'Isi 0 sampai 100. Kosong berarti belum dinilai. Satu kolom dari Excel bisa ditempel langsung, urutannya mengikuti daftar ini.' : 'Belum ada asesmen di kelas ini. Atur lewat menu Nxt. nomor 7 di spreadsheet.') : 'Nama tim yang sama berarti satu tim. Kosong berarti belum punya tim.';
  const k = $('komponen').value, orang = data.mahasiswa.filter((m) => m.kelas === kelas);
  $('formIsian').hidden = nilai && !komponen.length;
  $('barisIsian').replaceChildren(...orang.map((m) => {
    const baris = nilai ? milik.find((n) => n.nim === m.nim && n.komponen === k) : m, awal = String((nilai ? baris?.nilai : m.tim) ?? '').replace('.', nilai ? ',' : '.');
    const label = el('label', undefined, { className: 'isian' }), nama = el('span', m.nama); nama.append(el('small', m.nim));
    const input = el('input', undefined, { value: awal, inputMode: nilai ? 'decimal' : 'text', maxLength: 40, disabled: !baris, placeholder: baris ? '' : 'Belum ada baris', autocomplete: 'off' });
    input.dataset.awal = awal; input.dataset.nim = m.nim; label.append(nama, input); return label;
  }));
}
$('barisIsian').onpaste = (e) => {
  const teks = e.clipboardData.getData('text').replace(/\r/g, '').replace(/\n$/, '').split('\n');
  if (teks.length < 2) return;
  e.preventDefault();
  const semua = [...document.querySelectorAll('#barisIsian input')], mulai = semua.indexOf(e.target);
  teks.forEach((t, i) => { const x = semua[mulai + i]; if (x && !x.disabled) x.value = t.split('\t')[0].trim(); });
  status(teks.length + ' baris ditempel. Periksa dulu, lalu simpan.');
};
$('barisIsian').oninput = (e) => e.target.setCustomValidity('');
$('formIsian').onsubmit = async (e) => {
  e.preventDefault();
  const nilai = layar === 'nilai', ubah = berubah(), isi = [];
  if (!ubah.length) return status('Tidak ada yang berubah.');
  for (const i of ubah) {
    const t = i.value.trim(), n = nilai && t ? Number(t.replace(',', '.')) : t;
    if (nilai && t && !(n >= 0 && n <= 100)) { i.setCustomValidity('Isi angka 0 sampai 100.'); return i.reportValidity(); }
    isi.push({ nim: i.dataset.nim, isi: n });
  }
  const b = $('formIsian').querySelector('button'); b.disabled = true; status('Menyimpan...');
  const h = await minta({ aksi: 'simpanIsian', jenis: layar, kelas, komponen: $('komponen').value, isi });
  b.disabled = false;
  if (!h.ok) return;
  for (const i of ubah) i.dataset.awal = i.value.trim();
  status('Tersimpan.');
  const baru = await minta({ aksi: 'kelola' }); if (baru.ok) data = baru;
};
addEventListener('beforeunload', (e) => { if (berubah().length) e.preventDefault(); });

// ---- Rekap
$('buatRekap').onclick = async () => {
  $('buatRekap').disabled = true; status('Menghitung...');
  const h = await minta({ aksi: 'rekap' });
  $('buatRekap').disabled = false;
  if (!h.ok) return;
  status(''); tabel = h.tabel;
  $('ketRekap').textContent = h.baris + ' baris. Nilai belum lengkap: ' + h.belum + '.' + (h.asing ? ' Periksa: ' + h.asing + ' baris di sheet NILAI tidak cocok dengan daftar mahasiswa.' : '');
  const t = el('table'), kepala = el('thead'), badan = el('tbody');
  tabel.forEach((r, i) => { const tr = el('tr'); tr.append(...r.map((x) => el(i ? 'td' : 'th', typeof x === 'number' ? angka(x) : x))); (i ? badan : kepala).append(tr); });
  t.append(kepala, badan); $('tabelRekap').replaceChildren(t); $('unduh').hidden = false;
};
$('unduh').onclick = () => {
  // Excel berbahasa Indonesia memakai titik koma sebagai pemisah dan koma untuk desimal.
  const koma = (1.1).toLocaleString().includes(','), pisah = koma ? ';' : ',';
  const sel = (x) => (typeof x === 'number' ? (koma ? String(x).replace('.', ',') : String(x)) : '"' + String(x).replace(/"/g, '""') + '"');
  const url = URL.createObjectURL(new Blob(['\ufeff' + tabel.map((r) => r.map(sel).join(pisah)).join('\r\n')], { type: 'text/csv' }));
  el('a', undefined, { href: url, download: 'rekap-nxt.csv' }).click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
};

let alamat = location.hash;
addEventListener('hashchange', () => {
  if (location.hash === alamat) return;
  if (!bolehPindah()) return history.replaceState(null, '', alamat || '#/izin');
  alamat = location.hash; if (data) gambar();
});
$('kelas').onchange = () => { if (!bolehPindah()) { $('kelas').value = kelas; return; } kelas = $('kelas').value; gambar(); };
let komponenLama;
$('komponen').onfocus = () => { komponenLama = $('komponen').value; };
$('komponen').onchange = () => { if (!bolehPindah()) { $('komponen').value = komponenLama; return; } komponenLama = $('komponen').value; gambarIsian(); };
$('form').onsubmit = async (e) => {
  e.preventDefault();
  const b = $('form').querySelector('button'); b.disabled = true; $('pesan').textContent = 'Memeriksa...';
  const h = await kirim({ aksi: 'loginDosen', sandi: $('sandi').value, kelola: true });
  b.disabled = false; $('sandi').value = ''; $('pesan').textContent = h.ok ? '' : h.pesan;
  if (h.ok) { sessionStorage.setItem(KUNCI, h.token); muat(); }
};
$('keluar').onclick = () => {
  if (!bolehPindah()) return;
  kirim({ aksi: 'keluar', token: sessionStorage.getItem(KUNCI) }); sessionStorage.removeItem(KUNCI);
  data = null; tabel = null; $('tabelRekap').replaceChildren(); $('daftarIzin').replaceChildren(); $('barisIsian').replaceChildren(); $('unduh').hidden = true; tampil('masuk');
};
muat();
