<p align="center">
  <img src="assets/logo/icon.svg" alt="MoneyJod logo" width="112" />
</p>

<h1 align="center">MoneyJod</h1>

<p align="center">
  A simple income and expense tracker for Android, with achievement cards to collect.<br/>
  Thai and English, light and dark, and your data stays on your phone.<br/>
  Expo SDK 58 · React Native 0.88 · TypeScript
</p>

<p align="center">
  <img src="docs/screenshots/home-dark.jpg" alt="Home in the dark theme: balance, share of income spent, quick actions and recent records" width="200" />
  <img src="docs/screenshots/cards.jpg" alt="Cards tab: score, one deck per tier and the bronze cards dealt out" width="200" />
  <img src="docs/screenshots/card-open.jpg" alt="An opened platinum card with its holographic sheen and light rays" width="200" />
  <img src="docs/screenshots/cards-gold.jpg" alt="Gold deck: unlocked gold cards and locked cards with progress bars" width="200" />
</p>

## Features

- **Home:** this month's balance, how much of your income you've spent, average daily spending, recent records, the last 7 days, and one-tap buttons to add an expense, add income or scan a receipt
- **Stats:** monthly or yearly totals, savings rate, change from last period, top category, biggest spending day, cumulative balance and spending by category
- **Cards:** 102 achievements to collect, from your first record to a million-baht balance (see below)
- **History:** search notes, filter by type, category or date range, and long-press to delete
- **Categories:** add, rename, pick an icon and colour, reorder, archive and restore
- **Receipts:** attach a photo from the camera or gallery; it's resized and kept in app storage
- **Google Sheets sync (optional):** back up records to your own sheet through a small Apps Script ([`google-apps-script/Code.gs`](google-apps-script/Code.gs))
- **Light and dark themes**, switched in Settings
- **Thai and English**, with Buddhist-era years in Thai

## Achievement cards

The Cards tab holds 102 achievements as playing cards, in four tiers:

| Tier | Cards | Points each | Look |
| --- | --- | --- | --- |
| Bronze | 42 | 10 | Copper face, one shine sweeping across |
| Silver | 29 | 25 | Steel face, shine and twinkling stars |
| Gold | 23 | 50 | Gold face, double shine, more stars, a glowing edge |
| Platinum | 8 | 100 | Dark face with a sliding rainbow sheen, stars, glow and light rays |

- Tap a deck, or swipe left or right, to deal its cards onto the table.
- Unlocked cards lie face up. Locked ones lie face down with a progress bar where there's something to count.
- Tap a card to bring it up. An unlocked card flips over and bursts in its tier's colours; a locked one wobbles and shows how to unlock it. Swipe to step through the deck.
- Seven cards are secret until you unlock them.
- Once unlocked, a card stays unlocked, even if you delete the records that earned it.

Most achievements are worked out from your records: streaks, savings rate, months in the green, receipts, notes, categories and so on. A few count things you do in the app, such as switching language or opening every tab. The full list, with every unlock rule, is in [`docs/achievements.md`](docs/achievements.md).

## Design

Rounded white cards on a light ground, or lifted dark cards on near-black, with big numbers and a floating tab bar.

| Lime | Ink | White | Mint | Sky |
| --- | --- | --- | --- | --- |
| `#CEF62E` | `#201F1F` | `#FFFFFF` | `#30E48D` | `#61A4F4` |

- Components come from [React Native Reusables](https://reactnativereusables.com) (shadcn/ui for React Native), styled with [NativeWind](https://www.nativewind.dev) (Tailwind CSS).
- Motion uses [Reanimated](https://docs.swmansion.com/react-native-reanimated/):
  - buttons and tiles dip with a spring when pressed
  - the segmented control's thumb slides between options
  - progress bars fill in and the balance counts up
  - sections fade up once when a tab first opens
  - achievement cards are dealt, flipped and burst
- If the phone is set to reduce motion, numbers and cards appear without moving.
- No vibration on taps.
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

## Updates over the air

An installed APK picks up JavaScript changes without reinstalling. Publish them to the `preview` channel:

```bash
npx eas-cli@latest update --channel preview --environment preview --platform android
```

The app downloads the update in the background and shows a banner to restart. New native modules, icons or a version bump in `app.json` still need a new APK.

## Performance

- Totals and grouping run as indexed SQL `SUM … GROUP BY`, never JavaScript loops. Achievements are worked out the same way.
- History uses FlashList, which recycles rows.
- Charts are plain Views and a few SVG paths, with no chart library.
- One shared animation clock drives the shine on every achievement card.
- React Compiler is on, and only 4 font weights are bundled.

## Code map

| Path | What |
| --- | --- |
| `src/db/schema.ts` | Tables, indexes, migrations, default categories |
| `src/db/repo.ts` | Queries: summaries, stats, history, categories |
| `src/db/stats.ts` | Pure date and stat helpers |
| `src/db/index.ts` | Opens SQLite, change notifications, image handling |
| `src/achievements/` | The 102 definitions, the unlock rules, in-app event tracking |
| `src/sync/sheets.ts` | Google Sheets sync |
| `src/components/base/` | React Native Reusables components (button, card, text, badge…) |
| `src/components/ui.tsx` | App UI kit built on them: screen, cards, meters, rows, controls |
| `src/components/achievements/` | Card faces, tier effects, decks and the opened-card view |
| `src/components/Charts.tsx` | Bar chart, half-ring gauge, area line |
| `src/components/TabBar.tsx` | Floating tab bar |
| `src/lib/motion.tsx`, `src/lib/useSwipe.ts` | Press spring, enter animation, count-up, horizontal swipe |
| `src/theme.ts`, `global.css`, `tailwind.config.js` | Light and dark palettes and design tokens |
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
