// ---- Semua mahasiswa per tim, tanpa poin karena tampil di proyektor
function gambarOrang() {
  const semua = anggota(), tim = timTetap(semua), tanpa = semua.filter((m) => !m.catatan.tim), izin = semua.filter((m) => m.catatan.izin).length, fokus = document.activeElement?.dataset?.nim;
  if (tanpa.length) tim.push({ nama: tim.length ? 'Belum punya tim' : 'Semua mahasiswa', anggota: tanpa });
  $('jumlahHadir').textContent = hadir().length + ' hadir, ' + (semua.length - hadir().length - izin) + ' tidak hadir, ' + izin + ' izin.';
  $('semuaTim').replaceChildren(...tim.map((t) => {
    const kotak = el('div', undefined, { className: 'kartu' }), ul = el('ul');
    for (const m of t.anggota) {
      const li = el('li'), b = el('button', m.nama, { type: 'button', disabled: m.catatan.izin, onclick: () => ubahAbsen(m.nim) }), tidak = absen().has(m.nim);
      b.dataset.nim = m.nim; b.setAttribute('aria-pressed', tidak);
      if (tidak || m.catatan.izin) b.append(' ', el('small', m.catatan.izin ? 'Izin' : 'Tidak hadir'));
      li.append(b); ul.append(li);
    }
    kotak.append(el('h2', t.nama + ' (' + t.anggota.length + ')'), ul); return kotak;
  }));
  if (fokus) $('semuaTim').querySelector('[data-nim="' + CSS.escape(fokus) + '"]')?.focus();
}

$('beri').onsubmit = (e) => {
  e.preventDefault();
  const nims = [...document.querySelectorAll('#daftar input:checked')].map((i) => i.value);
  if (!nims.length) return status('Pilih mahasiswanya dulu.', true);
  const poin = Number($('jumlah').value), alasan = $('alasan').value.trim();
  document.querySelectorAll('#daftar input:checked').forEach((i) => { i.checked = false; });
  catat(nims, 'poin', poin, alasan);
};
