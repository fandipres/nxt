// Yang terpilih tetap di panggung sampai semuanya dinilai. sekarang = jumlah yang belum dinilai.
// Poinnya diatur di samping panggung dan diingat di browser ini.
const isianPoin = (id) => { const n = $(id).valueAsNumber; return Number.isInteger(n) && n >= 1 && n <= 100 ? n : Number($(id).defaultValue); };
const tombolPoin = () => [['Benar +' + isianPoin('poinBenar'), isianPoin('poinBenar'), 'Menjawab benar'], ['Menjawab +' + isianPoin('poinJawab'), isianPoin('poinJawab'), 'Menjawab'], ['Lewati', 0, 'Lewat'], ['Tidak hadir']];
for (const id of ['poinBenar', 'poinJawab']) {
  $(id).value = localStorage.getItem('nxt_' + id) || $(id).defaultValue;
  $(id).onchange = () => { $(id).value = isianPoin(id); localStorage.setItem('nxt_' + id, $(id).value); };
}
let audio;
function nada(frek, lama, tunda = 0, keras = .08) {
  if (!$('suara').checked) return;
  audio ??= new AudioContext();
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + tunda;
  o.type = 'triangle'; o.frequency.value = frek;
  g.gain.setValueAtTime(keras, t); g.gain.exponentialRampToValueAtTime(.001, t + lama);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + lama);
}
const bunyiJadi = () => { nada(660, .25, 0, .15); nada(990, .5, .12, .15); };
$('suara').checked = localStorage.getItem('nxt_suara') !== 'mati';
$('suara').onchange = () => localStorage.setItem('nxt_suara', $('suara').checked ? 'nyala' : 'mati');

function bersihPanggung(teks) {
  sekarang = 0; $('terpilih').className = 'terpilih'; $('terpilih').replaceChildren(el('p', teks, { className: 'raksasa' }));
  $('mulai').hidden = false; $('panggung').className = 'panggung biru';
}
async function kocok(tempat, calon, jeda = 50) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (; jeda < 380; jeda *= 1.13) { for (const t of tempat) t.textContent = calon[Math.floor(Math.random() * calon.length)].nama; nada(520, .05); await tunggu(jeda); }
}

$('mulai').onclick = async () => {
  const calon = hadir();
  if (!calon.length) return bersihPanggung('Tidak ada nama tersisa');
  const pilihan = undi(calon, 'giliran', Number(document.querySelector('[name=jumlahNama]:checked').value), $('seluruhPertemuan').checked, terakhir);
  const nama = pilihan.map(() => el('p', '', { className: 'raksasa' })), kotak = nama.map((p) => { const d = el('div'); d.append(p); return d; });
  mengacak = true; sekarang = pilihan.length; $('mulai').hidden = true; $('kelas').disabled = true; $('panggung').className = 'panggung biru';
  $('terpilih').setAttribute('aria-live', 'off');
  $('terpilih').className = 'terpilih' + (pilihan.length > 1 ? ' banyak' : '');
  $('terpilih').replaceChildren(...kotak);
  for (let i = 0; i < pilihan.length; i++) {
    await kocok(nama.slice(i), calon, i ? 270 : 50);
    nama[i].textContent = pilihan[i].nama; nama[i].classList.add('pas');
    bunyiJadi();
  }
  $('terpilih').setAttribute('aria-live', 'polite');
  pilihan.forEach((m, i) => kotak[i].append(tombolNilai(m)));
  terakhir = pilihan.at(-1).nim;
  $('panggung').className = 'panggung langit jadi'; $('kelas').disabled = !!battle; mengacak = false;
};
function tombolNilai(m) {
  const deret = el('div', undefined, { className: 'deret' });
  deret.append(...tombolPoin().map(([teks, poin, alasan]) => {
    const b = el('button', teks, { type: 'button', className: poin ? '' : 'tepi' });
    b.setAttribute('aria-label', teks + ', ' + m.nama);
    b.onclick = () => {
      deret.replaceWith(el('p', poin ? '+' + poin : alasan ? 'Dilewati' : 'Tidak hadir', { className: 'sedang' }));
      if (!--sekarang) { $('mulai').hidden = false; $('mulai').focus(); }
      if (alasan) catat([m.nim], 'giliran', poin, alasan); else if (!absen().has(m.nim)) ubahAbsen(m.nim);
    };
    return b;
  }));
  return deret;
}
// Pintasan: Spasi mengacak, 1 sampai 4 menekan tombol nilai untuk nama pertama yang belum dinilai.
addEventListener('keydown', (e) => {
  if (!data || $('isi').hidden || $('acak').hidden || $('kode').open || mengacak || e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.target.closest('input:not([type=radio], [type=checkbox]), select, textarea')) return;
  const tombol = e.key === ' ' ? !e.target.closest('button, a, input, summary') && !$('mulai').hidden && $('mulai') : /^[1-4]$/.test(e.key) && $('terpilih').querySelectorAll('.deret button')[e.key - 1];
  if (tombol) { e.preventDefault(); tombol.click(); }
});
// Tanpa jumlah giliran per orang, karena tampil di proyektor.
function gambarTerpilih() {
  const semua = anggota(), hari = majuHariIni('giliran'), sudah = new Set(hari.map((t) => t.nim)), belum = semua.filter((m) => !m.catatan.giliran);
  $('jumlahMaju').textContent = hadir().filter((m) => sudah.has(m.nim)).length + ' dari ' + hadir().length + ' yang hadir.';
  $('sudahMaju').replaceChildren(...hari.map((t, i) => {
    const li = el('li'); li.append(el('b', String(i + 1)), el('span', semua.find((m) => m.nim === t.nim)?.nama || t.nim), el('small', t.poin ? '+' + t.poin : '')); return li;
  }).reverse());
  $('jumlahBelum').textContent = 'Belum pernah maju di semua pertemuan (' + belum.length + ')';
  $('belumMaju').textContent = belum.map((m) => m.nama).join(', ') || 'Semua sudah pernah maju.';
}
$('hadirkan').onclick = () => { location.hash = '#/orang'; };
