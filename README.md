# My Life in Weeks

[weeks.syahravi.id](https://weeks.syahravi.id): ubah tanggal lahir jadi grid minggu hidup, lalu unduh sebagai wallpaper PNG untuk HP dan desktop. Semua proses lokal di browser. Spesifikasi: `PRD-my-life-in-weeks.md`.

Stack: Astro (statis) + React 19, Tailwind v4, Cloudflare Workers static assets.

## Perintah

| Perintah          | Fungsi                          |
| :---------------- | :------------------------------ |
| `pnpm install`    | Pasang dependensi               |
| `pnpm dev`        | Dev server di `localhost:4321`  |
| `pnpm build`      | Build ke `./dist/`              |
| `pnpm test`       | Vitest (`weeks.ts`, `layout.ts`) |
| `pnpm typecheck`  | `tsc --noEmit`                  |

## Aset brand untuk sosmed

`public/og-image.png` (1200×630), `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `favicon-32.png`, dan `favicon.ico` dirender dari `scripts/og-image.html` dan `scripts/icon.html` (memakai `tokens.css` dan font self-hosted). `public/favicon.svg` dan `public/site.webmanifest` ditulis manual. Setelah mengubah salah satu sumber:

```sh
node scripts/render-brand-assets.mjs
```

Butuh Edge atau Chrome; set `BROWSER=<path>` bila bukan lokasi default. Meta Open Graph, Twitter Card, dan JSON-LD ada di `src/layouts/Layout.astro`.
