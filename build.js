// Builds the site into dist/. Run: node build.js   (BASE=https://your.domain node build.js)
const fs = require('fs'), path = require('path');
const { build } = require('./scaffold.js');
const TOOL = fs.readFileSync(path.join(__dirname, 'src/tool.html'), 'utf8');

const WHY = `<section class="sec"><div class="wrap">
  <h2>Why "free" QR codes stop working</h2>
  <p class="lede">Most free QR sites make a dynamic code. It doesn't hold your link. It holds their short link, which forwards to yours, and the forwarding stops when a trial ends or a plan lapses. The menus, flyers and business cards you printed stop working with it.</p>
  <table class="compare"><thead><tr><th></th><th>Forever QR</th><th>Typical "free" QR site</th></tr></thead><tbody>
    <tr><td>What the code holds</td><td>Your link, Wi-Fi or contact, in the pattern itself</td><td>The site's short link, which forwards to yours</td></tr>
    <tr><td>Stops working when</td><td>Never, unless your own page goes away</td><td>A trial ends or a subscription lapses</td></tr>
    <tr><td>Account</td><td>None</td><td>Usually required</td></tr>
    <tr><td>Tracks who scans</td><td>No</td><td>Usually, which is how scan stats work</td></tr>
    <tr><td>Print file</td><td>SVG vector at any size, plus a table card</td><td>Often PNG only on free plans</td></tr>
  </tbody></table>
  <p class="note" style="margin-top:12px">The one thing a dynamic code offers is changing the link after printing. If you need that, point your Forever QR code at a page you own, and change what that page says.</p>
</div></section>
<section class="sec"><div class="wrap">
  <h2>Three steps, nothing to sign up for</h2>
  <ol class="steps">
    <li><h3>Pick what it opens</h3><p>A link, your Wi-Fi, a contact card, a phone number or a message.</p></li>
    <li><h3>Check the colours</h3><p>The contrast check warns you before you print a code phones can't read.</p></li>
    <li><h3>Download or print</h3><p>SVG for printers, PNG for screens, or a ready table card with a headline.</p></li>
  </ol>
</div></section>
<section class="sec"><div class="wrap"><h2>Questions</h2><div class="prose">{{FAQ}}</div></div></section>`;

