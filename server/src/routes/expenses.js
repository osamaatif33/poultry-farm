import express from 'express';
import mongoose from 'mongoose';
import Expense from '../models/Expense.js';
import { EXPENSE_CATEGORIES } from '../constants.js';
import { requireAuth } from '../middleware/auth.js';
import { parseDay, endOfDay } from '../utils/dates.js';

const router = express.Router();
router.use(requireAuth);

function buildFilter(userId, query) {
  const filter = { user: userId };
  const from = parseDay(query.from);
  const to = parseDay(query.to);
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = from;
    if (to) filter.date.$lte = endOfDay(to);
  }
  if (query.category && EXPENSE_CATEGORIES.includes(query.category)) {
    filter.category = query.category;
  }
  if (query.q) {
    filter.note = { $regex: String(query.q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  }
  return filter;
}

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(5, Number(req.query.limit) || 10));
    const filter = buildFilter(req.userId, req.query);

    const [items, total, sum] = await Promise.all([
      Expense.find(filter).sort({ date: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Expense.countDocuments(filter),
      Expense.aggregate([
        { $match: { ...filter, user: new mongoose.Types.ObjectId(String(req.userId)) } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
    ]);

    res.json({
      items: items.map((e) => ({
        id: e._id.toString(),
        category: e.category,
        amount: e.amount,
        date: e.date.toISOString().slice(0, 10),
        note: e.note,
      })),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      summary: { total: sum[0]?.total || 0 },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const amount = Number(req.body.amount);
    const category = String(req.body.category || '').trim();
    const date = parseDay(req.body.date);
    const note = String(req.body.note || '').trim();

    if (!EXPENSE_CATEGORIES.includes(category)) return res.status(400).json({ message: 'اختار تصنيف صحيح للمصروف' });
    if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ message: 'المبلغ لازم يكون رقم أكبر من صفر' });
    if (!date) return res.status(400).json({ message: 'التاريخ غير صحيح' });

    const expense = await Expense.create({ user: req.userId, category, amount, date, note });
    res.status(201).json({
      item: { id: expense._id.toString(), category, amount, date: expense.date.toISOString().slice(0, 10), note },
    });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const amount = Number(req.body.amount);
    const category = String(req.body.category || '').trim();
    const date = parseDay(req.body.date);
    const note = String(req.body.note || '').trim();

    if (!EXPENSE_CATEGORIES.includes(category)) return res.status(400).json({ message: 'اختار تصنيف صحيح للمصروف' });
    if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ message: 'المبلغ لازم يكون رقم أكبر من صفر' });
    if (!date) return res.status(400).json({ message: 'التاريخ غير صحيح' });

    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      { category, amount, date, note },
      { new: true }
    );
    if (!expense) return res.status(404).json({ message: 'المصروف غير موجود' });

    res.json({
      item: {
        id: expense._id.toString(),
        category: expense.category,
        amount: expense.amount,
        date: expense.date.toISOString().slice(0, 10),
        note: expense.note,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await Expense.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!deleted) return res.status(404).json({ message: 'المصروف غير موجود' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
