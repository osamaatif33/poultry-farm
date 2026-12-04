import bcrypt from 'bcryptjs';
import User from './models/User.js';
import Expense from './models/Expense.js';
import Revenue from './models/Revenue.js';

export const DEMO_EMAIL = 'demo@farm.com';
export const DEMO_PASSWORD = 'demo1234';

/** Small deterministic RNG so the demo data is the same on every run. */
function makeRng(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const FEED_NOTES = ['علف بادي - 30 شيكارة', 'علف نامي - 25 شيكارة', 'علف ناهي - 20 شيكارة', 'علف بادي - 35 شيكارة'];
const MED_NOTES = ['تحصين نيوكاسل', 'فيتامينات وأملاح معدنية', 'أدوية تنفسية', 'مطهرات ومضادات حيوية'];
const OTHER_NOTES = ['صيانة شبك المزرعة', 'نقل ومواصلات', 'أدوات نظافة وتعقيم', 'شكاير وأدوات تعبئة', 'صيانة ماكينة المياه'];
const SALES_NOTES = [
  'بيع 1200 كتكوت تسمين',
  'بيع دفعة البيض الأسبوعية',
  'بيع كتاكيت عمر يوم',
  'بيع سماد المزرعة',
  'بيع 950 كتكوت تسمين',
];

function daysInMonth(year, monthIndex) {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function buildDemoData() {
  const rng = makeRng(20261204);
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const between = (min, max) => Math.round((min + rng() * (max - min)) / 5) * 5;

  const now = new Date();
  const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const expenses = [];
  const revenues = [];

  const startYear = 2026;
  const startMonth = 3; // April 2026

  for (let cursor = new Date(Date.UTC(startYear, startMonth, 1)); cursor <= todayUTC; cursor.setUTCMonth(cursor.getUTCMonth() + 1)) {
    const year = cursor.getUTCFullYear();
    const month = cursor.getUTCMonth();
    const lastDay = daysInMonth(year, month);

    const add = (collection, day, payload) => {
      const safeDay = Math.min(day, lastDay);
      const date = new Date(Date.UTC(year, month, safeDay));
      if (date > todayUTC) return;
      collection.push({ ...payload, date });
    };

    add(expenses, 1, { category: 'عمالة', amount: 6500, note: 'مرتب عمال المزرعة' });
    add(expenses, 4, { category: 'كهرباء', amount: between(1350, 2150), note: 'فاتورة كهرباء المزرعة' });
    [3, 10, 17, 24].forEach((day, index) => {
      add(expenses, day, {
        category: 'علف',
        amount: between(8500, 12500),
        note: FEED_NOTES[(index + month) % FEED_NOTES.length],
      });
    });
    add(expenses, 7, { category: 'أدوية', amount: between(850, 2900), note: pick(MED_NOTES) });
    if (rng() > 0.45) add(expenses, 19, { category: 'أدوية', amount: between(600, 1800), note: pick(MED_NOTES) });
    add(expenses, 13, { category: 'أخرى', amount: between(450, 2600), note: pick(OTHER_NOTES) });
    if (rng() > 0.5) add(expenses, 26, { category: 'أخرى', amount: between(300, 1500), note: pick(OTHER_NOTES) });

    add(revenues, 12, { amount: between(22000, 32000), note: pick(SALES_NOTES) });
    add(revenues, 21, { amount: between(24000, 34000), note: pick(SALES_NOTES) });
    add(revenues, 28, { amount: between(20000, 30000), note: pick(SALES_NOTES) });
  }

  // A few fresh entries for the current month so the dashboard has data today.
  const y = todayUTC.getUTCFullYear();
  const m = todayUTC.getUTCMonth();
  const day = (d) => new Date(Date.UTC(y, m, d));
  expenses.push({ category: 'علف', amount: 12500, note: 'علف نامي - 28 شيكارة', date: day(2) });
  expenses.push({ category: 'أدوية', amount: 1450, note: 'تحصين نيوكاسل', date: day(3) });
  revenues.push({ amount: 28500, note: 'بيع 1150 كتكوت تسمين', date: day(1) });
  revenues.push({ amount: 42000, note: 'بيع دفعة تسمين كاملة - 1400 كتكوت', date: day(4) });

  return { expenses: expenses.filter((e) => e.date <= todayUTC), revenues: revenues.filter((r) => r.date <= todayUTC) };
}

export async function seedDemoData({ force = false } = {}) {
  let user = await User.findOne({ email: DEMO_EMAIL });

  if (!user) {
    user = await User.create({
      name: 'أحمد عبد الرحمن',
      email: DEMO_EMAIL,
      passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10),
    });
    console.log(`[seed] demo user created: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  }

  const existing = await Expense.countDocuments({ user: user._id });
  if (existing > 0 && !force) return { seeded: false };

  if (force) {
    await Expense.deleteMany({ user: user._id });
    await Revenue.deleteMany({ user: user._id });
  }

  const { expenses, revenues } = buildDemoData();
  await Expense.insertMany(expenses.map((e) => ({ ...e, user: user._id })));
  await Revenue.insertMany(revenues.map((r) => ({ ...r, user: user._id })));

  console.log(`[seed] inserted ${expenses.length} expenses and ${revenues.length} revenues`);
  return { seeded: true, expenses: expenses.length, revenues: revenues.length };
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  const { connectDB } = await import('./db.js');
  const mongoose = (await import('mongoose')).default;
  await connectDB();
  await seedDemoData({ force: true });
  await mongoose.disconnect();
  process.exit(0);
}