const FAQ_BASE = [
  ['Do these QR codes expire?', 'No. Your link, Wi-Fi details or contact card are stored in the pattern itself, with no forwarding service in between, so there is nothing to switch off. A link code stops working only if the page it points to goes away.'],
  ['Is it really free?', 'Yes, with no account, no limits and no watermark. It is funded by people who buy the author a coffee.'],
  ['Do you see what I put in the code?', 'No. The code is made in your browser and the page is not allowed to send anything over the network. You can check it in your browser\'s developer tools.'],
  ['How big should I print it?', 'At least 2 cm (0.8 in) wide for a table or a business card. A rule of thumb is that a code scans from about ten times its width, so a poster read from 2 m away needs a code about 20 cm wide.'],
];
// Page-specific answers, so each landing page answers its own search on its own (and isn't a near-copy of the home page).
const ANSWERS = {
  'wifi-qr-code': `<section class="sec"><div class="wrap"><div class="prose">
  <h2>How does a Wi-Fi QR code work?</h2>
  <p>It stores the network name, password and security type as plain text in a standard format that phone cameras recognise, for example <code>WIFI:T:WPA;S:CafeGuest;P:your-password;;</code>. Scanning it with the camera on an iPhone or Android phone offers to join the network. There is no link and no server, so the code works offline and never expires. It stops working only if you change the network name or password.</p>
  <h2>Where to put it, and how big</h2>
  <ul>
    <li><strong>Guest room or rental:</strong> a framed card by the bed or on the fridge, about 4 cm wide, scans from around 40 cm.</li>
    <li><strong>Café or shop counter:</strong> a table tent or counter sign, 5 to 6 cm wide.</li>
    <li><strong>Office reception:</strong> on the visitor badge sheet, so guests never ask for the password.</li>
  </ul>
  <p>Rule of thumb: a code scans from about ten times its width. Use a guest network if you have one, so visitors never get your main password.</p>
</div></div></section>`,
  'vcard-qr-code': `<section class="sec"><div class="wrap"><div class="prose">
  <h2>What happens when someone scans a contact QR code?</h2>
  <p>Their phone opens a new contact card with your details already filled in, and they tap Save. The details are stored in the code itself as a vCard, the same format phones use to share contacts, so no app or website is involved and the code never expires.</p>
  <h2>What to include</h2>
  <ul>
    <li>Name, job title and company</li>
    <li>One phone number and one email address</li>
    <li>Your website or LinkedIn page</li>
  </ul>
  <p>Every extra field makes the code denser and harder to scan when it's printed small. On a standard business card, keep to the essentials and print the code at least 2.5 cm wide. If your phone number or email changes, make a new code; there's no link to update.</p>
</div></div></section>`,
  'menu-qr-code': `<section class="sec"><div class="wrap"><div class="prose">
  <h2>How do I make a restaurant menu QR code that won't expire?</h2>
  <p>Put your menu at a web address you control: a page on your own website, a publicly shared PDF in your cloud drive, or your online ordering page. Paste that address here and download the SVG for printing. The code holds your address directly, with no redirect service in between, so it keeps working for as long as that address does.</p>
  <h2>Changing the menu without reprinting</h2>
  <p>Update what lives at the address, not the code. Edit the menu page on your website, or upload a new version of the PDF in a way that keeps the same share link; most cloud drives let you upload a new version of a file without changing its link.</p>
  <h2>Print sizes</h2>
  <table class="compare"><thead><tr><th>Where</th><th>Code width</th><th>Scans from about</th></tr></thead><tbody>
    <tr><td>Table tent or card</td><td>3 to 4 cm</td><td>30 to 40 cm</td></tr>
    <tr><td>Counter sign</td><td>5 cm</td><td>50 cm</td></tr>
    <tr><td>Window or door poster</td><td>10 cm or more</td><td>1 metre or more</td></tr>
  </tbody></table>
</div></div></section>`,
  'qr-code-expired': `<section class="sec"><div class="wrap"><div class="prose">
  <h2>Why did my QR code stop working?</h2>
  <p>Most often because it was a "dynamic" code. A dynamic code doesn't hold your website address. It holds a short link owned by the QR company, which forwards people to your site. When a free trial or subscription ends, the company can stop forwarding, so every printed copy stops working at once. Less often, the website it points to has moved, or the print is too small, damaged or low in contrast to scan.</p>
  <h2>Static or dynamic: how to tell</h2>
  <table class="compare"><thead><tr><th></th><th>Static code</th><th>Dynamic code</th></tr></thead><tbody>
    <tr><td>What's inside</td><td>Your address, Wi-Fi details or contact card</td><td>A short link on the QR company's domain</td></tr>
    <tr><td>Can it be switched off?</td><td>No</td><td>Yes, by whoever owns the short link</td></tr>
    <tr><td>Can you change where it goes?</td><td>No, make a new code</td><td>Yes, while you keep paying</td></tr>
    <tr><td>Scan tracking</td><td>No</td><td>Yes</td></tr>
  </tbody></table>
  <p>Drop a photo of your code in the checker above. If it reads a short link from a redirect service, it depends on that company. Your options then are to renew, or to print a static code that points straight at your own site.</p>
</div></div></section>`,
};

const page = (slug, nav, preset, title, desc, h1, lede, faq) => ({ slug, nav, preset, title, desc, faq,
  body: TOOL.replace('{{H1}}', h1).replace('{{LEDE}}', lede) + (ANSWERS[slug] || '') + WHY });

