// ---- Battle. sisi: [{ nama, warna, anggota, skor }]. Lawan 1 lawan 1 dipilih dengan aturan yang sama seperti acak nama.
// Battle yang berjalan disimpan sampai tab ditutup, supaya skornya tidak hilang saat halaman dimuat ulang.
const WARNA = ['Biru', 'Langit', 'Merah', 'Krem', 'Hijau', 'Abu'];
const BATTLE = 'nxt_battle';
function layarBattle(id) {
  for (const s of ['aturBattle', 'arena', 'juara']) $(s).hidden = s !== id;
  $('kendali').hidden = id !== 'arena'; $('kelas').disabled = id === 'arena';
  if (id !== 'arena') { battle = null; sessionStorage.removeItem(BATTLE); }
}
function pulihkanBattle() {
  const s = !battle && JSON.parse(sessionStorage.getItem(BATTLE) || 'null'), semula = kelas;
  if (!s) return;
  kelas = s.kelas;
  const orang = new Map(anggota().map((m) => [m.nim, m]));
  for (const x of s.sisi) x.anggota = x.anggota.map((n) => orang.get(n)).filter(Boolean);
  if (s.sisi.some((x) => !x.anggota.length)) { kelas = semula; return sessionStorage.removeItem(BATTLE); }
  battle = s; layarBattle('arena'); susunArena();
}
const ikut = (s) => s.anggota.filter((m) => !absen().has(m.nim));
function segarkan() {
  const atas = Math.max(...battle.sisi.map((s) => s.skor)), juara = battle.sisi.filter((s) => s.skor === atas);
  const sah = atas > 0 && juara.length === 1 && ikut(juara[0]).length > 0;
  $('selesai').disabled = mengacak || !sah;
  $('petunjuk').textContent = atas ? (sah ? '' : 'Skor seri. Tambah satu soal penentu.') : 'Klik nama yang tidak hadir.';
  $('arena').querySelectorAll('.anggota button').forEach((b) => { b.disabled = mengacak || (battle.duel && atas > 0); });
  $('arena').querySelectorAll('[data-ubah]').forEach((b) => { b.disabled = mengacak; });
  if (!mengacak) sessionStorage.setItem(BATTLE, JSON.stringify({ ...battle, kelas, sisi: battle.sisi.map((s) => ({ ...s, anggota: s.anggota.map((m) => m.nim) })) }));
  return juara[0];
}
function susunArena() {
  $('arena').className = 'arena' + (battle.duel ? ' duel' : '') + (battle.sisi.length === 2 ? ' miring' : '') + (battle.sisi.length > 3 ? ' enam' : '');
  $('arena').style.setProperty('--kolom', battle.sisi.length > 3 ? Math.ceil(battle.sisi.length / 2) : battle.sisi.length);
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
  segarkan();
}
function tandai(b, m) {
  ubahAbsen(m.nim);
  b.setAttribute('aria-pressed', absen().has(m.nim)); segarkan();
}
function gantiPemain(s, m) {
  ubahAbsen(m.nim);
  const lawan = battle.sisi.find((x) => x !== s).anggota[0].nim, calon = hadir().filter((x) => x.nim !== lawan);
  if (!calon.length) { layarBattle('aturBattle'); return status('Tidak ada lawan tersisa.', true); }
  s.anggota = undi(calon, 'battle', 1); susunArena();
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
    const l = el('label'); l.append(el('input', undefined, { type: 'checkbox', value: t.nama, checked: tim.length <= 6 }), t.nama + ' (' + t.anggota.length + ' orang)'); return l;
  }));
  $('infoTim').textContent = tim.length ? (tanpa ? tanpa + ' mahasiswa belum punya tim, jadi tidak ikut.' : '') : 'Belum ada tim di kelas ini. Isi kolom Tim di sheet TIM, lalu buka lagi tab Battle.';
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
  const n = duel ? 2 : tetap ? tim.length : Number($('jumlahTim').value);
  if (tetap && (n < 2 || n > 6)) return status('Pilih 2 sampai 6 tim.', true);
  if (calon.length < n) return status('Mahasiswa yang hadir kurang dari ' + n + ' orang.', true);
  status('');
  const sisi = WARNA.slice(0, n).map((w, i) => ({ nama: duel ? '' : tetap ? tim[i].nama : 'Tim ' + w, warna: w.toLowerCase(), anggota: tetap ? tim[i].anggota : [], skor: 0 }));
  if (duel) {
    acakUrut(undi(calon, 'battle', 2)).forEach((m, i) => sisi[i].anggota.push(m));
  } else if (!tetap) {
    acakUrut(calon).forEach((m, i) => sisi[i % n].anggota.push(m));
  }
  battle = { duel, sisi, hadiah: Number($('hadiah').value) };
  layarBattle('arena');
  if (duel) { mengacak = true; susunArena(); await kocok($('arena').querySelectorAll('.anggota button'), calon); mengacak = false; bunyiJadi(); }
  susunArena();
};
$('batalBattle').onclick = () => { if (!mengacak && (battle.sisi.every((s) => !s.skor) || confirm('Batalkan battle ini? Skornya hilang dan tidak ada poin yang diberikan.'))) layarBattle('aturBattle'); };
$('selesai').onclick = () => {
  const juara = segarkan(), menang = ikut(juara).map((m) => m.nim), kalah = battle.sisi.filter((s) => s !== juara).flatMap(ikut).map((m) => m.nim), { hadiah } = battle;
  $('juara').className = 'panggung jadi ' + juara.warna;
  $('namaJuara').textContent = juara.nama || juara.anggota[0].nama;
  $('ketJuara').textContent = '+' + hadiah + ' poin' + (juara.nama ? ' untuk ' + menang.length + ' anggota' : '');
  layarBattle('juara'); bunyiJadi();
  catat(menang, 'battle', hadiah, 'Menang battle');
  if (kalah.length) catat(kalah, 'battle', 0, 'Ikut battle');
};
$('lagi').onclick = () => layarBattle('aturBattle');
