// ---- Timer di semua layar. Dihitung dari jam, jadi tetap tepat walau tab sempat di latar.
let akhirTimer = 0, sisaTimer = 0, detikTimer, denyutTimer;
const teksTimer = (ms) => { const d = Math.ceil(ms / 1000); return Math.floor(d / 60) + ':' + String(d % 60).padStart(2, '0'); };
function gambarTimer() {
  const jalan = !!akhirTimer, sisa = jalan ? Math.max(0, akhirTimer - Date.now()) : sisaTimer, detik = Math.ceil(sisa / 1000);
  if (jalan && detik !== detikTimer) {
    detikTimer = detik;
    if (!detik) { berhentiTimer(0); $('timer').hidden = false; $('panelHabis').hidden = false; for (const i of [0, .35, .7]) nada(880, .3, i, .2); return; }
    if (detik <= 5) nada(520, .08);
  }
  $('angkaTimer').textContent = teksTimer(sisa); $('timer').classList.toggle('genting', jalan && detik <= 10);
  $('tombolTimer').textContent = jalan || sisa ? 'Timer ' + teksTimer(sisa) : 'Timer';
  $('jedaTimer').hidden = !jalan && !sisa; $('jedaTimer').textContent = jalan ? 'Jeda' : 'Lanjut'; $('hapusTimer').hidden = $('jedaTimer').hidden;
}
function berhentiTimer(sisa) { clearInterval(denyutTimer); akhirTimer = 0; sisaTimer = sisa; gambarTimer(); }
function mulaiTimer(ms) { clearInterval(denyutTimer); $('panelHabis').hidden = true; detikTimer = undefined; akhirTimer = Date.now() + ms; denyutTimer = setInterval(gambarTimer, 200); gambarTimer(); }
$('tombolTimer').onclick = () => { $('timer').hidden = !$('timer').hidden; $('tombolTimer').setAttribute('aria-expanded', !$('timer').hidden); $('panelHabis').hidden = true; };
$('tutupTimer').onclick = () => { $('tombolTimer').click(); $('tombolTimer').focus(); };
$('pilihTimer').onclick = (e) => { const d = Number(e.target.dataset.detik); if (d) mulaiTimer(d * 1000); };
$('menitTimer').onsubmit = (e) => { e.preventDefault(); mulaiTimer($('isiMenit').value * 60000); };
$('jedaTimer').onclick = () => (akhirTimer ? berhentiTimer(Math.max(0, akhirTimer - Date.now())) : mulaiTimer(sisaTimer));
$('hapusTimer').onclick = () => { $('panelHabis').hidden = true; berhentiTimer(0); };
