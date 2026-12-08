// Render aset brand (OG image, ikon PNG, favicon.ico) dari scripts/*.html lewat Edge/Chrome headless.
// Pakai: node scripts/render-brand-assets.mjs   (set BROWSER=<path> bila bukan Edge default Windows)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const browser = [
  process.env.BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => p && existsSync(p));
if (!browser) throw new Error('Edge/Chrome tidak ditemukan; set BROWSER.');

const profile = mkdtempSync(join(tmpdir(), 'brand-'));

function shot(html, query, out, w, h, transparent = false) {
  const url = pathToFileURL(join(root, 'scripts', html)).href + query;
  execFileSync(browser, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--allow-file-access-from-files',
    `--user-data-dir=${profile}`,
    '--force-device-scale-factor=1',
    ...(transparent ? ['--default-background-color=00000000'] : []),
    `--window-size=${w},${h}`,
    '--virtual-time-budget=3000',
    `--screenshot=${join(root, 'public', out)}`,
    url,
  ], { stdio: 'ignore' });
  console.log('✓', out);
}

try {
  shot('og-image.html', '', 'og-image.png', 1200, 630);
  shot('icon.html', '', 'apple-touch-icon.png', 180, 180);
  shot('icon.html', '', 'icon-192.png', 192, 192);
  shot('icon.html', '', 'icon-512.png', 512, 512);
  shot('icon.html', '?bg=none&glyph=100%25', 'favicon-32.png', 32, 32, true);

  // favicon.ico = header ICONDIR + 1 entri berisi PNG 32x32 mentah.
  const png = readFileSync(join(root, 'public', 'favicon-32.png'));
  const head = Buffer.alloc(22);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4);
  head.writeUInt8(32, 6); head.writeUInt8(32, 7);
  head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12);
  head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18);
  writeFileSync(join(root, 'public', 'favicon.ico'), Buffer.concat([head, png]));
  console.log('✓ favicon.ico');
} finally {
  rmSync(profile, { recursive: true, force: true });
}
