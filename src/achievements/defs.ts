// The 102 collectable achievements (docs/achievements.md). Names and unlock lines in both languages.
import type { IconName } from '../components/ui';

export type Tier = 'bronze' | 'silver' | 'gold' | 'platinum';
export const TIERS: Tier[] = ['bronze', 'silver', 'gold', 'platinum'];
export const TIER_POINTS: Record<Tier, number> = { bronze: 10, silver: 25, gold: 50, platinum: 100 };

export interface AchievementDef {
  id: string;
  tier: Tier;
  icon: IconName;
  en: [name: string, how: string];
  th: [name: string, how: string];
  /** Numeric target, shown as a progress bar while locked. */
  goal?: number;
  /** Hidden until unlocked. */
  secret?: boolean;
}

type Opts = Pick<AchievementDef, 'goal' | 'secret'>;
const B = 'bronze', S = 'silver', G = 'gold', P = 'platinum';
const a = (id: string, tier: Tier, icon: IconName, en: AchievementDef['en'], th: AchievementDef['th'], o: Opts = {}): AchievementDef => ({
  id,
  tier,
  icon,
  en,
  th,
  ...o,
});
const sec = { secret: true };

export const ACHIEVEMENTS: AchievementDef[] = [
  // 1. First steps
  a('first_expense', B, 'cash-minus', ['First Coin Out', 'Log your first expense'], ['เหรียญแรกที่จ่าย', 'บันทึกรายจ่ายครั้งแรก']),
  a('first_income', B, 'cash-plus', ['First Coin In', 'Log your first income'], ['เหรียญแรกที่ได้', 'บันทึกรายรับครั้งแรก']),
  a('first_receipt', B, 'camera-outline', ['Snap It', 'Attach a receipt photo to a record'], ['แชะเก็บไว้', 'แนบรูปใบเสร็จครั้งแรก']),
  a('first_note', B, 'note-edit-outline', ['Dear Diary', 'Write a note on a record'], ['บันทึกประจำวัน', 'เขียนโน้ตในรายการ']),
  a('first_edit', B, 'pencil-outline', ['Second Thoughts', 'Edit a saved record'], ['คิดอีกที', 'แก้ไขรายการที่บันทึกแล้ว']),
  a('first_delete', B, 'delete-outline', ['Clean Slate', 'Delete a record from History'], ['เริ่มใหม่', 'ลบรายการจากประวัติ']),
  a('first_category', B, 'shape-plus', ['Make It Mine', 'Create your own category'], ['สไตล์ของฉัน', 'สร้างหมวดหมู่ของตัวเอง']),
  a('language_switch', B, 'translate', ['Bilingual', 'Switch the app language'], ['สองภาษา', 'เปลี่ยนภาษาของแอป']),
  a('first_search', B, 'magnify', ['Where Did It Go?', 'Search your History'], ['เงินไปไหน', 'ค้นหาในประวัติ']),
  a('explorer', B, 'compass-outline', ['Grand Tour', 'Open every tab at least once'], ['ทัวร์รอบแอป', 'เปิดครบทุกแท็บ'], { goal: 5 }),

  // 2. Streaks and habits
  a('streak_3', B, 'fire', ['Warming Up', 'Log on 3 days in a row'], ['เริ่มติดลม', 'บันทึก 3 วันติด'], { goal: 3 }),
  a('streak_7', S, 'fire', ['One Full Week', 'Log on 7 days in a row'], ['ครบหนึ่งสัปดาห์', 'บันทึก 7 วันติด'], { goal: 7 }),
  a('streak_14', S, 'fire', ['Fortnight', 'Log on 14 days in a row'], ['สองสัปดาห์', 'บันทึก 14 วันติด'], { goal: 14 }),
  a('streak_30', G, 'fire', ['Habit Formed', 'Log on 30 days in a row'], ['ติดเป็นนิสัย', 'บันทึก 30 วันติด'], { goal: 30 }),
  a('streak_60', G, 'fire', ['Unstoppable', 'Log on 60 days in a row'], ['หยุดไม่อยู่', 'บันทึก 60 วันติด'], { goal: 60 }),
  a('streak_100', P, 'fire', ['Triple Digits', 'Log on 100 days in a row'], ['สามหลัก', 'บันทึก 100 วันติด'], { goal: 100 }),
  a('streak_365', P, 'fire', ['Every Single Day', 'Log on 365 days in a row'], ['ทุกวันไม่มีพลาด', 'บันทึก 365 วันติด'], { goal: 365 }),
  a('comeback', B, 'backup-restore', ['Welcome Back', 'Log again after a gap of 14 days or more'], ['ยินดีต้อนรับกลับ', 'กลับมาบันทึกหลังหายไป 14 วันขึ้นไป'], sec),
  a('weekend_logger', S, 'calendar-weekend', ['Weekend Warrior', 'Log on Saturday and Sunday, 4 weekends in a row'], ['นักรบวันหยุด', 'บันทึกทั้งเสาร์และอาทิตย์ 4 สัปดาห์ติด'], { goal: 4 }),
  a('full_month', G, 'calendar-check', ['Perfect Month', 'Log on every day of a calendar month'], ['เดือนไร้ที่ติ', 'บันทึกครบทุกวันในหนึ่งเดือน']),
  a('full_year', G, 'calendar-star', ['No Gaps', 'Have records in all 12 months of a year'], ['ไม่มีช่องว่าง', 'มีรายการครบ 12 เดือนในหนึ่งปี'], { goal: 12 }),
  a('same_day_50', S, 'clock-check-outline', ['Right On Time', 'Log 50 records on the day they happened'], ['ตรงเวลา', 'บันทึกในวันที่เกิดจริง 50 รายการ'], { goal: 50 }),

  // 3. Record counts
  a('records_10', B, 'format-list-numbered', ['Getting Started', 'Log 10 records'], ['เริ่มต้นดี', 'บันทึก 10 รายการ'], { goal: 10 }),
  a('records_50', B, 'notebook-outline', ['Note Taker', 'Log 50 records'], ['นักจด', 'บันทึก 50 รายการ'], { goal: 50 }),
  a('records_100', S, 'book-open-variant', ['Century', 'Log 100 records'], ['ครบร้อย', 'บันทึก 100 รายการ'], { goal: 100 }),
  a('records_250', S, 'bookshelf', ['Bookkeeper', 'Log 250 records'], ['สมุหบัญชี', 'บันทึก 250 รายการ'], { goal: 250 }),
  a('records_500', G, 'calculator-variant', ['Accountant', 'Log 500 records'], ['นักบัญชี', 'บันทึก 500 รายการ'], { goal: 500 }),
  a('records_1000', G, 'trophy-outline', ['Ledger Legend', 'Log 1,000 records'], ['ตำนานบัญชี', 'บันทึก 1,000 รายการ'], { goal: 1000 }),
  a('records_2500', P, 'archive-outline', ['Living Archive', 'Log 2,500 records'], ['คลังมีชีวิต', 'บันทึก 2,500 รายการ'], { goal: 2500 }),
  a('busy_day', S, 'lightning-bolt', ['Busy Day', 'Log 10 records with the same date'], ['วันวุ่นวาย', 'บันทึก 10 รายการในวันเดียว'], { goal: 10 }),
  a('busy_month', G, 'calendar-month', ['Busy Month', 'Log 100 records in one month'], ['เดือนวุ่นวาย', 'บันทึก 100 รายการในเดือนเดียว'], { goal: 100 }),
  a('income_12', S, 'cash-multiple', ['Steady Pay', 'Log 12 income records'], ['รายได้สม่ำเสมอ', 'บันทึกรายรับ 12 รายการ'], { goal: 12 }),

  // 4. Saving
  a('green_month', B, 'leaf', ['In the Green', 'End a month with more income than expenses'], ['เดือนสีเขียว', 'จบเดือนด้วยรายรับมากกว่ารายจ่าย']),
  a('save_10', B, 'piggy-bank-outline', ['Tenth Kept', "Save 10% of a month's income"], ['เก็บหนึ่งในสิบ', 'เก็บได้ 10% ของรายรับในเดือน']),
  a('save_20', S, 'piggy-bank-outline', ['Fifth Kept', "Save 20% of a month's income"], ['เก็บหนึ่งในห้า', 'เก็บได้ 20% ของรายรับในเดือน']),
  a('save_30', S, 'piggy-bank', ['Third Kept', "Save 30% of a month's income"], ['เก็บหนึ่งในสาม', 'เก็บได้ 30% ของรายรับในเดือน']),
  a('save_50', G, 'piggy-bank', ['Half and Half', "Save 50% of a month's income"], ['ครึ่งต่อครึ่ง', 'เก็บได้ 50% ของรายรับในเดือน']),
  a('save_70', P, 'piggy-bank', ['Monk Mode', "Save 70% of a month's income"], ['โหมดสมถะ', 'เก็บได้ 70% ของรายรับในเดือน']),
  a('green_3', S, 'trending-up', ['Three in a Row', '3 months in a row in the green'], ['เขียวสามเดือน', 'เดือนสีเขียว 3 เดือนติด'], { goal: 3 }),
  a('green_6', G, 'chart-line', ['Half a Year Up', '6 months in a row in the green'], ['ครึ่งปีขาขึ้น', 'เดือนสีเขียว 6 เดือนติด'], { goal: 6 }),
  a('green_12', P, 'crown-outline', ['Year of Plenty', '12 months in a row in the green'], ['ปีแห่งความมั่งคั่ง', 'เดือนสีเขียว 12 เดือนติด'], { goal: 12 }),
  a('green_year', G, 'party-popper', ['Good Year', 'End a calendar year in the green'], ['ปีที่ดี', 'จบปีด้วยรายรับมากกว่ารายจ่าย']),
  a('balance_10k', S, 'safe', ['First Ten Thousand', 'Reach a total balance of ฿10,000'], ['หมื่นแรก', 'ยอดคงเหลือรวมถึง ฿10,000'], { goal: 10_000 }),
  a('balance_100k', G, 'bank-outline', ['Six Figures Saved', 'Reach a total balance of ฿100,000'], ['แสนแรก', 'ยอดคงเหลือรวมถึง ฿100,000'], { goal: 100_000 }),
  a('balance_1m', P, 'diamond-stone', ['Millionaire', 'Reach a total balance of ฿1,000,000'], ['เศรษฐีเงินล้าน', 'ยอดคงเหลือรวมถึง ฿1,000,000'], { goal: 1_000_000 }),
  a('rate_up_3', G, 'stairs-up', ['On the Rise', 'Raise your savings rate 3 months in a row'], ['ไต่ระดับ', 'อัตราการออมเพิ่มขึ้น 3 เดือนติด'], { goal: 3 }),

  // 5. Spending control
  a('no_spend_day', B, 'wallet-outline', ['Zero Day', 'A day with no expenses in a week you logged often'], ['วันไม่จ่าย', 'มีวันที่ไม่มีรายจ่ายในสัปดาห์ที่บันทึกสม่ำเสมอ']),
  a('no_spend_weekend', S, 'sofa-outline', ['Free Weekend', 'A Saturday and Sunday with no expenses'], ['เสาร์อาทิตย์ฟรี', 'เสาร์และอาทิตย์ไม่มีรายจ่าย']),
  a('no_spend_week', G, 'lock-outline', ['Wallet Closed', '7 days in a row with no expenses'], ['ปิดกระเป๋า', 'ไม่มีรายจ่าย 7 วันติด']),
  a('no_spend_5', S, 'meditation', ['Five Quiet Days', '5 no-spend days in one month'], ['ห้าวันสงบ', 'วันไม่จ่าย 5 วันในเดือนเดียว'], { goal: 5 }),
  a('spend_less', B, 'content-cut', ['Trimmed', 'Spend less this month than last month'], ['เล็มนิดหน่อย', 'ใช้จ่ายน้อยกว่าเดือนก่อน']),
  a('spend_less_20', S, 'scissors-cutting', ['Big Trim', 'Spend 20% less than last month'], ['ตัดครั้งใหญ่', 'ใช้จ่ายน้อยกว่าเดือนก่อน 20%']),
  a('spend_less_3', G, 'trending-down', ['Downhill', 'Spend less than the month before, 3 months in a row'], ['ลงเขา', 'ใช้จ่ายลดลง 3 เดือนติด'], { goal: 3 }),
  a('daily_avg_200', S, 'feather', ['Light Footprint', 'Average daily spending under ฿200 for a month'], ['ก้าวเบา ๆ', 'ใช้จ่ายเฉลี่ยต่อวันต่ำกว่า ฿200 ทั้งเดือน']),
  a('small_change', B, 'hand-coin-outline', ['Small Change', 'Log 20 expenses under ฿50'], ['เศษเหรียญ', 'บันทึกรายจ่ายต่ำกว่า ฿50 จำนวน 20 รายการ'], { goal: 20 }),
  a('food_down', S, 'chef-hat', ['Home Cook', 'Spend 25% less on Food than last month'], ['เชฟประจำบ้าน', 'ค่าอาหารลดลง 25% จากเดือนก่อน']),
  a('transport_down', S, 'walk', ['Walk It', 'Spend 25% less on Transport than last month'], ['เดินเอา', 'ค่าเดินทางลดลง 25% จากเดือนก่อน']),
  a('fun_budget', S, 'movie-open-outline', ['Fun in Moderation', "Entertainment under 5% of a month's expenses"], ['สนุกพอดี ๆ', 'ค่าบันเทิงต่ำกว่า 5% ของรายจ่ายในเดือน']),
  a('balanced', G, 'scale-balance', ['Well Balanced', 'No category over 40% of a month, with 4 or more used'], ['สมดุล', 'ไม่มีหมวดไหนเกิน 40% และใช้ 4 หมวดขึ้นไป']),
  a('big_ticket', B, 'tag-outline', ['Big Ticket', 'Log a single expense of ฿10,000 or more'], ['ของชิ้นใหญ่', 'รายจ่ายเดียว ฿10,000 ขึ้นไป'], sec),

  // 6. Income
  a('payday', B, 'briefcase-outline', ['Payday', 'Log a Salary record'], ['วันเงินเดือนออก', 'บันทึกเงินเดือน']),
  a('bonus', B, 'gift-outline', ['Bonus Round', 'Log a Bonus record'], ['รอบโบนัส', 'บันทึกโบนัส']),
  a('side_hustle', B, 'laptop', ['Side Hustle', 'Log a Freelance record'], ['งานเสริม', 'บันทึกรายได้ฟรีแลนซ์']),
  a('gifted', B, 'hand-heart-outline', ['Lucky You', 'Log a Gift record'], ['โชคดีจัง', 'บันทึกเงินของขวัญ']),
  a('streams_3', S, 'source-branch', ['Many Streams', 'Use 3 income categories in one month'], ['หลายทางเข้า', 'รายรับ 3 หมวดในเดือนเดียว'], { goal: 3 }),
  a('freelance_6', G, 'rocket-launch-outline', ['Full-time Freelancer', 'Freelance income in 6 different months'], ['ฟรีแลนซ์เต็มตัว', 'มีรายได้ฟรีแลนซ์ 6 เดือน'], { goal: 6 }),
  a('income_up_3', G, 'arrow-up-bold-circle-outline', ['Climbing', 'Income higher than the month before, 3 months in a row'], ['ไต่ขึ้น', 'รายรับเพิ่มขึ้น 3 เดือนติด'], { goal: 3 }),
  a('income_100k', P, 'star-circle-outline', ['Big Earner', 'Income of ฿100,000 or more in one month'], ['รายได้หลักแสน', 'รายรับ ฿100,000 ขึ้นไปในเดือนเดียว']),

  // 7. Categories
  a('all_expense_cats', B, 'view-grid-outline', ['Full Picture', 'Use every default expense category'], ['เห็นภาพรวม', 'ใช้หมวดรายจ่ายตั้งต้นครบทุกหมวด'], { goal: 7 }),
  a('all_income_cats', S, 'cash-check', ['Every Source', 'Use every default income category'], ['ครบทุกแหล่ง', 'ใช้หมวดรายรับตั้งต้นครบทุกหมวด'], { goal: 5 }),
  a('custom_5', S, 'shape-outline', ['Organizer', 'Create 5 categories of your own'], ['นักจัดระเบียบ', 'สร้างหมวดหมู่เอง 5 หมวด'], { goal: 5 }),
  a('decorator', B, 'palette-outline', ['Decorator', "Change a category's icon or colour"], ['นักตกแต่ง', 'เปลี่ยนไอคอนหรือสีของหมวด']),
  a('archive_cat', B, 'broom', ['Spring Cleaning', 'Archive a category'], ['ทำความสะอาด', 'เก็บหมวดหมู่เข้าคลัง']),
  a('reorder_cats', B, 'swap-vertical', ['Just So', 'Reorder your categories'], ['ต้องแบบนี้', 'จัดลำดับหมวดหมู่ใหม่']),
  a('low_other', S, 'magnify-scan', ['No Mystery Spending', 'Less than 5% of a month in "Other"'], ['ไม่มีรายจ่ายปริศนา', 'หมวด "อื่นๆ" ต่ำกว่า 5% ของเดือน']),
  a('cats_20', G, 'sitemap-outline', ['Master Planner', 'Have 20 active categories'], ['นักวางแผน', 'มีหมวดหมู่ที่ใช้งาน 20 หมวด'], { goal: 20 }),

  // 8. Receipts and notes
  a('receipts_10', B, 'receipt-text-outline', ['Shoebox', 'Attach 10 receipts'], ['กล่องรองเท้า', 'แนบใบเสร็จ 10 ใบ'], { goal: 10 }),
  a('receipts_50', S, 'file-cabinet', ['Filing Cabinet', 'Attach 50 receipts'], ['ตู้เอกสาร', 'แนบใบเสร็จ 50 ใบ'], { goal: 50 }),
  a('receipts_200', G, 'folder-star-outline', ['Archivist', 'Attach 200 receipts'], ['บรรณารักษ์', 'แนบใบเสร็จ 200 ใบ'], { goal: 200 }),
  a('paper_trail', G, 'file-document-check-outline', ['Paper Trail', 'Every expense of ฿1,000+ in a month has a receipt'], ['หลักฐานครบ', 'รายจ่าย ฿1,000 ขึ้นไปทั้งเดือนมีใบเสร็จครบ']),
  a('notes_50', S, 'book-open-page-variant-outline', ['Storyteller', 'Write notes on 50 records'], ['นักเล่าเรื่อง', 'เขียนโน้ต 50 รายการ'], { goal: 50 }),
  a('notes_week', S, 'text-box-check-outline', ['Fully Explained', 'Every record in 7 days has a note'], ['อธิบายครบ', 'ทุกรายการใน 7 วันมีโน้ต']),
  a('long_note', B, 'script-text-outline', ['Essayist', 'Write a note of 100 characters or more'], ['นักเขียนเรียงความ', 'เขียนโน้ตยาว 100 ตัวอักษรขึ้นไป'], sec),
  a('view_receipt', B, 'image-search-outline', ['Close Look', 'Open a receipt in the image viewer'], ['ส่องใกล้ ๆ', 'เปิดดูรูปใบเสร็จ']),

  // 9. Looking at your numbers
  a('stats_10', B, 'chart-box-outline', ['Analyst', 'Open Statistics on 10 different days'], ['นักวิเคราะห์', 'เปิดสถิติ 10 วัน'], { goal: 10 }),
  a('yearly_view', B, 'chart-timeline-variant', ['Big Picture', 'Switch to the yearly view'], ['ภาพใหญ่', 'ดูมุมมองรายปี']),
  a('time_travel', S, 'history', ['Time Traveller', 'Look at a month at least 12 months ago'], ['ย้อนเวลา', 'ดูเดือนที่ผ่านมาแล้ว 12 เดือนขึ้นไป']),
  a('filter_pro', S, 'filter-variant', ['Filter Pro', 'Filter by type, category and date at once'], ['โปรตัวกรอง', 'กรองตามประเภท หมวด และวันที่พร้อมกัน']),

  // 10. Backup and sync
  a('sheets_connected', B, 'google-spreadsheet', ['Safety Net', 'Connect Google Sheets'], ['ตาข่ายนิรภัย', 'เชื่อมต่อ Google Sheets']),
  a('first_sync', B, 'cloud-upload-outline', ['Backed Up', 'Finish your first sync'], ['สำรองแล้ว', 'ซิงก์สำเร็จครั้งแรก']),
  a('synced_100', S, 'mirror', ['Mirror', 'Have 100 records synced'], ['กระจกเงา', 'ซิงก์แล้ว 100 รายการ'], { goal: 100 }),
  a('sync_weekly', G, 'shield-check-outline', ['Never Lose a Baht', 'Sync every week for 12 weeks'], ['ไม่เสียสักบาท', 'ซิงก์ทุกสัปดาห์ 12 สัปดาห์ติด'], { goal: 12 }),
  a('synced_1000', G, 'sync', ['Twin Ledgers', 'Have 1,000 records synced, none waiting'], ['บัญชีแฝด', 'ซิงก์ครบ 1,000 รายการ ไม่มีค้าง'], { goal: 1000 }),

  // 11. Calendar and fun
  a('early_bird', B, 'weather-sunset-up', ['Early Bird', 'Save a record between 4:00 and 6:00'], ['นกตื่นเช้า', 'บันทึกช่วง 4:00–6:00 น.'], sec),
  a('night_owl', B, 'owl', ['Night Owl', 'Save a record between midnight and 4:00'], ['นกฮูกราตรี', 'บันทึกช่วงเที่ยงคืนถึงตีสี่'], sec),
  a('new_year', B, 'firework', ['Fresh Start', 'Log a record dated 1 January'], ['เริ่มต้นใหม่', 'บันทึกรายการวันที่ 1 มกราคม']),
  a('songkran', B, 'water-outline', ['Songkran Splash', 'Log a record dated 13 to 15 April'], ['สาดสงกรานต์', 'บันทึกรายการช่วง 13–15 เมษายน'], sec),
  a('lucky_nine', B, 'clover', ['Lucky Nine', 'Log exactly ฿999 or ฿9,999'], ['เลขเก้านำโชค', 'บันทึกยอด ฿999 หรือ ฿9,999 พอดี'], sec),
  a('round_number', B, 'numeric-10-circle-outline', ['Nice and Round', 'Log exactly ฿1,000, ฿5,000 or ฿10,000'], ['เลขกลม ๆ', 'บันทึกยอด ฿1,000 ฿5,000 หรือ ฿10,000 พอดี']),
  a('backfill', B, 'calendar-arrow-left', ['Catching Up', 'Log a record dated 30+ days in the past'], ['ตามเก็บ', 'บันทึกรายการย้อนหลัง 30 วันขึ้นไป']),
  a('anniversary', G, 'cake-variant-outline', ['One Year Together', 'Log today when your first record is a year old'], ['ครบรอบหนึ่งปี', 'บันทึกวันนี้ เมื่อรายการแรกมีอายุครบปี']),
  a('collector', P, 'trophy', ['Completionist', 'Unlock every other achievement'], ['นักสะสมตัวจริง', 'ปลดล็อกความสำเร็จอื่นทั้งหมด']),
];
