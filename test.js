// Run: node test.js
const assert = require('node:assert/strict');
const FQ = require('./lib.js');
const jsQR = require('./vendor/jsQR.js');

// Render a matrix to RGBA pixels and read it back the way a phone would.
function roundTrip(data, ecc = 'M') {
  const m = FQ.matrix(data, ecc), scale = 4, margin = 4, n = m.length, size = (n + margin * 2) * scale;
  const px = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c])
    for (let y = 0; y < scale; y++) for (let x = 0; x < scale; x++) {
      const i = (((r + margin) * scale + y) * size + (c + margin) * scale + x) * 4;
      px[i] = px[i + 1] = px[i + 2] = 0;
    }
  const out = jsQR(px, size, size);
  assert.ok(out, 'code did not decode: ' + data);
  return out.data;
}

// Every payload type survives encode -> decode, including non-ASCII text
assert.equal(roundTrip('https://example.com/menu'), 'https://example.com/menu');
assert.equal(roundTrip('Café menu, prices in €, 日本語'), 'Café menu, prices in €, 日本語');
const w = FQ.wifi({ ssid: 'Cafe;Guest', password: 'pa:ss"1', auth: 'WPA' });
assert.equal(w, 'WIFI:T:WPA;S:Cafe\\;Guest;P:pa\\:ss\\"1;;');
assert.equal(roundTrip(w, 'Q'), w);
assert.equal(FQ.wifi({ ssid: 'Open', auth: 'nopass', hidden: true }), 'WIFI:T:nopass;S:Open;H:true;;');
const v = FQ.vcard({ first: 'Ana', last: 'Ruiz', org: 'Ruiz, Co', phone: '+1 (555) 010-2000', email: 'ana@example.com', url: 'example.com' });
assert.match(v, /^BEGIN:VCARD\r\nVERSION:3.0\r\nN:Ruiz;Ana;;;\r\nFN:Ana Ruiz\r\nORG:Ruiz\\, Co\r\nTEL;TYPE=CELL:\+15550102000\r\nEMAIL:ana@example.com\r\nURL:https:\/\/example.com\r\nEND:VCARD$/);
assert.equal(roundTrip(v), v);
assert.equal(FQ.PAYLOADS.email({ to: 'a@b.co', subject: 'Hi there' }), 'mailto:a@b.co?subject=Hi%20there');
assert.equal(FQ.PAYLOADS.sms({ number: '+1 555 0100', message: 'Table 4' }), 'SMSTO:+15550100:Table 4');
assert.throws(() => FQ.normalizeUrl('javascript:alert(1)'), /http/);
assert.throws(() => FQ.normalizeUrl('localhost'), /domain/);
assert.equal(FQ.normalizeUrl('example.com/a'), 'https://example.com/a');
assert.throws(() => FQ.matrix('x'.repeat(3000), 'H'), /overflow/i);

// SVG is valid-looking and scales with the matrix
const svg = FQ.toSVG(FQ.matrix('hello'), { fg: '#112233' });
assert.match(svg, /^<svg[^>]+viewBox="0 0 29 29"/);
assert.match(svg, /fill="#112233"/);

// Colour checks
assert.equal(FQ.colorCheck('#000000', '#ffffff').level, 'ok');
assert.equal(FQ.colorCheck('#ffffff', '#000000').level, 'bad');
assert.equal(FQ.colorCheck('#9a9a9a', '#ffffff').level, 'bad');

// Expiry checks
assert.equal(FQ.inspect('https://qrco.de/bfXyZ1').verdict, 'risk');
assert.equal(FQ.inspect('https://www.bit.ly/abc').verdict, 'risk');
assert.equal(FQ.inspect('https://go.example/aB3dE').verdict, 'maybe');
assert.equal(FQ.inspect('https://myrestaurant.com/menu/dinner').verdict, 'ok');
assert.equal(FQ.inspect(w).kind, 'wifi');
assert.equal(FQ.inspect(v).kind, 'contact');
assert.equal(FQ.scanDistanceCm(2.5), 25);
console.log('all tests pass');
