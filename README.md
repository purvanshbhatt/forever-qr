# Forever QR

QR codes that never expire.

**Live:** https://forever-qr.vercel.app

**For:** Small businesses, restaurants, Airbnb hosts and anyone printing a QR code.

## Why it exists

Many "free" QR sites make dynamic codes that point at their own short link and stop working when a trial ends, after you have printed them. Forever QR stores your link, Wi-Fi or contact card in the code itself, so there is nothing to switch off.

## Features

- Static QR codes for links, Wi-Fi, contact cards (vCard), text, email, calls and SMS
- Print-ready SVG and PNG up to 4096 px, plus a printable table card with a headline
- Contrast check that warns before you print a code phones can't read
- "Check an old code": decode a photo of any QR code and see whether it depends on a redirect service that can switch it off
- Five landing pages: link, Wi-Fi, contact, menu, expired-code checker

## Private by design

Everything runs in your browser. Every page ships a Content-Security-Policy with `connect-src 'none'`, so the browser itself refuses to send anything to a server. You can check it in DevTools under Network. No account, cookies, analytics or ads.

## Run, test, build

```
node test.js     # core logic tests
node build.js    # builds dist/ (BASE=https://your.domain node build.js for your own domain)
cd dist && python3 -m http.server 8000
```

No npm dependencies. `lib.js` holds the logic (tested in `test.js`), `assets/app.js` the interface, `src/` the page markup, and `scaffold.js` generates every page with its SEO tags, sitemap, robots.txt and llms.txt. The build fails if a page breaks the SEO rules (one H1, title of 65 characters or less, description of 160 or less).

## Deploy

Import the repo in Vercel; `vercel.json` already holds the build command, output folder and security headers. On Cloudflare Pages, set build command `node build.js`, output directory `dist`, and copy the headers from `vercel.json` into a `_headers` file.

## Credits

Made by [Purvansh Bhatt](https://purvanshbhatt.github.io/). If it helped you, [buy me a coffee](https://buymeacoffee.com/purvanshbhatt).

Font: self-hosted under the SIL Open Font License (`assets/FONT-LICENSE.txt`). Bundled libraries: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT) and [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0), licenses in `vendor/`.

MIT licensed.