build({
  root: __dirname, name: 'Forever QR', slug: 'forever-qr', themeColor: '#2e4bff', category: 'UtilitiesApplication',
  scripts: ['vendor/qrcode.js', 'lib.js', 'assets/app.js'],
  logo: '<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" rx="7" fill="#2e4bff"/><path d="M6 6h7v7H6zM15 6h7v7h-7zM6 15h7v7H6z" fill="none" stroke="#fff" stroke-width="2"/><path d="M16 16h2v2h-2zM20 20h2v2h-2zM16 20h2v2h-2zM20 16h2v2h-2z" fill="#fff"/></svg>',
  llms: 'Forever QR makes static QR codes for links, Wi-Fi, contact cards, text, email, calls and SMS that never expire because the content is stored in the code itself, not behind a redirect. It exports SVG and PNG, prints table cards, and checks an existing QR code image to tell you whether it depends on a redirect service that can stop working.',
  privacy: 'Images you check are decoded on your device too.',
  pages: [
    page('', 'Link', 'link', 'Free QR Code Generator That Never Expires | Forever QR',
      'Make QR codes that never stop working: links, Wi-Fi, contact cards. No sign-up, no tracking, no trial. Print-ready SVG and PNG, made in your browser.',
      'QR codes that never expire', 'Free QR codes for links, Wi-Fi and contact cards that keep working for as long as the paper they\'re printed on. No account, no trial and no tracking.', FAQ_BASE),
    page('wifi-qr-code', 'Wi-Fi', 'wifi', 'Wi-Fi QR Code Generator for Guests | Forever QR',
      'Make a Wi-Fi QR code guests scan to join your network without typing the password. Free, never expires, and the password never leaves your device.',
      'Wi-Fi QR code for your guests', 'Guests point their camera at the card and they\'re online. Print it for your café, Airbnb, office or living room. Your password is never sent anywhere.',
      [['Does a Wi-Fi QR code work on iPhone and Android?', 'Yes. The camera apps on current iPhones and Android phones recognise Wi-Fi codes and offer to join the network.'], ['What happens if I change my Wi-Fi password?', 'The old code will try the old password, so make a new code. It takes a few seconds.'], ...FAQ_BASE.slice(1, 3)]),
    page('vcard-qr-code', 'Contact', 'contact', 'Contact QR Code (vCard) for Business Cards | Forever QR',
      'Put a contact QR code on your business card. Scanning it saves your name, phone and email, with no app and no link that can break. Free, no sign-up.',
      'Contact QR code for business cards', 'People scan it and save your name, number, email and website in one tap. Everything is stored in the code itself, so it works long after a link would have expired.',
      [['What is a vCard QR code?', 'It holds your contact details in the standard vCard format that phones read. Scanning it opens a "save contact" screen.'], ['Will it work if I change jobs?', 'The card keeps the details you put in it. If they change, make a new code.'], ...FAQ_BASE.slice(1, 4)]),
    page('menu-qr-code', 'Menu', 'menu', 'Restaurant Menu QR Code, Free Forever | Forever QR',
      'Make a QR code for your restaurant menu that never expires and doesn\'t track your diners. Print table cards in minutes. Free, no account, no trial.',
      'Menu QR codes that won\'t die on your tables', 'Link the code to your menu page, add a headline and print table cards. No trial that switches your menus off three weeks after you print them.',
      [['Can I change my menu without reprinting?', 'Yes. Point the code at a menu page on your own website, then update that page whenever the menu changes. The code stays the same.'], ['Should I link to a PDF?', 'A web page works better on phones. If you use a PDF, keep the same file address when you replace it.'], ...FAQ_BASE]),
    page('qr-code-expired', 'Check an old code', 'check', 'QR Code Stopped Working? Check If It Will Expire | Forever QR',
      'Upload a photo of any QR code to see whether it depends on a redirect service that can switch it off, then make a permanent replacement. Checked on your device.',
      'Will your QR code stop working?', 'Drop in a photo or screenshot of a QR code you already printed. You\'ll see what it really holds, whether it depends on a service that can switch it off, and how to replace it with one that can\'t.',
      [['Why did my QR code stop working?', 'It was almost certainly a dynamic code: it pointed to the generator\'s short link, and the forwarding stopped when the free trial or subscription ended.'], ['Can I fix a code I already printed?', 'Not the printed copies, because the pattern points at the other company\'s link. Make a permanent code that points straight to your page, and reprint.'], ['Is my image uploaded?', 'No. The image is decoded in your browser and never leaves your device.']]),
  ],
});
