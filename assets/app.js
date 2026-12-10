{
const $ = s => document.querySelector(s);
const val = id => ($('#' + id) || {}).value || '';
const BASE = document.querySelector('script[src$="lib.js"]').src.replace(/lib\.js$/, '');
let mode = 'link', lastMatrix = null;

const COLLECT = {
  link: () => ({ url: val('l-url') }),
  wifi: () => ({ ssid: val('w-ssid'), password: val('w-pass'), auth: val('w-auth'), hidden: $('#w-hidden').checked }),
  contact: () => ({ first: val('c-first'), last: val('c-last'), org: val('c-org'), title: val('c-title'), phone: val('c-phone'), email: val('c-email'), url: val('c-url'), address: val('c-address') }),
  text: () => ({ text: val('t-text') }),
  email: () => ({ to: val('e-to'), subject: val('e-subj'), body: val('e-body') }),
  phone: () => ({ number: val('p-num') }),
  sms: () => ({ number: val('s-num'), message: val('s-msg') }),
};
const TITLES = { link: 'Scan to visit us', wifi: 'Free Wi-Fi', contact: 'Save my contact', text: 'Scan me', email: 'Email us', phone: 'Call us', sms: 'Text us' };

function setMode(m, keepTitle) {
  mode = m;
  for (const b of document.querySelectorAll('.modes button')) b.setAttribute('aria-pressed', String(b.dataset.mode === m));
  for (const p of document.querySelectorAll('[data-panel]')) p.hidden = p.dataset.panel !== m;
  $('.qr-app').classList.toggle('checking', m === 'check');
  if (!keepTitle && TITLES[m]) $('#card-title').value = TITLES[m];
  render();
}

function render() {
  if (mode === 'check') return;
  const st = $('#status'), qr = $('#qr');
  try {
    const data = FQ.PAYLOADS[mode](COLLECT[mode]());
    lastMatrix = FQ.matrix(data, val('ecc'));
    qr.innerHTML = FQ.toSVG(lastMatrix, { fg: val('fg'), bg: val('bg') });
    qr.classList.remove('broken');
    const c = FQ.colorCheck(val('fg'), val('bg'));
    st.className = 'status ' + c.level;
    st.textContent = (c.level === 'ok' ? 'Permanent code: everything it needs is stored in the pattern itself. ' : '') + c.msg;
    $('#card-sub').textContent = mode === 'wifi' ? `Network: ${val('w-ssid')}${val('w-auth') === 'nopass' ? '' : `   Password: ${val('w-pass')}`}` : '';
    const n = lastMatrix.length + 8;
    $('#size-tip').textContent = `Print it at least 2 cm (0.8 in) wide; at that size it scans from about ${FQ.scanDistanceCm(2)} cm. For a poster read from 2 m away, make it about 20 cm wide. This code is ${n} × ${n} modules.`;
    for (const b of ['#dl-svg', '#dl-png', '#print']) $(b).disabled = false;
  } catch (e) {
    lastMatrix = null;
    qr.classList.add('broken');
    st.className = 'status bad';
    st.textContent = /overflow/i.test(e.message) ? 'That is too much to fit in one code. Shorten it, or lower the damage tolerance.' : e.message;
    for (const b of ['#dl-svg', '#dl-png', '#print']) $(b).disabled = true;
  }
}

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
$('#dl-svg').addEventListener('click', () => lastMatrix && download(new Blob([FQ.toSVG(lastMatrix, { fg: val('fg'), bg: val('bg') })], { type: 'image/svg+xml' }), `qr-${mode}.svg`));
$('#dl-png').addEventListener('click', () => {
  if (!lastMatrix) return;
  const n = lastMatrix.length, margin = 4, size = +val('px'), scale = Math.floor(size / (n + margin * 2)), off = Math.floor((size - scale * n) / 2);
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const g = cv.getContext('2d');
  g.fillStyle = val('bg'); g.fillRect(0, 0, size, size);
  g.fillStyle = val('fg');
  lastMatrix.forEach((row, r) => row.forEach((on, c) => on && g.fillRect(off + c * scale, off + r * scale, scale, scale)));
  cv.toBlob(b => download(b, `qr-${mode}-${size}px.png`), 'image/png');
});
$('#print').addEventListener('click', () => window.print());

for (const b of document.querySelectorAll('.modes button')) b.addEventListener('click', () => setMode(b.dataset.mode));
document.querySelector('.panels').addEventListener('input', render);
for (const id of ['#fg', '#bg', '#ecc']) $(id).addEventListener('input', render);

// ---- Check an existing code: decode the image locally, then say whether it can expire ----
let jsqr;
const loadJsQR = () => jsqr || (jsqr = new Promise((res, rej) => {
  const s = document.createElement('script'); s.src = BASE + 'vendor/jsQR.js';
  s.onload = () => res(window.jsQR); s.onerror = () => rej(new Error('Could not load the QR reader'));
  document.body.append(s);
}));
async function check(file) {
  const out = $('#ck-out');
  // Some phones report no type for camera files, so only reject what is clearly not an image.
  if (!file || (file.type && !file.type.startsWith('image/'))) { out.innerHTML = '<p class="warn">Choose an image file (a photo or screenshot of the code).</p>'; return; }
  out.innerHTML = '<p class="note">Reading the code…</p>';
  try {
    const [read, bmp] = await Promise.all([loadJsQR(), createImageBitmap(file)]);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0, cv.width, cv.height);
    const res = read(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height);
    if (!res) { out.innerHTML = '<p class="warn">No QR code found. Try a sharper, straight-on photo where the whole code is visible.</p>'; return; }
    const v = FQ.inspect(res.data);
    out.innerHTML = '';
    const box = document.createElement('div'); box.className = v.verdict === 'ok' ? 'ok' : 'warn';
    const h = document.createElement('strong'); h.textContent = v.verdict === 'risk' ? 'This code can stop working' : v.verdict === 'maybe' ? 'This code may stop working' : 'This code will keep working';
    const p = document.createElement('p'); p.textContent = v.msg; p.style.margin = '6px 0 0';
    const pre = document.createElement('pre'); pre.className = 'decoded'; pre.textContent = res.data;
    box.append(h, p); out.append(box, pre);
    if (v.kind === 'link') {
      const b = document.createElement('button'); b.className = 'btn pri'; b.type = 'button';
      b.textContent = v.verdict === 'ok' ? 'Make a copy of this code' : 'Make a permanent replacement';
      b.addEventListener('click', () => {
        $('#l-url').value = res.data; setMode('link');
        if (v.verdict !== 'ok') { $('#status').className = 'status warn'; $('#status').textContent = 'Replace the short link above with the address it really opens, then download your permanent code.'; $('#l-url').select(); }
      });
      out.append(b);
    }
  } catch (e) { out.innerHTML = ''; const p = document.createElement('p'); p.className = 'warn'; p.textContent = 'Could not read that image: ' + e.message; out.append(p); }
}
$('#ck-file').addEventListener('change', e => { check(e.target.files[0]); e.target.value = ''; });
const drop = $('#ck-drop');
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); check(e.dataTransfer.files[0]); });

// Page presets: each landing page opens the tool in its own mode.
const preset = document.body.dataset.preset || 'link';
if (preset === 'menu') { $('#l-url').value = 'https://example.com/menu'; setMode('link'); $('#card-title').value = 'Scan for our menu'; }
else setMode(preset);
}
