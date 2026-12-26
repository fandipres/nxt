// ---- Battle, selalu dua sisi: 1 lawan 1 atau tim lawan tim. sisi: [{ id, nama, warna, anggota, skor }].
// Battle yang berjalan disimpan sampai tab ditutup, supaya skornya tidak hilang saat halaman dimuat ulang.
// seri: pengaturan yang dipakai lagi oleh tombol Selanjutnya. { jenis: orang | tetap | acak, hadiah, nama: tim yang ikut, tim: pembagian acak }
const WARNA = ['biru', 'langit'];
const BATTLE = 'nxt_battle', TEMU = 'nxt_temu'; // TEMU: siapa sudah pernah melawan siapa, per kelas, di browser ini
let seri = null;
const kunciTemu = () => kelas + '|' + seri.jenis;
const semuaTemu = () => JSON.parse(localStorage.getItem(TEMU) || '{}');
const temu = () => semuaTemu()[kunciTemu()] || {};
const simpanTemu = (isi) => localStorage.setItem(TEMU, JSON.stringify({ ...semuaTemu(), [kunciTemu()]: isi }));
function layarBattle(id) {
  for (const s of ['aturBattle', 'arena', 'juara']) $(s).hidden = s !== id;
  $('kendali').hidden = id !== 'arena'; $('kelas').disabled = id === 'arena';
  if (id !== 'arena') { battle = null; sessionStorage.removeItem(BATTLE); }
}
// Peserta yang masih bisa bertanding, dengan catatan seberapa sering mereka battle.
function peserta() {
  if (seri.jenis === 'orang') { const hari = majuHariIni('battle'); return hadir().map((m) => ({ id: m.nim, nama: '', anggota: [m], hari: hari.filter((t) => t.nim === m.nim).length, giliran: m.catatan.battle, total: totalKegiatan(m) })); }
  const orang = hadir(), t = temu(), jumlah = (id) => Object.entries(t).reduce((n, [k, x]) => n + (k.split('|').includes(id) ? x : 0), 0);
  const tim = seri.jenis === 'tetap' ? timTetap(orang).filter((x) => seri.nama.includes(x.nama)) : seri.tim.map((x) => ({ nama: x.nama, anggota: orang.filter((m) => x.nim.includes(m.nim)) })).filter((x) => x.anggota.length);
  return tim.map((x) => { const id = x.nama.toLowerCase().replaceAll('|', ' '); return { ...x, id, hari: 0, giliran: jumlah(id) }; });
}
async function battleBaru(kecuali) {
  const calon = peserta(), p = pilihPasangan(calon, temu(), { kecuali });
  if (!p) { layarBattle('aturBattle'); return status('Peserta yang hadir kurang dari 2.', true); }
  const ulang = temu()[p.kunci];
  battle = { duel: seri.jenis === 'orang', hadiah: seri.hadiah, seri, sisi: acakUrut(p.dua).map((c, i) => ({ id: c.id, nama: c.nama, warna: WARNA[i], anggota: c.anggota, skor: 0 })) };
  layarBattle('arena'); mengacak = true; susunArena();
  await kocok($('arena').querySelectorAll(battle.duel ? '.anggota button' : 'h2'), battle.duel ? calon.map((c) => c.anggota[0]) : calon);
  mengacak = false; bunyiJadi(); susunArena();
  status(ulang ? 'Semua pasangan sudah pernah bertemu, jadi ini pertandingan ulang.' : '');
}
function pulihkanBattle() {
  const s = !battle && JSON.parse(sessionStorage.getItem(BATTLE) || 'null'), semula = kelas;
  if (!s) return;
  kelas = s.kelas;
  const orang = new Map(anggota().map((m) => [m.nim, m]));
  for (const x of s.sisi) x.anggota = x.anggota.map((n) => orang.get(n)).filter(Boolean);
  if (!s.seri || s.sisi.some((x) => !x.anggota.length)) { kelas = semula; return sessionStorage.removeItem(BATTLE); }
  battle = s; seri = s.seri; layarBattle('arena'); susunArena();
}
const ikut = (s) => s.anggota.filter((m) => !absen().has(m.nim));
function segarkan() {
  const atas = Math.max(...battle.sisi.map((s) => s.skor)), juara = battle.sisi.filter((s) => s.skor === atas);
  const sah = atas > 0 && juara.length === 1 && ikut(juara[0]).length > 0;
  $('selesai').disabled = mengacak || !sah; $('lewati').disabled = $('batalBattle').disabled = mengacak;
  $('petunjuk').textContent = atas ? (sah ? '' : 'Skor seri. Tambah satu soal penentu.') : 'Klik nama yang tidak hadir.';
  $('arena').querySelectorAll('.anggota button').forEach((b) => { b.disabled = mengacak || (battle.duel && atas > 0); });
  $('arena').querySelectorAll('[data-ubah]').forEach((b) => { b.disabled = mengacak; });
  if (!mengacak) sessionStorage.setItem(BATTLE, JSON.stringify({ ...battle, kelas, sisi: battle.sisi.map((s) => ({ ...s, anggota: s.anggota.map((m) => m.nim) })) }));
  return juara[0];
}
function susunArena() {
  $('arena').className = 'arena miring' + (battle.duel ? ' duel' : '');
  $('arena').style.setProperty('--kolom', 2);
  $('arena').replaceChildren(...battle.sisi.map((s) => {
    const kotak = el('div', undefined, { className: 'sisi ' + s.warna }), nama = el('div', undefined, { className: 'anggota' });
    const skor = el('p', s.skor, { className: 'angka', ariaLive: 'polite' }), tombol = el('div', undefined, { className: 'deret' });
    for (const [teks, n] of [['\u22121', -1], ['+1', 1]]) {
      const b = el('button', teks, { className: n < 0 ? 'kurang' : '', onclick: () => {
        s.skor = Math.max(0, s.skor + n); skor.textContent = s.skor;
        skor.classList.remove('naik'); void skor.offsetWidth; skor.classList.add('naik');
        segarkan();
      } });
      b.dataset.ubah = n; b.setAttribute('aria-label', (n < 0 ? 'Kurangi' : 'Tambah') + ' skor ' + (s.nama || s.anggota[0].nama)); tombol.append(b);
    }
    nama.append(...s.anggota.map((m) => {
      const b = el('button', m.nama, { title: 'Tandai tidak hadir', onclick: () => (battle.duel ? gantiPemain(s, m) : tandai(b, m)) });
      if (!battle.duel) b.setAttribute('aria-pressed', absen().has(m.nim));
      return b;
    }));
    if (s.nama) kotak.append(el('h2', s.nama));
    if (battle.duel) kotak.append(nama, skor, tombol); else { tombol.firstChild.after(skor); kotak.append(tombol, nama); } // tim: skor sebaris dengan tombol, supaya semua nama muat
    return kotak;
  }));
  $('arena').firstChild.after(el('p', 'VS', { className: 'vs' }));
  segarkan();
}
function tandai(b, m) {
  ubahAbsen(m.nim);
  b.setAttribute('aria-pressed', absen().has(m.nim)); segarkan();
}
function gantiPemain(s, m) {
  ubahAbsen(m.nim);
  const lawan = battle.sisi.find((x) => x !== s).id, p = pilihPasangan(peserta(), temu(), { wajib: lawan });
  if (!p) { layarBattle('aturBattle'); return status('Tidak ada lawan tersisa.', true); }
  const baru = p.dua.find((c) => c.id !== lawan); s.id = baru.id; s.anggota = baru.anggota; susunArena();
}
// Beda huruf besar atau spasi tetap dianggap tim yang sama.
function timTetap(daftar = hadir()) {
  const tim = new Map();
  for (const m of daftar) {
    const t = m.catatan.tim, k = t && t.toLowerCase();
    if (k) tim.set(k, { nama: tim.get(k)?.nama || t, anggota: [...(tim.get(k)?.anggota || []), m] });
  }
  return [...tim.values()].sort((a, b) => a.nama.localeCompare(b.nama));
}
let timTampil = '';
function gambarTim() {
  const tim = timTetap(), isi = kelas + JSON.stringify(tim.map((t) => [t.nama, t.anggota.length])), tanpa = hadir().filter((m) => !m.catatan.tim).length;
  if (isi === timTampil) return; // pilihan dosen tidak hilang saat data disegarkan
  timTampil = isi;
  $('pilihTim').replaceChildren(...tim.map((t) => {
    const l = el('label'); l.append(el('input', undefined, { type: 'checkbox', value: t.nama, checked: true }), t.nama + ' (' + t.anggota.length + ' orang)'); return l;
  }));
  $('infoTim').textContent = tim.length ? (tanpa ? tanpa + ' mahasiswa belum punya tim, jadi tidak ikut.' : '') : 'Belum ada tim di kelas ini. Isi di Kelola > Tim, lalu buka lagi tab Battle.';
}
$('aturBattle').onchange = () => {
  const tim = document.querySelector('[name=mode]:checked').value === 'tim', tetap = $('sumberTim').value === 'tetap';
  $('barisSumber').hidden = !tim; $('barisTetap').hidden = !tim || !tetap; $('barisTim').hidden = !tim || tetap;
};
$('aturBattle').onsubmit = async (e) => {
  e.preventDefault();
  if (mengacak) return;
  const duel = document.querySelector('[name=mode]:checked').value === '1', tetap = !duel && $('sumberTim').value === 'tetap', calon = hadir();
  const dipilih = new Set([...document.querySelectorAll('#pilihTim input:checked')].map((i) => i.value)), tim = timTetap().filter((t) => dipilih.has(t.nama));
  const n = duel ? 2 : Number($('jumlahTim').value);
  if (tetap && tim.length < 2) return status('Pilih minimal 2 tim.', true);
  if (!tetap && calon.length < n) return status('Mahasiswa yang hadir kurang dari ' + n + ' orang.', true);
  status('');
  seri = { jenis: duel ? 'orang' : tetap ? 'tetap' : 'acak', hadiah: Number($('hadiah').value), nama: tim.map((t) => t.nama) };
  if (seri.jenis === 'acak') { seri.tim = Array.from({ length: n }, (_, i) => ({ nama: 'Tim ' + (i + 1), nim: [] })); acakUrut(calon).forEach((m, i) => seri.tim[i % n].nim.push(m.nim)); simpanTemu({}); }
  battleBaru();
};
$('batalBattle').onclick = () => { if (!mengacak && (battle.sisi.every((s) => !s.skor) || confirm('Batalkan battle ini? Skornya hilang dan tidak ada poin yang diberikan.'))) layarBattle('aturBattle'); };
$('selesai').onclick = () => {
  const t = temu(), pasangan = kunciPasangan(...battle.sisi.map((s) => s.id)); simpanTemu({ ...t, [pasangan]: (t[pasangan] || 0) + 1 }); seri.terakhir = pasangan;
  const juara = segarkan(), menang = ikut(juara).map((m) => m.nim), kalah = battle.sisi.filter((s) => s !== juara).flatMap(ikut).map((m) => m.nim), { hadiah } = battle;
  $('juara').className = 'panggung jadi ' + juara.warna;
  $('namaJuara').textContent = juara.nama || juara.anggota[0].nama;
  $('ketJuara').textContent = '+' + hadiah + ' poin' + (juara.nama ? ' untuk ' + menang.length + ' anggota' : '');
  layarBattle('juara'); bunyiJadi();
  catat(menang, 'battle', hadiah, 'Menang battle');
  if (kalah.length) catat(kalah, 'battle', 0, 'Ikut battle');
};
$('lewati').onclick = () => {
  if (mengacak || (battle.sisi.some((s) => s.skor) && !confirm('Lewati battle ini? Skornya hilang dan tidak ada poin yang diberikan.'))) return;
  battleBaru(kunciPasangan(...battle.sisi.map((s) => s.id)));
};
$('lanjut').onclick = () => { if (!mengacak) battleBaru(seri.terakhir); }; // tidak langsung mengulang pasangan yang sama
$('lagi').onclick = () => layarBattle('aturBattle');
