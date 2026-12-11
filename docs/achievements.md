# MoneyJod achievements (ideas)

102 ideas for achievements to collect, grouped by theme. Every one is built from what MoneyJod already stores (records, categories, receipts, notes, sync) or from a few screen events.

## Tiers

| Tier | Difficulty | Points | Typical effort |
| --- | --- | --- | --- |
| Bronze | Easy | 10 | First week of use |
| Silver | Medium | 25 | A month or two of steady logging |
| Gold | Hard | 50 | Several months of discipline |
| Platinum | Very hard | 100 | A year or more, or a big savings goal |

**Marks**

- † counted from an in-app event (for example "opened Statistics"), kept in the `achEvents` setting. Everything else is worked out from the `transactions`, `categories` and `sync_queue` tables.
- 🔒 secret: hidden in the list until it's unlocked.
- "Month" means a calendar month, using the record's `date`. "Logged on a day" means at least one record has that `date`.

---

## 1. First steps (10)

| # | ID | Name | How to unlock | Tier |
| --- | --- | --- | --- | --- |
| 1 | `first_expense` | First Coin Out | Log your first expense | Bronze |
| 2 | `first_income` | First Coin In | Log your first income | Bronze |
| 3 | `first_receipt` | Snap It | Attach a receipt photo to a record | Bronze |
| 4 | `first_note` | Dear Diary | Write a note on a record | Bronze |
| 5 | `first_edit` | Second Thoughts | Edit a saved record † | Bronze |
| 6 | `first_delete` | Clean Slate | Delete a record from History † | Bronze |
| 7 | `first_category` | Make It Mine | Create your own category | Bronze |
| 8 | `language_switch` | Bilingual | Switch the app language † | Bronze |
| 9 | `first_search` | Where Did It Go? | Search your History † | Bronze |
| 10 | `explorer` | Grand Tour | Open every tab at least once † | Bronze |

## 2. Streaks and habits (12)

| # | ID | Name | How to unlock | Tier |
| --- | --- | --- | --- | --- |
| 11 | `streak_3` | Warming Up | Log on 3 days in a row | Bronze |
| 12 | `streak_7` | One Full Week | Log on 7 days in a row | Silver |
| 13 | `streak_14` | Fortnight | Log on 14 days in a row | Silver |
| 14 | `streak_30` | Habit Formed | Log on 30 days in a row | Gold |
| 15 | `streak_60` | Unstoppable | Log on 60 days in a row | Gold |
| 16 | `streak_100` | Triple Digits | Log on 100 days in a row | Platinum |
| 17 | `streak_365` | Every Single Day | Log on 365 days in a row | Platinum |
| 18 | `comeback` | Welcome Back 🔒 | Log again after a gap of 14 days or more | Bronze |
| 19 | `weekend_logger` | Weekend Warrior | Log on both Saturday and Sunday for 4 weekends in a row | Silver |
| 20 | `full_month` | Perfect Month | Log on every day of a calendar month | Gold |
| 21 | `full_year` | No Gaps | Have records in all 12 months of a year | Gold |
| 22 | `same_day_50` | Right On Time | Log 50 records on the same day they happened (`date` = day of `created_at`) | Silver |

## 3. Record counts (10)

| # | ID | Name | How to unlock | Tier |
| --- | --- | --- | --- | --- |
| 23 | `records_10` | Getting Started | Log 10 records | Bronze |
| 24 | `records_50` | Note Taker | Log 50 records | Bronze |
| 25 | `records_100` | Century | Log 100 records | Silver |
| 26 | `records_250` | Bookkeeper | Log 250 records | Silver |
| 27 | `records_500` | Accountant | Log 500 records | Gold |
| 28 | `records_1000` | Ledger Legend | Log 1,000 records | Gold |
| 29 | `records_2500` | Living Archive | Log 2,500 records | Platinum |
| 30 | `busy_day` | Busy Day | Log 10 records with the same date | Silver |
| 31 | `busy_month` | Busy Month | Log 100 records in one month | Gold |
| 32 | `income_12` | Steady Pay | Log 12 income records | Silver |

## 4. Saving (14)

