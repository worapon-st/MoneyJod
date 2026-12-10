# MoneyJod

Income & expense tracker for Android, **TypeScript only** (Expo SDK 58 / React Native 0.88). Dark-hero, neon-green UI, Thai + English, data stored on the phone in SQLite.

## Run on your Android phone (no Android Studio needed)
1. Install **Expo Go** from the Play Store.
2. On the PC (same Wi-Fi as the phone):
   ```bash
   npm install
   ```
   ```bash
   npx expo start
   ```
3. Scan the QR code with Expo Go. Saving a file reloads the app.

Build an installable APK later in the cloud (free Expo account):
```bash
npx eas-cli@latest build -p android --profile preview
```

## Features
- 5-tab menu: Home · Money Status · Statistics · History · Me
- Monthly / yearly tracking, statistics (savings rate, change vs previous period, averages, top category, biggest day/month, cumulative balance, category donuts)
- History with search, type/category/date filters, long-press delete
- Categories: add, rename, icon & colour, reorder, archive/restore
- Image attachment (camera "Receipt" quick action or gallery), resized and kept in app storage
- Thai (Buddhist-era years) / English toggle

## Performance notes
- All totals and grouping run as SQL `SUM … GROUP BY` with indexes, never by looping in JS.
- History uses FlashList (recycled rows).
- Charts are plain Views + a few SVG paths (no heavy chart library).
- React Compiler is on; only 4 font weights are bundled.

## Code map
| Path | What |
| --- | --- |
| `src/db/schema.ts` | Tables, indexes, migrations, default categories |
| `src/db/repo.ts` | Queries (summaries, stats, history, categories) |
| `src/db/stats.ts` | Pure date/stat helpers |
| `src/db/index.ts` | Opens SQLite, change notifications, image handling |
| `src/components/` | UI kit, charts, tab bar |
| `src/screens/` | Screens |
| `src/i18n/` | Thai / English strings |

## Checks
```bash
npm test
```
```bash
npx tsc --noEmit
```
```bash
npx expo lint
```
Web preview (layout check only): `npx expo start --web`.
