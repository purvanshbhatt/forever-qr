// Forever QR core: payload builders, matrix + SVG, contrast and "will this code expire?" checks. No DOM, no network.
(function (root) {
  const qrcode = typeof module !== 'undefined' ? require('./vendor/qrcode.js') : root.qrcode;
  // The library's default encoder drops non-ASCII; QR readers expect UTF-8 bytes.
  qrcode.stringToBytes = s => Array.from(new TextEncoder().encode(s));

  // ---------- Payloads ----------
  const wifiEsc = s => String(s).replace(/([\\;,:"])/g, '\\$1');
  function wifi({ ssid, password = '', auth = 'WPA', hidden = false }) {
    if (!ssid) throw new Error('Enter the network name');
    const t = auth === 'nopass' ? 'nopass' : auth;
    return `WIFI:T:${t};S:${wifiEsc(ssid)};${t === 'nopass' ? '' : `P:${wifiEsc(password)};`}${hidden ? 'H:true;' : ''};`;
  }
  const vEsc = s => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
  function vcard(c) {
    if (!c.first && !c.last && !c.org) throw new Error('Enter a name or a company');
    const L = ['BEGIN:VCARD', 'VERSION:3.0', `N:${vEsc(c.last || '')};${vEsc(c.first || '')};;;`, `FN:${vEsc([c.first, c.last].filter(Boolean).join(' ') || c.org)}`];
    if (c.org) L.push(`ORG:${vEsc(c.org)}`);
    if (c.title) L.push(`TITLE:${vEsc(c.title)}`);
    if (c.phone) L.push(`TEL;TYPE=CELL:${c.phone.replace(/[^\d+]/g, '')}`);
    if (c.email) L.push(`EMAIL:${vEsc(c.email)}`);
    if (c.url) L.push(`URL:${vEsc(normalizeUrl(c.url))}`);
    if (c.address) L.push(`ADR;TYPE=WORK:;;${vEsc(c.address)};;;;`);
    L.push('END:VCARD');
    return L.join('\r\n');
  }
  function normalizeUrl(u) {
    u = String(u).trim();
    if (!u) throw new Error('Enter a link');
    if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u;
    const p = new URL(u); // throws on garbage
    if (!/^https?:$/.test(p.protocol)) throw new Error('Use an http or https link');
    if (!p.hostname.includes('.')) throw new Error('That link has no domain');
    return u;
  }
  const email = ({ to, subject = '', body = '' }) => {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to || '')) throw new Error('Enter an email address');
    const q = [subject && 'subject=' + encodeURIComponent(subject), body && 'body=' + encodeURIComponent(body)].filter(Boolean).join('&');
    return `mailto:${to}${q ? '?' + q : ''}`;
  };
  const phoneNum = n => { const d = String(n || '').replace(/[^\d+]/g, ''); if (d.replace('+', '').length < 3) throw new Error('Enter a phone number'); return d; };
  const tel = ({ number }) => 'tel:' + phoneNum(number);
  const sms = ({ number, message = '' }) => `SMSTO:${phoneNum(number)}:${message}`;
  const text = ({ text }) => { if (!String(text || '').trim()) throw new Error('Enter some text'); return String(text); };
  const PAYLOADS = { link: ({ url }) => normalizeUrl(url), wifi, contact: vcard, text, email, phone: tel, sms };

  // ---------- Matrix + SVG ----------
  function matrix(data, ecc = 'M') {
    const q = qrcode(0, ecc);
    q.addData(data, 'Byte');
    q.make(); // throws "code length overflow" when the data does not fit
    const n = q.getModuleCount(), m = [];
    for (let r = 0; r < n; r++) { m.push([]); for (let c = 0; c < n; c++) m[r].push(q.isDark(r, c)); }
    return m;
  }
  // One path per code, horizontal runs merged, so the SVG stays small and crisp at any print size.
  function toSVG(m, { fg = '#000000', bg = '#ffffff', margin = 4 } = {}) {
    const n = m.length, size = n + margin * 2;
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n;) {
      if (!m[r][c]) { c++; continue; }
      let e = c; while (e < n && m[r][e]) e++;
      d += `M${c + margin} ${r + margin}h${e - c}v1h${c - e}z`;
      c = e;
    }
    const bgRect = bg === 'transparent' ? '' : `<rect width="${size}" height="${size}" fill="${bg}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">${bgRect}<path fill="${fg}" d="${d}"/></svg>`;
  }

  // ---------- Colour checks ----------
  const lum = hex => {
    const v = hex.replace('#', '').match(/../g).map(x => parseInt(x, 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  };
  function colorCheck(fg, bg) {
    if (bg === 'transparent') return { level: 'warn', msg: 'A transparent background only scans if whatever it is printed on is light and plain.' };
    const a = lum(fg), b = lum(bg), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (a > b) return { level: 'bad', ratio, msg: 'The dots are lighter than the background. Many phone cameras cannot read inverted codes.' };
    if (ratio < 4) return { level: 'bad', ratio, msg: `Contrast is ${ratio.toFixed(1)}:1. Make the dots darker or the background lighter (aim for 7:1 or more).` };
    if (ratio < 7) return { level: 'warn', ratio, msg: `Contrast is ${ratio.toFixed(1)}:1. It should scan, but darker dots are safer in dim light.` };
    return { level: 'ok', ratio, msg: `Contrast is ${ratio.toFixed(1)}:1. Good for print and screens.` };
  }

  // ---------- Will an existing code stop working? ----------
  // Hosts that redirect to the real destination. If the account behind them lapses, the printed code dies.
  const REDIRECT_HOSTS = ['qrco.de', 'bit.ly', 'bitly.com', 'tinyurl.com', 't.ly', 'rebrand.ly', 'ow.ly', 'is.gd', 'buff.ly', 'cutt.ly', 'shorturl.at', 'rb.gy', 'tiny.cc', 's.id', 'l.ead.me', 'qr1.be', 'me-qr.com', 'scnv.io', 'qrs.ly', 'flowcode.com', 'flow.page', 'qr.io', 'qrfy.io', 'qrco.ai', 'beaconstac.com'];
  function inspect(content) {
    const s = String(content);
    if (/^WIFI:/i.test(s)) return { kind: 'wifi', verdict: 'ok', msg: 'This is a Wi-Fi code. The network details are stored in the code itself, so it never expires. It stops working only if you change the network name or password.' };
    if (/^BEGIN:VCARD/i.test(s)) return { kind: 'contact', verdict: 'ok', msg: 'This is a contact card stored in the code itself. It never expires.' };
    if (/^(mailto|tel|smsto|sms):/i.test(s)) return { kind: 'message', verdict: 'ok', msg: 'This code holds the address or number itself. It never expires.' };
    let u; try { u = new URL(s); } catch { return { kind: 'text', verdict: 'ok', msg: 'This code holds plain text stored in the code itself. It never expires.' }; }
    if (!/^https?:$/.test(u.protocol)) return { kind: 'other', verdict: 'ok', msg: `This code holds a ${u.protocol.replace(':', '')} link.` };
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    const known = REDIRECT_HOSTS.find(h => host === h || host.endsWith('.' + h));
    if (known) return { kind: 'link', verdict: 'risk', host, msg: `This code points to ${host}, a redirect or short-link service, not to the final page. If the account behind it ends, every printed copy stops working. Make a permanent code that points straight to your real page.` };
    const shortPath = /^\/[A-Za-z0-9_-]{3,10}\/?$/.test(u.pathname) && !u.search && host.split('.').length <= 2 && host.length <= 12;
    if (shortPath) return { kind: 'link', verdict: 'maybe', host, msg: `This looks like a short link (${host}${u.pathname}). Short links redirect somewhere else; if that service stops, the code stops. Open it once to see where it lands, then make a code that points there directly.` };
    return { kind: 'link', verdict: 'ok', host, msg: `This code points straight to ${host}. It keeps working as long as that page exists.` };
  }

  // Rule of thumb used by print shops: scanning distance is about 10 times the code's width.
  const scanDistanceCm = widthCm => Math.round(widthCm * 10);

  const FQ = { PAYLOADS, normalizeUrl, wifi, vcard, matrix, toSVG, colorCheck, inspect, scanDistanceCm, REDIRECT_HOSTS };
  if (typeof module !== 'undefined') module.exports = FQ; else root.FQ = FQ;
})(this);