| # | ID | Name | How to unlock | Tier |
| --- | --- | --- | --- | --- |
| 33 | `green_month` | In the Green | End a month with income higher than expenses | Bronze |
| 34 | `save_10` | Tenth Kept | Save 10% of a month's income | Bronze |
| 35 | `save_20` | Fifth Kept | Save 20% of a month's income | Silver |
| 36 | `save_30` | Third Kept | Save 30% of a month's income | Silver |
| 37 | `save_50` | Half and Half | Save 50% of a month's income | Gold |
| 38 | `save_70` | Monk Mode | Save 70% of a month's income | Platinum |
| 39 | `green_3` | Three in a Row | 3 months in a row in the green | Silver |
| 40 | `green_6` | Half a Year Up | 6 months in a row in the green | Gold |
| 41 | `green_12` | Year of Plenty | 12 months in a row in the green | Platinum |
| 42 | `green_year` | Good Year | End a calendar year in the green | Gold |
| 43 | `balance_10k` | First Ten Thousand | Reach a total balance of ฿10,000 | Silver |
| 44 | `balance_100k` | Six Figures Saved | Reach a total balance of ฿100,000 | Gold |
| 45 | `balance_1m` | Millionaire | Reach a total balance of ฿1,000,000 | Platinum |
| 46 | `rate_up_3` | On the Rise | Raise your savings rate 3 months in a row | Gold |

## 5. Spending control (14)

| # | ID | Name | How to unlock | Tier |
| --- | --- | --- | --- | --- |
| 47 | `no_spend_day` | Zero Day | A day with no expenses, inside a week you logged on at least 4 days | Bronze |
| 48 | `no_spend_weekend` | Free Weekend | A Saturday and Sunday with no expenses | Silver |
| 49 | `no_spend_week` | Wallet Closed | 7 days in a row with no expenses (and income or records on either side) | Gold |
| 50 | `no_spend_5` | Five Quiet Days | 5 no-spend days in one month | Silver |
| 51 | `spend_less` | Trimmed | Spend less this month than last month | Bronze |
| 52 | `spend_less_20` | Big Trim | Spend 20% less than last month | Silver |
| 53 | `spend_less_3` | Downhill | Spend less than the month before, 3 months in a row | Gold |
| 54 | `daily_avg_200` | Light Footprint | Average daily spending under ฿200 for a whole month | Silver |
| 55 | `small_change` | Small Change | Log 20 expenses under ฿50 | Bronze |
| 56 | `food_down` | Home Cook | Spend 25% less on Food than last month | Silver |
| 57 | `transport_down` | Walk It | Spend 25% less on Transport than last month | Silver |
| 58 | `fun_budget` | Fun in Moderation | Entertainment under 5% of a month's expenses (and at least one Entertainment record) | Silver |
| 59 | `balanced` | Well Balanced | No category over 40% of a month's expenses, with at least 4 categories used | Gold |
| 60 | `big_ticket` | Big Ticket 🔒 | Log a single expense of ฿10,000 or more | Bronze |

## 6. Income (8)

| # | ID | Name | How to unlock | Tier |
| --- | --- | --- | --- | --- |
| 61 | `payday` | Payday | Log a Salary record | Bronze |
| 62 | `bonus` | Bonus Round | Log a Bonus record | Bronze |
| 63 | `side_hustle` | Side Hustle | Log a Freelance record | Bronze |
| 64 | `gifted` | Lucky You | Log a Gift record | Bronze |
| 65 | `streams_3` | Many Streams | Use 3 different income categories in one month | Silver |
| 66 | `freelance_6` | Full-time Freelancer | Freelance income in 6 different months | Gold |
| 67 | `income_up_3` | Climbing | Income higher than the month before, 3 months in a row | Gold |
| 68 | `income_100k` | Big Earner | Income of ฿100,000 or more in one month | Platinum |

## 7. Categories (8)

| # | ID | Name | How to unlock | Tier |
| --- | --- | --- | --- | --- |
| 69 | `all_expense_cats` | Full Picture | Use every default expense category at least once | Bronze |
| 70 | `all_income_cats` | Every Source | Use every default income category at least once | Silver |
| 71 | `custom_5` | Organizer | Create 5 categories of your own | Silver |
| 72 | `decorator` | Decorator | Change a category's icon or colour † | Bronze |
| 73 | `archive_cat` | Spring Cleaning | Archive a category | Bronze |
| 74 | `reorder_cats` | Just So | Reorder your categories † | Bronze |
| 75 | `low_other` | No Mystery Spending | Less than 5% of a month's expenses in "Other" (at least 20 expenses that month) | Silver |
| 76 | `cats_20` | Master Planner | Have 20 active categories | Gold |

