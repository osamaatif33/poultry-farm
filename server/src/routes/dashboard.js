import express from 'express';
import mongoose from 'mongoose';
import Expense from '../models/Expense.js';
import Revenue from '../models/Revenue.js';
import { requireAuth } from '../middleware/auth.js';
import { EXPENSE_CATEGORIES, CATEGORY_COLORS } from '../constants.js';

const router = express.Router();
router.use(requireAuth);

const oid = (id) => new mongoose.Types.ObjectId(String(id));
const MONTH_FMT = { $dateToString: { format: '%Y-%m', date: '$date', timezone: 'UTC' } };

function monthKey(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(key) {
  const date = new Date(`${key}-01T00:00:00Z`);
  return new Intl.DateTimeFormat('ar-EG', { month: 'long', timeZone: 'UTC' }).format(date);
}

router.get('/', async (req, res, next) => {
  try {
    const user = oid(req.userId);
    const monthsCount = Math.min(12, Math.max(3, Number(req.query.months) || 6));

    const now = new Date();
    const firstMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (monthsCount - 1), 1));
    const currentKey = monthKey(now);
    const prevDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    const prevKey = monthKey(prevDate);

    const [totalsIncome, totalsExpense, incomeByMonth, expenseByMonth, categoriesAgg, recentExpenses, recentRevenues] =
      await Promise.all([
        Revenue.aggregate([{ $match: { user } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
        Expense.aggregate([{ $match: { user } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
        Revenue.aggregate([
          { $match: { user, date: { $gte: firstMonth } } },
          { $group: { _id: MONTH_FMT, total: { $sum: '$amount' } } },
        ]),
        Expense.aggregate([
          { $match: { user, date: { $gte: firstMonth } } },
          { $group: { _id: MONTH_FMT, total: { $sum: '$amount' } } },
        ]),
        Expense.aggregate([{ $match: { user } }, { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
        Expense.find({ user }).sort({ date: -1, createdAt: -1 }).limit(8),
        Revenue.find({ user }).sort({ date: -1, createdAt: -1 }).limit(8),
      ]);

    const incomeMap = new Map(incomeByMonth.map((r) => [r._id, r.total]));
    const expenseMap = new Map(expenseByMonth.map((r) => [r._id, r.total]));

    const monthly = [];
    for (let i = monthsCount - 1; i >= 0; i -= 1) {
      const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const key = monthKey(date);
      const income = incomeMap.get(key) || 0;
      const expense = expenseMap.get(key) || 0;
      monthly.push({ key, label: monthLabel(key), income, expense, net: income - expense });
    }

    const income = totalsIncome[0]?.total || 0;
    const expense = totalsExpense[0]?.total || 0;
    const current = monthly.find((m) => m.key === currentKey) || { income: 0, expense: 0, net: 0 };
    const previous = monthly.find((m) => m.key === prevKey) || { income: 0, expense: 0, net: 0 };

    const categoriesTotal = categoriesAgg.reduce((sum, c) => sum + c.total, 0) || 1;
    const categories = EXPENSE_CATEGORIES.map((category) => {
      const row = categoriesAgg.find((c) => c._id === category);
      return {
        category,
        total: row?.total || 0,
        count: row?.count || 0,
        percent: Math.round(((row?.total || 0) / categoriesTotal) * 1000) / 10,
        color: CATEGORY_COLORS[category],
      };
    }).sort((a, b) => b.total - a.total);

    const recent = [
      ...recentExpenses.map((e) => ({
        id: e._id.toString(),
        type: 'expense',
        category: e.category,
        amount: e.amount,
        date: e.date.toISOString().slice(0, 10),
        note: e.note,
      })),
      ...recentRevenues.map((r) => ({
        id: r._id.toString(),
        type: 'revenue',
        category: 'مبيعات',
        amount: r.amount,
        date: r.date.toISOString().slice(0, 10),
        note: r.note,
      })),
    ]
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
      .slice(0, 8);

    res.json({
      totals: { income, expense, net: income - expense },
      currentMonth: { key: currentKey, label: monthLabel(currentKey), ...current },
      previousMonth: { key: prevKey, label: monthLabel(prevKey), ...previous },
      monthly,
      categories,
      recent,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
