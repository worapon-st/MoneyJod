<p align="center">
  <img src="assets/icon.png" alt="MoneyJod logo" width="112" />
</p>

<h1 align="center">MoneyJod</h1>

<p align="center">
  A simple income and expense tracker for Android. Thai and English, and your data stays on your phone.<br/>
  Expo SDK 58 · React Native 0.88 · TypeScript
</p>

<p align="center">
  <img src="docs/screenshots/home.jpg" alt="Home: balance, share of income spent and quick actions" width="200" />
  <img src="docs/screenshots/status.jpg" alt="Money status: month picker, balance and daily chart" width="200" />
  <img src="docs/screenshots/statistics.jpg" alt="Statistics: cumulative balance and spending by category" width="200" />
  <img src="docs/screenshots/history.jpg" alt="History: search, filters and records grouped by day" width="200" />
</p>

## Features

- **Home:** this month's balance, how much of your income you've spent, average daily spending, and one-tap shortcuts to add an expense, add income or scan a receipt
- **Money status:** monthly or yearly totals, a daily or monthly income vs expense chart, and spending by category
- **Statistics:** savings rate, change from last period, averages, top category, biggest spending day, cumulative balance, and a category gauge
- **History:** search notes, filter by type, category or date range, and long-press to delete
- **Categories:** add, rename, pick an icon and colour, reorder, archive and restore
- **Receipts:** attach a photo from the camera or gallery; it's resized and kept in app storage
- **Google Sheets sync (optional):** back up records to your own sheet through a small Apps Script ([`google-apps-script/Code.gs`](google-apps-script/Code.gs))
- **Thai and English**, with Buddhist-era years in Thai

## Design

Light screens with white rounded cards, big numbers and a floating tab bar.

| Lime | Ink | White | Mint | Sky |
| --- | --- | --- | --- | --- |
| `#CEF62E` | `#201F1F` | `#FFFFFF` | `#30E48D` | `#61A4F4` |

- Components come from [React Native Reusables](https://reactnativereusables.com) (shadcn/ui for React Native), styled with [NativeWind](https://www.nativewind.dev) (Tailwind CSS).
- Motion, in the style of Animate UI, uses [Reanimated](https://docs.swmansion.com/react-native-reanimated/):
  - buttons and tiles dip with a spring when pressed
  - the segmented control's thumb slides between options
  - progress bars fill in
  - the balance counts up
  - sections fade up once when a tab first opens
- If the phone is set to reduce motion, the balance appears without counting up.
- The font is Prompt, which supports both Thai and Latin text.

## Run it on your Android phone

No Android Studio needed.

1. Install **Expo Go** from the Play Store.
2. On your computer, on the same Wi-Fi as the phone:
   ```bash
   npm install
   ```
   ```bash
   npx expo start
   ```
3. Scan the QR code with Expo Go. The app reloads whenever you save a file.

To build an installable APK in the cloud (needs a free Expo account):

```bash
npx eas-cli@latest build -p android --profile preview
```

## Performance

- Totals and grouping run as indexed SQL `SUM … GROUP BY`, never JavaScript loops.
- History uses FlashList, which recycles rows.
- Charts are plain Views and a few SVG paths, with no chart library.
- React Compiler is on, and only 4 font weights are bundled.

## Code map

| Path | What |
| --- | --- |
| `src/db/schema.ts` | Tables, indexes, migrations, default categories |
| `src/db/repo.ts` | Queries: summaries, stats, history, categories |
| `src/db/stats.ts` | Pure date and stat helpers |
| `src/db/index.ts` | Opens SQLite, change notifications, image handling |
| `src/sync/sheets.ts` | Google Sheets sync |
| `src/components/base/` | React Native Reusables components (button, card, text, badge…) |
| `src/components/ui.tsx` | App UI kit built on them: screen, cards, meters, rows, controls |
| `src/components/Charts.tsx` | Bar chart, half-ring gauge, area line |
| `src/components/TabBar.tsx` | Floating tab bar |
| `src/lib/motion.tsx` | Press spring, enter animation, count-up |
| `src/theme.ts`, `global.css`, `tailwind.config.js` | Colours and design tokens |
| `src/screens/` | Screens |
| `src/i18n/` | Thai and English strings |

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

Web preview, for checking layout only:

```bash
npx expo start --web
```