## 8. Receipts and notes (8)

| # | ID | Name | How to unlock | Tier |
| --- | --- | --- | --- | --- |
| 77 | `receipts_10` | Shoebox | Attach 10 receipts | Bronze |
| 78 | `receipts_50` | Filing Cabinet | Attach 50 receipts | Silver |
| 79 | `receipts_200` | Archivist | Attach 200 receipts | Gold |
| 80 | `paper_trail` | Paper Trail | Every expense of ฿1,000 or more in a month has a receipt (at least 3 of them) | Gold |
| 81 | `notes_50` | Storyteller | Write notes on 50 records | Silver |
| 82 | `notes_week` | Fully Explained | Every record in a 7-day stretch has a note (at least 10 records) | Silver |
| 83 | `long_note` | Essayist 🔒 | Write a note of 100 characters or more | Bronze |
| 84 | `view_receipt` | Close Look | Open a receipt in the image viewer † | Bronze |

## 9. Looking at your numbers (4)

| # | ID | Name | How to unlock | Tier |
| --- | --- | --- | --- | --- |
| 85 | `stats_10` | Analyst | Open Statistics on 10 different days † | Bronze |
| 86 | `yearly_view` | Big Picture | Switch Money status to the yearly view † | Bronze |
| 87 | `time_travel` | Time Traveller | Look at a month at least 12 months ago † | Silver |
| 88 | `filter_pro` | Filter Pro | Filter History by type, category and date range at once † | Silver |

## 10. Backup and sync (5)

| # | ID | Name | How to unlock | Tier |
| --- | --- | --- | --- | --- |
| 89 | `sheets_connected` | Safety Net | Connect Google Sheets | Bronze |
| 90 | `first_sync` | Backed Up | Finish your first sync † | Bronze |
| 91 | `synced_100` | Mirror | Have 100 records synced | Silver |
| 92 | `sync_weekly` | Never Lose a Baht | Sync at least once a week for 12 weeks in a row † | Gold |
| 93 | `synced_1000` | Twin Ledgers | Have 1,000 records synced with an empty queue | Gold |

## 11. Calendar and fun (9)

| # | ID | Name | How to unlock | Tier |
| --- | --- | --- | --- | --- |
| 94 | `early_bird` | Early Bird 🔒 | Save a record between 4:00 and 6:00 | Bronze |
| 95 | `night_owl` | Night Owl 🔒 | Save a record between midnight and 4:00 | Bronze |
| 96 | `new_year` | Fresh Start | Log a record dated 1 January | Bronze |
| 97 | `songkran` | Songkran Splash 🔒 | Log a record dated 13 to 15 April | Bronze |
| 98 | `lucky_nine` | Lucky Nine 🔒 | Log an amount of exactly ฿999 or ฿9,999 | Bronze |
| 99 | `round_number` | Nice and Round | Log an amount of exactly ฿1,000, ฿5,000 or ฿10,000 | Bronze |
| 100 | `backfill` | Catching Up | Log a record dated 30 or more days in the past | Bronze |
| 101 | `anniversary` | One Year Together | Log a record today when your first record is a year old or more | Gold |
| 102 | `collector` | Completionist | Unlock every other achievement | Platinum |

---

## Totals

| Tier | Count | Points |
| --- | --- | --- |
| Bronze | 42 | 420 |
| Silver | 29 | 725 |
| Gold | 23 | 1,150 |
| Platinum | 8 | 800 |
| **All** | **102** | **3,095** |

Secret (🔒): 7. Counted from in-app events (†): 14.

## Notes for building it

- **Checks run in SQL**, like the rest of the app: counts, `GROUP BY date` for streaks and no-spend days, and `GROUP BY strftime('%Y-%m', date)` for monthly ones. Run them after a record is saved or deleted, not on every render.
- **Unlocks are kept, not recomputed.** Deleting records never takes an achievement away: unlock times are kept in the `achUnlocked` setting.
- **Events (†)** are sets of values in the `achEvents` setting (`src/achievements/events.ts`); they only count from the version that tracks them.
- **Only finished months count** for the monthly achievements (savings rate, spend less, green months), so a good first week doesn't unlock them early.
- **Default-category achievements** (Payday, Home Cook, Walk It and so on) should match by the seeded category, not by name, since users can rename them.
- **Thai names** go in `src/i18n/th.ts` next to the English ones.
